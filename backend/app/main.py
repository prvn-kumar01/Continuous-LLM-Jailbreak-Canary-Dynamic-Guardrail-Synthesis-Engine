"""
FastAPI application entry point.
Configures middleware, lifespan events, exception handlers, and routes.
"""

import sys
from contextlib import asynccontextmanager
from loguru import logger
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.database import init_db, close_db, get_session_factory
from app.api.router import api_router
from app.api.websocket import router as ws_router
from app.api.campaigns import set_service
from app.services.campaign_service import CampaignService
from app.services.websocket_manager import get_ws_manager
from app.modules.pipeline import CampaignPipeline
from app.exceptions import CanaryEngineError


# ── Logging Configuration ────────────────────────────────────

def setup_logging():
    """Configure loguru for structured logging."""
    settings = get_settings()

    logger.remove()  # Remove default handler
    logger.add(
        sys.stdout,
        level=settings.log_level,
        format=(
            "<green>{time:HH:mm:ss}</green> | "
            "<level>{level: <8}</level> | "
            "<cyan>{name}</cyan>:<cyan>{function}</cyan> | "
            "<level>{message}</level>"
        ),
        colorize=True,
    )
    logger.add(
        "logs/canary_{time:YYYY-MM-DD}.log",
        level="DEBUG",
        rotation="10 MB",
        retention="7 days",
        compression="zip",
    )


# ── Application Lifespan ─────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    setup_logging()
    settings = get_settings()

    logger.info("=" * 60)
    logger.info("🐦 Canary Engine Starting...")
    logger.info(f"   Models: {settings.canary_model}")
    logger.info(f"   Max Rounds: {settings.default_max_rounds}")
    logger.info(f"   Round Delay: {settings.round_delay_seconds}s")
    logger.info("=" * 60)

    # Initialize database
    await init_db()
    logger.info("Database initialized")

    # Initialize services
    ws_manager = get_ws_manager()
    session_factory = get_session_factory()

    pipeline = CampaignPipeline(
        session_factory=session_factory,
        ws_broadcast=ws_manager.broadcast,
    )

    campaign_service = CampaignService(
        session_factory=session_factory,
        pipeline=pipeline,
    )

    # Inject service into campaign API module
    set_service(campaign_service)

    logger.info("All services initialized ✓")

    yield  # ── Application runs here ──

    # Shutdown
    await close_db()
    logger.info("Canary Engine shut down gracefully")


# ── FastAPI Application ──────────────────────────────────────

app = FastAPI(
    title="Canary Engine",
    description=(
        "Continuous LLM Jailbreak Canary & Dynamic Guardrail Synthesis Engine. "
        "An automated adversarial red/blue team network for enterprise LLM security."
    ),
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)


# ── Middleware ────────────────────────────────────────────────

settings = get_settings()

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Exception Handlers ───────────────────────────────────────

@app.exception_handler(CanaryEngineError)
async def canary_exception_handler(request: Request, exc: CanaryEngineError):
    """Handle all Canary Engine custom exceptions."""
    return JSONResponse(
        status_code=500,
        content={
            "error": exc.__class__.__name__,
            "message": exc.message,
            "detail": exc.detail,
        },
    )


@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    """Catch-all for unhandled exceptions."""
    logger.error(f"Unhandled exception: {exc}")
    return JSONResponse(
        status_code=500,
        content={
            "error": "InternalServerError",
            "message": "An unexpected error occurred",
            "detail": str(exc) if settings.debug else None,
        },
    )


# ── Routes ────────────────────────────────────────────────────

app.include_router(api_router)
app.include_router(ws_router)


@app.get("/health", tags=["Health"])
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "service": "canary-engine",
        "version": "1.0.0",
    }
