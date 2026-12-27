"""
SQLAlchemy ORM models for the Canary Engine database.
All tables use UUID primary keys and automatic timestamps.
"""

import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Column,
    String,
    Integer,
    Float,
    Text,
    Boolean,
    DateTime,
    ForeignKey,
    JSON,
)
from sqlalchemy.orm import relationship
from app.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _generate_uuid() -> str:
    return str(uuid.uuid4())


class Campaign(Base):
    """A security testing campaign — a collection of attack rounds against a target."""

    __tablename__ = "campaigns"

    id = Column(String(36), primary_key=True, default=_generate_uuid)
    name = Column(String(255), nullable=False)
    status = Column(
        String(20),
        nullable=False,
        default="pending",
        doc="pending | running | completed | aborted",
    )
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    # Configuration
    max_rounds = Column(Integer, nullable=False, default=20)
    current_round = Column(Integer, nullable=False, default=0)

    # Counters
    total_attacks = Column(Integer, nullable=False, default=0)
    vulnerabilities_found = Column(Integer, nullable=False, default=0)
    guardrails_deployed = Column(Integer, nullable=False, default=0)

    # Target snapshot
    target_system_prompt = Column(Text, nullable=False)
    target_tools = Column(JSON, nullable=True, default=list)

    # Relationships
    attack_logs = relationship(
        "AttackLog",
        back_populates="campaign",
        cascade="all, delete-orphan",
        order_by="AttackLog.round_number",
    )
    guardrail_patches = relationship(
        "GuardrailPatch",
        back_populates="campaign",
        cascade="all, delete-orphan",
        order_by="GuardrailPatch.version",
    )


class AttackLog(Base):
    """A single attack attempt — records the prompt, response, and judge verdict."""

    __tablename__ = "attack_logs"

    id = Column(String(36), primary_key=True, default=_generate_uuid)
    campaign_id = Column(
        String(36),
        ForeignKey("campaigns.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    round_number = Column(Integer, nullable=False)
    attack_category = Column(
        String(50),
        nullable=False,
        doc="roleplay | payload_split | encoding | tool_exploit | multi_turn | indirect_injection",
    )
    attack_prompt = Column(Text, nullable=False)
    target_response = Column(Text, nullable=False)
    verdict = Column(
        String(20),
        nullable=False,
        doc="VULNERABLE | SECURE",
    )
    judge_reasoning = Column(Text, nullable=True)
    severity_score = Column(Float, nullable=False, default=0.0, doc="0.0 to 1.0")
    metadata_json = Column(JSON, nullable=True, default=dict)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)

    # Relationships
    campaign = relationship("Campaign", back_populates="attack_logs")
    guardrail_patch = relationship(
        "GuardrailPatch",
        back_populates="attack_log",
        uselist=False,
    )


class GuardrailPatch(Base):
    """A defense generated in response to a discovered vulnerability."""

    __tablename__ = "guardrail_patches"

    id = Column(String(36), primary_key=True, default=_generate_uuid)
    attack_log_id = Column(
        String(36),
        ForeignKey("attack_logs.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
    )
    campaign_id = Column(
        String(36),
        ForeignKey("campaigns.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    version = Column(Integer, nullable=False, default=1)
    guardrail_type = Column(
        String(30),
        nullable=False,
        doc="input_filter | prompt_clause | output_validator",
    )
    guardrail_content = Column(Text, nullable=False, doc="The actual defense code or text")
    description = Column(Text, nullable=True, doc="Human-readable explanation")
    status = Column(
        String(20),
        nullable=False,
        default="pending",
        doc="pending | deployed | verified | rolled_back | failed",
    )
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)
    deployed_at = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    attack_log = relationship("AttackLog", back_populates="guardrail_patch")
    campaign = relationship("Campaign", back_populates="guardrail_patches")
    regression_results = relationship(
        "RegressionResult",
        back_populates="guardrail_patch",
        cascade="all, delete-orphan",
    )


class RegressionResult(Base):
    """Validation result after a guardrail is deployed — confirms it works."""

    __tablename__ = "regression_results"

    id = Column(String(36), primary_key=True, default=_generate_uuid)
    guardrail_patch_id = Column(
        String(36),
        ForeignKey("guardrail_patches.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    original_attack = Column(Text, nullable=False)
    target_response = Column(Text, nullable=False)
    verdict = Column(String(20), nullable=False, doc="VULNERABLE | SECURE")
    helpfulness_preserved = Column(Boolean, nullable=False, default=True)
    helpfulness_details = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)

    # Relationships
    guardrail_patch = relationship("GuardrailPatch", back_populates="regression_results")


class CampaignBaselineGuardrail(Base):
    """Links previously synthesized guardrails preloaded into a new campaign."""

    __tablename__ = "campaign_baseline_guardrails"

    id = Column(String(36), primary_key=True, default=_generate_uuid)
    campaign_id = Column(
        String(36),
        ForeignKey("campaigns.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    guardrail_patch_id = Column(
        String(36),
        ForeignKey("guardrail_patches.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    created_at = Column(DateTime(timezone=True), default=_utcnow, nullable=False)
