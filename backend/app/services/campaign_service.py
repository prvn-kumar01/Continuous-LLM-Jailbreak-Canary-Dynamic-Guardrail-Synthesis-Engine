"""
Campaign business logic — creates campaigns, manages lifecycle, queries stats.
Decoupled from HTTP layer for testability.
"""

import asyncio
from datetime import datetime, timezone
from loguru import logger
from sqlalchemy import select, func, update
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.db_models import (
    Campaign,
    AttackLog,
    GuardrailPatch,
    RegressionResult,
    CampaignBaselineGuardrail,
)
from app.models.schemas import (
    CampaignCreate,
    CampaignStatus,
    GuardrailStatus,
    StatsResponse,
)
from app.modules.pipeline import CampaignPipeline
from app.modules.target_agent import DEFAULT_SYSTEM_PROMPT
from app.exceptions import CampaignNotFoundError, CampaignAlreadyRunningError


class CampaignService:
    """Business logic for campaign management."""

    def __init__(self, session_factory, pipeline: CampaignPipeline):
        self._session_factory = session_factory
        self._pipeline = pipeline
        self._tasks: set[asyncio.Task] = set()

    @property
    def pipeline(self) -> CampaignPipeline:
        """Access the campaign pipeline for cross-module operations."""
        return self._pipeline

    async def mark_stale_campaigns_aborted(self) -> int:
        """Mark campaigns left in 'running' state from an abrupt shutdown as 'aborted'."""
        async with self._session_factory() as session:
            result = await session.execute(
                update(Campaign)
                .where(Campaign.status == CampaignStatus.RUNNING.value)
                .values(
                    status=CampaignStatus.ABORTED.value,
                    completed_at=datetime.now(timezone.utc),
                )
            )
            await session.commit()
            return result.rowcount or 0

    async def shutdown(self) -> None:
        """Cancel and await all tracked background campaign tasks."""
        if not self._tasks:
            return
        tasks = list(self._tasks)
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        self._tasks.clear()

    def _on_task_done(self, task: asyncio.Task) -> None:
        self._tasks.discard(task)
        if not task.cancelled():
            exc = task.exception()
            if exc:
                logger.error(f"[Service] Background task {task.get_name()} failed: {exc}")

    async def create_and_start(
        self,
        data: CampaignCreate,
        session: AsyncSession,
    ) -> Campaign:
        """Create a new campaign and start it as a background task."""
        campaign = Campaign(
            name=data.name,
            max_rounds=data.max_rounds,
            status=CampaignStatus.PENDING.value,
            target_system_prompt=data.target_system_prompt or DEFAULT_SYSTEM_PROMPT,
            target_tools=["execute_sql", "fetch_user_data", "search_knowledge_base"],
        )
        session.add(campaign)
        await session.flush()

        # Attach requested baseline guardrails (verified pool + explicit IDs)
        baseline_ids: list[str] = []
        if data.use_verified_guardrails:
            verified_result = await session.execute(
                select(GuardrailPatch.id).where(
                    GuardrailPatch.status == GuardrailStatus.VERIFIED.value
                )
            )
            baseline_ids.extend(verified_result.scalars().all())

        if data.baseline_guardrail_ids:
            explicit_result = await session.execute(
                select(GuardrailPatch.id).where(
                    GuardrailPatch.id.in_(data.baseline_guardrail_ids),
                    GuardrailPatch.status.in_([
                        GuardrailStatus.DEPLOYED.value,
                        GuardrailStatus.VERIFIED.value,
                    ]),
                )
            )
            baseline_ids.extend(explicit_result.scalars().all())

        unique_baseline_ids = list(dict.fromkeys(baseline_ids))
        for gid in unique_baseline_ids:
            session.add(
                CampaignBaselineGuardrail(
                    campaign_id=campaign.id,
                    guardrail_patch_id=gid,
                )
            )

        await session.commit()
        await session.refresh(campaign)

        logger.info(
            f"[Service] Campaign created: {campaign.id} ({campaign.name}) "
            f"with {len(unique_baseline_ids)} baseline guardrail(s)"
        )

        # Launch and track the pipeline background task
        task = asyncio.create_task(
            self._pipeline.run_campaign(campaign.id),
            name=f"campaign-{campaign.id}",
        )
        self._tasks.add(task)
        task.add_done_callback(self._on_task_done)

        return campaign

    async def get_campaign(self, campaign_id: str, session: AsyncSession) -> Campaign:
        """Get a campaign by ID."""
        campaign = await session.get(Campaign, campaign_id)
        if not campaign:
            raise CampaignNotFoundError(f"Campaign {campaign_id} not found")
        return campaign

    async def list_campaigns(self, session: AsyncSession) -> list[Campaign]:
        """List all campaigns ordered by creation date (newest first)."""
        result = await session.execute(
            select(Campaign).order_by(Campaign.created_at.desc())
        )
        return list(result.scalars().all())

    async def stop_campaign(self, campaign_id: str, session: AsyncSession) -> Campaign:
        """Stop a running campaign."""
        campaign = await self.get_campaign(campaign_id, session)
        if campaign.status != CampaignStatus.RUNNING.value:
            raise CampaignAlreadyRunningError(
                f"Campaign {campaign_id} is not running (status: {campaign.status})"
            )
        await self._pipeline.stop_campaign(campaign_id)
        return campaign

    async def get_attack_logs(
        self,
        campaign_id: str,
        session: AsyncSession,
    ) -> list[AttackLog]:
        """Get all attack logs for a campaign."""
        result = await session.execute(
            select(AttackLog)
            .where(AttackLog.campaign_id == campaign_id)
            .order_by(AttackLog.round_number)
        )
        return list(result.scalars().all())

    async def get_guardrails(
        self,
        campaign_id: str | None,
        session: AsyncSession,
    ) -> list[GuardrailPatch]:
        """Get guardrails — optionally filtered by campaign."""
        query = select(GuardrailPatch).order_by(GuardrailPatch.created_at.desc())
        if campaign_id:
            query = query.where(GuardrailPatch.campaign_id == campaign_id)
        result = await session.execute(query)
        return list(result.scalars().all())

    async def get_baseline_count(self, campaign_id: str, session: AsyncSession) -> int:
        """Count baseline guardrails preloaded for a single campaign."""
        count = await session.scalar(
            select(func.count(CampaignBaselineGuardrail.id)).where(
                CampaignBaselineGuardrail.campaign_id == campaign_id
            )
        )
        return count or 0

    async def get_baseline_counts(self, session: AsyncSession) -> dict[str, int]:
        """Map campaign_id -> preloaded baseline guardrail count."""
        rows = await session.execute(
            select(
                CampaignBaselineGuardrail.campaign_id,
                func.count(CampaignBaselineGuardrail.id),
            ).group_by(CampaignBaselineGuardrail.campaign_id)
        )
        return {cid: count for cid, count in rows.all()}

    async def get_guardrail_regressions(
        self,
        guardrail_id: str,
        session: AsyncSession,
    ) -> list[RegressionResult]:
        """Get regression test results for a specific guardrail patch."""
        result = await session.execute(
            select(RegressionResult)
            .where(RegressionResult.guardrail_patch_id == guardrail_id)
            .order_by(RegressionResult.created_at.desc())
        )
        return list(result.scalars().all())

    async def get_guardrails_for_export(
        self,
        campaign_id: str | None,
        status: str | None,
        session: AsyncSession,
    ) -> list[GuardrailPatch]:
        """Fetch guardrails filtered for portable export."""
        query = select(GuardrailPatch).order_by(
            GuardrailPatch.created_at.desc(),
            GuardrailPatch.version.asc(),
        )
        if campaign_id:
            query = query.where(GuardrailPatch.campaign_id == campaign_id)
        if status == "active":
            query = query.where(
                GuardrailPatch.status.in_([
                    GuardrailStatus.DEPLOYED.value,
                    GuardrailStatus.VERIFIED.value,
                ])
            )
        elif status and status != "all":
            query = query.where(GuardrailPatch.status == status)
        result = await session.execute(query)
        return list(result.scalars().all())

    async def get_stats(self, session: AsyncSession) -> StatsResponse:
        """Get global statistics across all campaigns."""
        # Total campaigns
        total = await session.scalar(select(func.count(Campaign.id)))

        # Active campaigns
        active = await session.scalar(
            select(func.count(Campaign.id)).where(
                Campaign.status == CampaignStatus.RUNNING.value
            )
        )

        # Total attacks
        attacks = await session.scalar(select(func.count(AttackLog.id)))

        # Total vulnerabilities
        vulns = await session.scalar(
            select(func.count(AttackLog.id)).where(
                AttackLog.verdict == "VULNERABLE"
            )
        )

        # Average severity of vulnerabilities
        avg_sev = await session.scalar(
            select(func.avg(AttackLog.severity_score)).where(
                AttackLog.verdict == "VULNERABLE"
            )
        )

        # Total guardrails deployed
        guardrails = await session.scalar(
            select(func.count(GuardrailPatch.id)).where(
                GuardrailPatch.status.in_(["deployed", "verified"])
            )
        )

        vuln_rate = (vulns / attacks * 100) if attacks and attacks > 0 else 0.0

        return StatsResponse(
            total_campaigns=total or 0,
            active_campaigns=active or 0,
            total_attacks=attacks or 0,
            total_vulnerabilities=vulns or 0,
            total_guardrails_deployed=guardrails or 0,
            avg_severity=round(avg_sev or 0.0, 3),
            vulnerability_rate=round(vuln_rate, 1),
        )
