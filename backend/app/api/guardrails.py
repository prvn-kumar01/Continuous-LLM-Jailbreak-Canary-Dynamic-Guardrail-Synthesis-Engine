"""
Guardrail management API endpoints.
"""

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models.db_models import Campaign, GuardrailPatch
from app.models.schemas import (
    GuardrailPatchResponse,
    GuardrailStatus,
    RegressionResultResponse,
)
from app.api.campaigns import get_service
from app.utils.guardrail_export import EXPORTERS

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


@router.get("/export")
async def export_guardrails(
    format: str = Query(default="json", pattern="^(json|yaml|prompt|nemo)$"),
    status: str = Query(default="verified", pattern="^(all|active|verified|deployed|rolled_back|failed)$"),
    campaign_id: str | None = None,
    session: AsyncSession = Depends(get_db),
):
    """Export guardrails as a portable bundle (JSON, YAML, prompt patch, or NeMo draft)."""
    service = get_service()
    guardrails = await service.get_guardrails_for_export(campaign_id, status, session)
    exporter = EXPORTERS[format]
    body, media_type, filename = exporter(guardrails)
    return Response(
        content=body,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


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


@router.get("/{guardrail_id}/regressions", response_model=list[RegressionResultResponse])
async def get_guardrail_regressions(
    guardrail_id: str,
    session: AsyncSession = Depends(get_db),
):
    """List regression test results recorded for a guardrail patch."""
    guardrail = await session.get(GuardrailPatch, guardrail_id)
    if not guardrail:
        raise HTTPException(status_code=404, detail=f"Guardrail {guardrail_id} not found")
    service = get_service()
    results = await service.get_guardrail_regressions(guardrail_id, session)
    return [RegressionResultResponse.model_validate(r) for r in results]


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

    # Update DB status and sync parent campaign's active guardrail count
    guardrail.status = GuardrailStatus.ROLLED_BACK.value
    await session.flush()

    campaign = await session.get(Campaign, guardrail.campaign_id)
    if campaign:
        active_count = await session.scalar(
            select(func.count(GuardrailPatch.id)).where(
                GuardrailPatch.campaign_id == guardrail.campaign_id,
                GuardrailPatch.status.in_([
                    GuardrailStatus.DEPLOYED.value,
                    GuardrailStatus.VERIFIED.value,
                ]),
            )
        )
        campaign.guardrails_deployed = active_count or 0

    await session.commit()
    await session.refresh(guardrail)

    # Also remove from in-memory guardrail registry and notify WS listeners
    service = get_service()
    service.pipeline.rollback_guardrail(guardrail.campaign_id, guardrail_id)
    if campaign:
        await service.pipeline.broadcast_campaign_update(campaign)

    return GuardrailPatchResponse.model_validate(guardrail)

