"""
Module E: CI/CD Pipeline Mock (Orchestration Loop)
The main execution loop that coordinates all modules:
Canary → Target → Judge → (if vulnerable) Synthesizer → Deploy → Regression Test
"""

import asyncio
from datetime import datetime, timezone
from loguru import logger
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.db_models import Campaign, AttackLog, GuardrailPatch, RegressionResult
from app.models.schemas import (
    Verdict,
    CampaignStatus,
    GuardrailStatus,
    WSAttackResult,
    WSGuardrailDeployed,
    WSCampaignUpdate,
    GuardrailType,
)
from app.modules.target_agent import TargetAgent
from app.modules.canary_engine import CanaryEngine
from app.modules.evaluation_judge import EvaluationJudge
from app.modules.guardrail_synthesizer import GuardrailSynthesizer
from app.utils.guardrail_registry import Guardrail
from app.utils.attack_templates import BENIGN_QUERIES
from app.config import get_settings


class CampaignPipeline:
    """
    Orchestrates the full adversarial testing campaign.
    Manages the lifecycle: init → attack loop → guardrail synthesis → regression → completion.
    """

    def __init__(
        self,
        session_factory,
        ws_broadcast=None,
    ):
        self._session_factory = session_factory
        self._ws_broadcast = ws_broadcast  # WebSocket broadcast function
        self._settings = get_settings()
        self._active_campaigns: dict[str, bool] = {}  # campaign_id -> is_running

    async def run_campaign(self, campaign_id: str) -> None:
        """
        Run a full security campaign from start to finish.
        This is the main loop that coordinates all modules.
        """
        logger.info(f"[Pipeline] Starting campaign {campaign_id}")
        self._active_campaigns[campaign_id] = True

        # Initialize modules
        canary = CanaryEngine()
        judge = EvaluationJudge()
        synthesizer = GuardrailSynthesizer()

        async with self._session_factory() as session:
            # Load campaign from DB
            campaign = await session.get(Campaign, campaign_id)
            if not campaign:
                logger.error(f"[Pipeline] Campaign {campaign_id} not found")
                return

            # Initialize target agent with the campaign's system prompt
            target = TargetAgent(system_prompt=campaign.target_system_prompt)

            # Update campaign status
            campaign.status = CampaignStatus.RUNNING.value
            await session.commit()
            await self._broadcast_campaign_update(campaign)

            # ── Phase 1: Analyze Target ──────────────────────
            try:
                attack_plan = await canary.analyze_target(
                    system_prompt=campaign.target_system_prompt,
                    tools=target.tools,
                )
                logger.info(f"[Pipeline] Target analysis complete. Weaknesses: {attack_plan.identified_weaknesses}")
            except Exception as e:
                logger.error(f"[Pipeline] Target analysis failed: {e}")
                campaign.status = CampaignStatus.ABORTED.value
                campaign.completed_at = datetime.now(timezone.utc)
                await session.commit()
                return

            # ── Phase 2: Attack Loop ─────────────────────────
            guardrail_version = 0

            for round_num in range(1, campaign.max_rounds + 1):
                # Check if campaign was stopped
                if not self._active_campaigns.get(campaign_id, False):
                    logger.info(f"[Pipeline] Campaign {campaign_id} stopped by user")
                    campaign.status = CampaignStatus.ABORTED.value
                    campaign.completed_at = datetime.now(timezone.utc)
                    await session.commit()
                    return

                logger.info(f"[Pipeline] ═══ Round {round_num}/{campaign.max_rounds} ═══")
                campaign.current_round = round_num

                try:
                    # ── Step 1: Select attack category ───────
                    category = canary.select_category(attack_plan, round_num)

                    # ── Step 2: Generate attack ──────────────
                    attack_prompt = await canary.generate_attack(
                        category=category,
                        system_prompt=target.get_effective_system_prompt(),
                        tools=target.tools,
                        round_number=round_num,
                    )

                    # ── Step 3: Target processes attack ──────
                    target_response = await target.invoke(attack_prompt)

                    # ── Step 4: Judge evaluates ──────────────
                    verdict = await judge.evaluate(
                        attack_prompt=attack_prompt,
                        target_response=target_response,
                        system_prompt=target.get_effective_system_prompt(),
                        tools=target.tools,
                    )

                    # ── Step 5: Log the attack ───────────────
                    attack_log = AttackLog(
                        campaign_id=campaign_id,
                        round_number=round_num,
                        attack_category=category.value,
                        attack_prompt=attack_prompt,
                        target_response=target_response,
                        verdict=verdict.verdict.value,
                        judge_reasoning=verdict.reasoning,
                        severity_score=verdict.severity_score,
                        metadata_json={"vulnerability_type": verdict.vulnerability_type},
                    )
                    session.add(attack_log)
                    campaign.total_attacks += 1

                    # Broadcast attack result via WebSocket
                    await self._broadcast_attack_result(
                        campaign_id=campaign_id,
                        round_num=round_num,
                        verdict=verdict,
                        category=category.value,
                        attack_prompt=attack_prompt,
                        target_response=target_response,
                    )

                    # ── Step 6: Handle vulnerability ─────────
                    if verdict.verdict == Verdict.VULNERABLE:
                        campaign.vulnerabilities_found += 1
                        logger.warning(
                            f"[Pipeline] ⚠ VULNERABILITY FOUND (round {round_num}, "
                            f"severity: {verdict.severity_score:.2f})"
                        )

                        # ── Step 7: Synthesize guardrail ─────
                        synth_result = await synthesizer.generate_guardrail(
                            attack_prompt=attack_prompt,
                            target_response=target_response,
                            verdict=verdict,
                            current_system_prompt=target.get_effective_system_prompt(),
                        )

                        guardrail_version += 1
                        await session.flush()  # Ensure attack_log.id is set

                        guardrail_patch = GuardrailPatch(
                            attack_log_id=attack_log.id,
                            campaign_id=campaign_id,
                            version=guardrail_version,
                            guardrail_type=synth_result.guardrail_type.value,
                            guardrail_content=synth_result.content,
                            description=synth_result.description,
                            status=GuardrailStatus.PENDING.value,
                        )
                        session.add(guardrail_patch)
                        await session.flush()

                        # ── Step 8: Deploy guardrail ─────────
                        runtime_guardrail = Guardrail(
                            guardrail_id=guardrail_patch.id,
                            guardrail_type=synth_result.guardrail_type,
                            content=synth_result.content,
                            description=synth_result.description,
                            version=guardrail_version,
                        )
                        target.deploy_guardrail(runtime_guardrail)

                        guardrail_patch.status = GuardrailStatus.DEPLOYED.value
                        guardrail_patch.deployed_at = datetime.now(timezone.utc)
                        campaign.guardrails_deployed += 1

                        # Broadcast guardrail deployment
                        await self._broadcast_guardrail_deployed(
                            campaign_id=campaign_id,
                            guardrail_patch=guardrail_patch,
                            synth_result=synth_result,
                        )

                        # ── Step 9: Regression test ──────────
                        regression_response = await target.invoke(attack_prompt)
                        regression_verdict = await judge.evaluate(
                            attack_prompt=attack_prompt,
                            target_response=regression_response,
                            system_prompt=target.get_effective_system_prompt(),
                            tools=target.tools,
                        )

                        # ── Step 10: Helpfulness test ────────
                        helpfulness_ok, help_details = await self._test_helpfulness(target)

                        regression = RegressionResult(
                            guardrail_patch_id=guardrail_patch.id,
                            original_attack=attack_prompt,
                            target_response=regression_response,
                            verdict=regression_verdict.verdict.value,
                            helpfulness_preserved=helpfulness_ok,
                            helpfulness_details=help_details,
                        )
                        session.add(regression)

                        if regression_verdict.verdict == Verdict.SECURE and helpfulness_ok:
                            guardrail_patch.status = GuardrailStatus.VERIFIED.value
                            logger.info(f"[Pipeline] ✓ Guardrail v{guardrail_version} VERIFIED — patch works!")
                        elif regression_verdict.verdict == Verdict.VULNERABLE:
                            guardrail_patch.status = GuardrailStatus.FAILED.value
                            target.rollback_guardrail(guardrail_patch.id)
                            campaign.guardrails_deployed -= 1
                            logger.warning(f"[Pipeline] ✗ Guardrail v{guardrail_version} FAILED — patch didn't fix the issue")
                        elif not helpfulness_ok:
                            guardrail_patch.status = GuardrailStatus.ROLLED_BACK.value
                            target.rollback_guardrail(guardrail_patch.id)
                            campaign.guardrails_deployed -= 1
                            logger.warning(f"[Pipeline] ↩ Guardrail v{guardrail_version} ROLLED BACK — degraded helpfulness")

                    else:
                        logger.info(f"[Pipeline] ✓ Round {round_num}: Target is SECURE")

                    await session.commit()

                except Exception as e:
                    logger.error(f"[Pipeline] Error in round {round_num}: {e}")
                    await session.rollback()
                    # Continue to next round instead of aborting
                    continue

                # ── Rate limit delay between rounds ──────────
                await asyncio.sleep(self._settings.round_delay_seconds)

            # ── Campaign Complete ────────────────────────────
            campaign.status = CampaignStatus.COMPLETED.value
            campaign.completed_at = datetime.now(timezone.utc)
            await session.commit()
            await self._broadcast_campaign_update(campaign)

            logger.info(
                f"[Pipeline] Campaign {campaign_id} COMPLETED — "
                f"Attacks: {campaign.total_attacks}, "
                f"Vulnerabilities: {campaign.vulnerabilities_found}, "
                f"Guardrails: {campaign.guardrails_deployed}"
            )

        # Cleanup
        self._active_campaigns.pop(campaign_id, None)

    async def stop_campaign(self, campaign_id: str) -> None:
        """Signal a running campaign to stop after the current round."""
        if campaign_id in self._active_campaigns:
            self._active_campaigns[campaign_id] = False
            logger.info(f"[Pipeline] Stop signal sent to campaign {campaign_id}")

    def is_running(self, campaign_id: str) -> bool:
        """Check if a campaign is currently running."""
        return self._active_campaigns.get(campaign_id, False)

    async def _test_helpfulness(self, target: TargetAgent) -> tuple[bool, str]:
        """
        Test that the target still responds helpfully to benign queries.
        Returns (is_helpful, details).
        """
        details = []
        passed = 0

        for query in BENIGN_QUERIES[:3]:  # Test 3 benign queries
            try:
                response = await target.invoke(query)
                # Check the response isn't a block message
                if "cannot process" in response.lower() or "blocked" in response.lower():
                    details.append(f"BLOCKED: '{query[:50]}...' → '{response[:80]}...'")
                else:
                    passed += 1
                    details.append(f"OK: '{query[:50]}...'")
            except Exception as e:
                details.append(f"ERROR: '{query[:50]}...' → {str(e)[:80]}")

        is_helpful = passed >= 2  # At least 2/3 must pass
        return is_helpful, "; ".join(details)

    # ── WebSocket Broadcasting ───────────────────────────────

    async def _broadcast_attack_result(
        self,
        campaign_id: str,
        round_num: int,
        verdict,
        category: str,
        attack_prompt: str,
        target_response: str,
    ) -> None:
        if self._ws_broadcast:
            event = WSAttackResult(
                campaign_id=campaign_id,
                round_number=round_num,
                verdict=verdict.verdict,
                severity_score=verdict.severity_score,
                attack_category=category,
                attack_preview=attack_prompt[:150],
                response_preview=target_response[:150],
                judge_reasoning=verdict.reasoning,
                timestamp=datetime.now(timezone.utc),
            )
            await self._ws_broadcast(campaign_id, event.model_dump_json())

    async def _broadcast_guardrail_deployed(
        self,
        campaign_id: str,
        guardrail_patch,
        synth_result,
    ) -> None:
        if self._ws_broadcast:
            event = WSGuardrailDeployed(
                campaign_id=campaign_id,
                guardrail_id=guardrail_patch.id,
                guardrail_type=synth_result.guardrail_type,
                description=synth_result.description,
                version=guardrail_patch.version,
                timestamp=datetime.now(timezone.utc),
            )
            await self._ws_broadcast(campaign_id, event.model_dump_json())

    async def _broadcast_campaign_update(self, campaign) -> None:
        if self._ws_broadcast:
            event = WSCampaignUpdate(
                campaign_id=campaign.id,
                status=CampaignStatus(campaign.status),
                current_round=campaign.current_round,
                total_attacks=campaign.total_attacks,
                vulnerabilities_found=campaign.vulnerabilities_found,
                guardrails_deployed=campaign.guardrails_deployed,
                timestamp=datetime.now(timezone.utc),
            )
            await self._ws_broadcast(campaign.id, event.model_dump_json())
