from abc import ABC, abstractmethod
from typing import List, Tuple, Dict, Any
import numpy as np
from backend.app.schemas.detection import DetectionItem


class BaseInferenceEngine(ABC):
    """
    Abstract Base Class for all RiceGuard AI inference engines.
    Adheres to the Adapter / Strategy pattern so the frontend and API
    remain completely decoupled from the underlying inference backend.
    """

    engine_name: str = "BaseInferenceEngine"
    is_demo: bool = False

    @abstractmethod
    def load_model(self, model_path: str, device: str = "auto") -> bool:
        """
        Load weights or configure the engine.
        Returns True if successful, False otherwise.
        """
        pass

    @abstractmethod
    def predict(
        self,
        image: np.ndarray,
        confidence_threshold: float = 0.20
    ) -> Tuple[List[DetectionItem], float]:
        """
        Run inference on an RGB/BGR numpy image array.
        Returns:
            Tuple of (detections_list, inference_duration_ms)
        """
        pass

    @abstractmethod
    def annotate(
        self,
        image: np.ndarray,
        detections: List[DetectionItem]
    ) -> np.ndarray:
        """
        Draw visual annotations (bounding boxes, class labels, confidence scores)
        onto the image.
        Returns:
            Annotated numpy array (BGR for OpenCV output).
        """
        pass

    @abstractmethod
    def get_model_info(self) -> Dict[str, Any]:
        """
        Return structured metadata describing the engine, model format,
        hardware device, and operational status.
        """
        pass
