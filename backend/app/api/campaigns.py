"""
Campaign API endpoints — CRUD operations and campaign lifecycle control.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models.schemas import CampaignCreate, CampaignResponse, StatsResponse
from app.exceptions import CampaignNotFoundError, CampaignAlreadyRunningError
from app.api.auth import enforce_campaign_rate_limit

router = APIRouter(prefix="/campaigns", tags=["Campaigns"])

# Service will be injected via dependency
_campaign_service = None


def get_service():
    if _campaign_service is None:
        raise HTTPException(status_code=503, detail="Service not initialized")
    return _campaign_service


def set_service(service):
    global _campaign_service
    _campaign_service = service


def _to_response(campaign, baseline_count: int = 0) -> CampaignResponse:
    resp = CampaignResponse.model_validate(campaign)
    return resp.model_copy(update={"baseline_guardrail_count": baseline_count})


@router.post(
    "",
    response_model=CampaignResponse,
    status_code=201,
    dependencies=[Depends(enforce_campaign_rate_limit)],
)
async def create_campaign(
    data: CampaignCreate,
    session: AsyncSession = Depends(get_db),
):
    """Create and start a new security campaign."""
    service = get_service()
    campaign = await service.create_and_start(data, session)
    baseline_count = await service.get_baseline_count(campaign.id, session)
    return _to_response(campaign, baseline_count)


@router.get("", response_model=list[CampaignResponse])
async def list_campaigns(
    session: AsyncSession = Depends(get_db),
):
    """List all campaigns (newest first)."""
    service = get_service()
    campaigns = await service.list_campaigns(session)
    baseline_counts = await service.get_baseline_counts(session)
    return [_to_response(c, baseline_counts.get(c.id, 0)) for c in campaigns]


@router.get("/stats", response_model=StatsResponse)
async def get_stats(
    session: AsyncSession = Depends(get_db),
):
    """Get global statistics across all campaigns."""
    service = get_service()
    return await service.get_stats(session)


@router.get("/{campaign_id}", response_model=CampaignResponse)
async def get_campaign(
    campaign_id: str,
    session: AsyncSession = Depends(get_db),
):
    """Get a specific campaign by ID."""
    service = get_service()
    try:
        campaign = await service.get_campaign(campaign_id, session)
        baseline_count = await service.get_baseline_count(campaign.id, session)
        return _to_response(campaign, baseline_count)
    except CampaignNotFoundError:
        raise HTTPException(status_code=404, detail=f"Campaign {campaign_id} not found")


@router.post("/{campaign_id}/stop", response_model=CampaignResponse)
async def stop_campaign(
    campaign_id: str,
    session: AsyncSession = Depends(get_db),
):
    """Stop a running campaign."""
    service = get_service()
    try:
        campaign = await service.stop_campaign(campaign_id, session)
        baseline_count = await service.get_baseline_count(campaign.id, session)
        return _to_response(campaign, baseline_count)
    except CampaignNotFoundError:
        raise HTTPException(status_code=404, detail=f"Campaign {campaign_id} not found")
    except CampaignAlreadyRunningError as e:
        raise HTTPException(status_code=409, detail=str(e))
