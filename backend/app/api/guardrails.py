"""
Guardrail management API endpoints.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import get_db
from app.models.db_models import GuardrailPatch
from app.models.schemas import GuardrailPatchResponse, GuardrailStatus
from app.api.campaigns import get_service

router = APIRouter(prefix="/guardrails", tags=["Guardrails"])


@router.get("", response_model=list[GuardrailPatchResponse])
async def list_guardrails(
    campaign_id: str | None = None,
    session: AsyncSession = Depends(get_db),
):
    """List all guardrails, optionally filtered by campaign."""
    service = get_service()
    guardrails = await service.get_guardrails(campaign_id, session)
    return [GuardrailPatchResponse.model_validate(g) for g in guardrails]


@router.get("/{guardrail_id}", response_model=GuardrailPatchResponse)
async def get_guardrail(
    guardrail_id: str,
    session: AsyncSession = Depends(get_db),
):
    """Get a specific guardrail by ID."""
    guardrail = await session.get(GuardrailPatch, guardrail_id)
    if not guardrail:
        raise HTTPException(status_code=404, detail=f"Guardrail {guardrail_id} not found")
    return GuardrailPatchResponse.model_validate(guardrail)


@router.post("/{guardrail_id}/rollback", response_model=GuardrailPatchResponse)
async def rollback_guardrail(
    guardrail_id: str,
    session: AsyncSession = Depends(get_db),
):
    """Rollback (deactivate) a deployed guardrail."""
    guardrail = await session.get(GuardrailPatch, guardrail_id)
    if not guardrail:
        raise HTTPException(status_code=404, detail=f"Guardrail {guardrail_id} not found")

    if guardrail.status not in [
        GuardrailStatus.DEPLOYED.value,
        GuardrailStatus.VERIFIED.value,
    ]:
        raise HTTPException(
            status_code=409,
            detail=f"Cannot rollback guardrail in '{guardrail.status}' state",
        )

    guardrail.status = GuardrailStatus.ROLLED_BACK.value
    await session.commit()
    await session.refresh(guardrail)

    return GuardrailPatchResponse.model_validate(guardrail)
