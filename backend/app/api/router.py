"""
Main API router — aggregates all endpoint modules.
"""

from fastapi import APIRouter
from app.api import campaigns, attacks, guardrails

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(campaigns.router)
api_router.include_router(attacks.router)
api_router.include_router(guardrails.router)
