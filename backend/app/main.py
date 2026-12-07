import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from backend.app.core.config import BASE_DIR, settings
from backend.app.database.session import init_db
from backend.app.api.router import api_router

FRONTEND_DIST_DIR = BASE_DIR / "frontend" / "dist"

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

if (FRONTEND_DIST_DIR / "assets").exists():
    app.mount(
        "/assets",
        StaticFiles(directory=str(FRONTEND_DIST_DIR / "assets")),
        name="frontend-assets",
    )


@app.get("/")
def root():
    index_file = FRONTEND_DIST_DIR / "index.html"
    if index_file.exists():
        return FileResponse(str(index_file))
    return {
        "app": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "operational",
        "documentation": "/docs",
        "api_prefix": settings.API_V1_STR,
        "mode": settings.INFERENCE_MODE,
    }


@app.get("/{full_path:path}")
def serve_spa(full_path: str):
    if full_path.startswith(("api/", "storage/", "docs", "redoc", "openapi.json")):
        raise HTTPException(status_code=404, detail="Not found")

    if FRONTEND_DIST_DIR.exists():
        dist_root = FRONTEND_DIST_DIR.resolve()
        candidate = (dist_root / full_path).resolve()
        try:
            if candidate.is_relative_to(dist_root) and candidate.is_file():
                return FileResponse(str(candidate))
        except Exception:
            pass
        index_file = dist_root / "index.html"
        if index_file.exists():
            return FileResponse(str(index_file))

    raise HTTPException(status_code=404, detail="Frontend bundle not found")
