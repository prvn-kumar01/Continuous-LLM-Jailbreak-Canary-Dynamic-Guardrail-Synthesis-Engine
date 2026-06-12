"""
Attack log API endpoints.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models.schemas import AttackLogResponse
from app.api.campaigns import get_service
from app.exceptions import CampaignNotFoundError

router = APIRouter(prefix="/campaigns/{campaign_id}/attacks", tags=["Attacks"])


@router.get("", response_model=list[AttackLogResponse])
async def get_attack_logs(
    campaign_id: str,
    session: AsyncSession = Depends(get_db),
):
    """Get all attack logs for a campaign."""
    service = get_service()
    try:
        await service.get_campaign(campaign_id, session)  # Verify campaign exists
    except CampaignNotFoundError:
        raise HTTPException(status_code=404, detail=f"Campaign {campaign_id} not found")

    logs = await service.get_attack_logs(campaign_id, session)
    return [AttackLogResponse.model_validate(log) for log in logs]
