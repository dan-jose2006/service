import logging
from backend.app.core.config import settings
from backend.app.inference.base import BaseInferenceEngine
from backend.app.inference.demo_engine import DemoInferenceEngine
from backend.app.inference.onnx_engine import ONNXInferenceEngine
from backend.app.inference.pytorch_engine import PyTorchInferenceEngine

logger = logging.getLogger("riceguard.inference")

_ENGINE_INSTANCE: BaseInferenceEngine | None = None


class InferenceEngineFactory:
    """
    Factory adhering to the Factory & Strategy patterns.
    Creates or returns the active inference engine based on application settings.
    Decouples all consumers from knowing whether Demo, ONNX, or PyTorch is running.
    """

    @staticmethod
    def create_engine() -> BaseInferenceEngine:
        mode = settings.INFERENCE_MODE.lower().strip()
        model_format = settings.MODEL_FORMAT.lower().strip()
        model_path = settings.MODEL_PATH
        device = settings.INFERENCE_DEVICE

        logger.info(f"Initializing RiceGuard Inference Engine. Mode: {mode}, Format: {model_format}")

        if mode == "production":
            pt_candidate = settings.MODELS_DIR / "rice_weed_detector.pt"
            onnx_candidate = settings.MODELS_DIR / "rice_weed_detector.onnx"

            if model_format in ("pytorch", "torch", "yolo") or pt_candidate.exists():
                chosen_path = str(pt_candidate) if pt_candidate.exists() else model_path
                engine = PyTorchInferenceEngine(model_path=chosen_path, device=device)
                if not engine.is_loaded:
                    logger.warning(
                        f"Production PyTorch model failed to load from '{chosen_path}'. "
                        "Engine reports not connected."
                    )
                return engine
            elif model_format == "onnx" or onnx_candidate.exists():
                chosen_path = str(onnx_candidate) if onnx_candidate.exists() else model_path
                engine = ONNXInferenceEngine(model_path=chosen_path, device=device)
                if not engine.is_loaded:
                    logger.warning(
                        f"Production ONNX model failed to load from '{chosen_path}'. "
                        "Engine reports not connected."
                    )
                return engine
            else:
                logger.error(f"Unknown production MODEL_FORMAT '{model_format}'. Falling back to demo engine.")
                return DemoInferenceEngine()

        # Default to Demo Engine
        return DemoInferenceEngine()


def get_inference_engine() -> BaseInferenceEngine:
    global _ENGINE_INSTANCE
    if _ENGINE_INSTANCE is None:
        _ENGINE_INSTANCE = InferenceEngineFactory.create_engine()
    return _ENGINE_INSTANCE


def reset_inference_engine():
    """Reset the cached engine (used when settings are updated dynamically)."""
    global _ENGINE_INSTANCE
    _ENGINE_INSTANCE = None
