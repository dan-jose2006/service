# RiceGuard AI — System Architecture & Technical Specification

RiceGuard AI is an intelligent agricultural crop monitoring and weed localization platform designed for institutional research teams, agronomic field workers, and high-performance computing (HPC) environments.

---

## 1. Architectural Overview

The system is architected around a strict separation of concerns, decoupling the presentation layer (React + Vite SaaS Dashboard) from the compute service (FastAPI) and the underlying deep learning inference engine via the **Adapter and Factory design patterns**.

```mermaid
graph TD
    User["Agronomic Researcher / Field User"] -->|HTTPS / Port 5173| Frontend["React + Vite + Tailwind + shadcn/ui Dashboard"]
    Frontend -->|REST API / Reverse Proxy| Backend["FastAPI REST API (Port 8000)"]
    
    subgraph "Backend Application (app/)"
        Backend --> APIRouter["API Router Layer (/api)"]
        APIRouter --> DetectionRouter["/api/detection"]
        APIRouter --> DashboardRouter["/api/dashboard"]
        APIRouter --> SystemRouter["/api/system"]
        APIRouter --> SettingsRouter["/api/settings"]
        
        DetectionRouter --> Services["Image / Video / Batch Services"]
        Services --> DB[(SQLAlchemy Database\nSQLite / PostgreSQL)]
        Services --> Storage[("Configurable File Storage\nstorage/uploads & storage/processed")]
        
        Services --> EngineFactory["InferenceEngineFactory"]
    end
    
    subgraph "Inference Adapter Strategy"
        EngineFactory -->|INFERENCE_MODE=demo| DemoEngine["DemoInferenceEngine\n(Deterministic Simulation)"]
        EngineFactory -->|INFERENCE_MODE=production| ONNXEngine["ONNXInferenceEngine\n(ONNX Runtime / CUDA)"]
        EngineFactory -->|INFERENCE_MODE=production| PyTorchEngine["PyTorchInferenceEngine\n(TorchScript / PyTorch)"]
    end
```

---

## 2. Decoupled AI Inference Architecture

A central requirement of the project is ensuring that the platform is operational immediately in **DEMO MODE** while deep learning model training is underway on the university HPC server, allowing researchers to evaluate the interface, data pipelines, batch workloads, and video keyframing without waiting for model weights.

### The Inference Abstraction (`BaseInferenceEngine`)

Every inference engine implements a unified contract:

```python
class BaseInferenceEngine(ABC):
    engine_name: str
    is_demo: bool

    @abstractmethod
    def load_model(self, model_path: str, device: str = "auto") -> bool: ...

    @abstractmethod
    def predict(self, image: np.ndarray, confidence_threshold: float = 0.40) -> Tuple[List[DetectionItem], float]: ...

    @abstractmethod
    def annotate(self, image: np.ndarray, detections: List[DetectionItem]) -> np.ndarray: ...

    @abstractmethod
    def get_model_info(self) -> Dict[str, Any]: ...
```

### Supported Engines

1. **`DemoInferenceEngine`**:
   - Generates deterministic bounding boxes based on cryptographic hashing of image pixel samples.
   - Accurately classifies typical rice weeds (*Echinochloa crus-galli*, *Cyperus difformis*, *Monochoria vaginalis*, etc.).
   - Prominently annotates all outputs with `[DEMO MODE — SIMULATED RESULTS]`.
   - Never misrepresents simulations as genuine predictions.

2. **`ONNXInferenceEngine`**:
   - Ready for drop-in ONNX weights (`rice_weed_detector.onnx`).
   - Supports `CUDAExecutionProvider` on Linux HPC servers with automatic CPU fallback.

3. **`PyTorchInferenceEngine`**:
   - Ready for `.pt` or `.pth` checkpoints.
   - Supports CUDA GPU tensor processing.

4. **`InferenceEngineFactory`**:
   - Reads `INFERENCE_MODE` from environment configuration.
   - Instantiates the active engine singleton.

---

## 3. Database Schema

Implemented via SQLAlchemy with migration readiness for PostgreSQL:

- **`Analysis`**: Master record for every image, batch item, video keyframe, or live snapshot. Stores file paths, image dimensions, execution duration in milliseconds, confidence averages, and processing status.
- **`Detection`**: Child records storing normalized bounding box coordinates (`bbox_x`, `bbox_y`, `bbox_width`, `bbox_height`), species taxonomy (`class_label`, `scientific_name`), severity rating, and confidence score.
- **`Batch`**: Tracks multi-image aerial or ground survey collections with total, completed, and failed counts.
- **`SystemMetric`**: Real-time compute utilization telemetry.

---

## 4. Security & Data Integrity

- **File Validation**: Strict MIME type, file header, and file extension checking (`jpg`, `jpeg`, `png`, `webp`, `mp4`).
- **Safe File Storage**: Uploaded files receive UUID prefixes and sanitized stems; files are stored on disk in `storage/` rather than in database blobs.
- **Path Traversal Defense**: All operations utilize `pathlib.Path` with directory containment checks.
- **Config Protection**: Runtime endpoints only update safe non-sensitive preferences; core server secrets and database URLs are locked to environment variables.

