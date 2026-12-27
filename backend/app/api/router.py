"""
Main API router — aggregates all endpoint modules.
"""

from fastapi import APIRouter, Depends
from app.api import campaigns, attacks, guardrails
from app.api.auth import require_api_key

api_router = APIRouter(prefix="/api/v1", dependencies=[Depends(require_api_key)])

api_router.include_router(campaigns.router)
api_router.include_router(attacks.router)
api_router.include_router(guardrails.router)
