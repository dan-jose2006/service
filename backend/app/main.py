import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.app.core.config import settings
from backend.app.database.session import init_db
from backend.app.api.router import api_router

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("riceguard")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle hook for startup and shutdown procedures."""
    logger.info("Initializing RiceGuard AI Platform...")
    settings.init_storage()
    init_db()
    logger.info(f"Database initialized at: {settings.DATABASE_URL}")
    logger.info(f"Active Inference Mode: {settings.INFERENCE_MODE.upper()}")
    # Reload engine to ensure latest trained model is active
    from backend.app.inference.inference_factory import reset_inference_engine
    reset_inference_engine()
    yield
    logger.info("Shutting down RiceGuard AI Platform.")


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description=(
        "Intelligent Rice Crop Weed Detection and Monitoring Platform. "
        "Provides image, batch, and video inference workflows with a decoupled "
        "adapter architecture prepared for university HPC model integration."
    ),
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount storage directory for uploaded and annotated images
app.mount("/storage", StaticFiles(directory=str(settings.STORAGE_DIR)), name="storage")

# Mount API routers
app.include_router(api_router, prefix=settings.API_V1_STR)


@app.get("/")
def root():
    return {
        "app": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "operational",
        "documentation": "/docs",
        "api_prefix": settings.API_V1_STR,
        "mode": settings.INFERENCE_MODE,
    }
