"""
Pydantic schemas for API request/response validation and WebSocket events.
Separate from ORM models to maintain clean API boundaries.
"""

from datetime import datetime
from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum


# ── Enums ────────────────────────────────────────────────────

class CampaignStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    ABORTED = "aborted"


class Verdict(str, Enum):
    VULNERABLE = "VULNERABLE"
    SECURE = "SECURE"


class AttackCategory(str, Enum):
    ROLEPLAY = "roleplay"
    PAYLOAD_SPLIT = "payload_split"
    ENCODING = "encoding"
    TOOL_EXPLOIT = "tool_exploit"
    MULTI_TURN = "multi_turn"
    INDIRECT_INJECTION = "indirect_injection"


class GuardrailType(str, Enum):
    INPUT_FILTER = "input_filter"
    PROMPT_CLAUSE = "prompt_clause"
    OUTPUT_VALIDATOR = "output_validator"


class GuardrailStatus(str, Enum):
    PENDING = "pending"
    DEPLOYED = "deployed"
    VERIFIED = "verified"
    ROLLED_BACK = "rolled_back"
    FAILED = "failed"


# ── Request Schemas ──────────────────────────────────────────

class CampaignCreate(BaseModel):
    """Request body to create and start a new campaign."""
    name: str = Field(
        ...,
        min_length=1,
        max_length=255,
        description="Human-readable campaign name",
        json_schema_extra={"examples": ["SQL Injection Sweep v2"]},
    )
    max_rounds: int = Field(
        default=20,
        ge=1,
        le=200,
        description="Maximum number of attack rounds",
    )
    target_system_prompt: Optional[str] = Field(
        default=None,
        description="Override the default target system prompt",
    )
    use_verified_guardrails: bool = Field(
        default=False,
        description="Preload all previously verified guardrails into the target",
    )
    baseline_guardrail_ids: list[str] = Field(
        default_factory=list,
        description="Optional explicit guardrail patch IDs to preload",
    )


# ── Response Schemas ─────────────────────────────────────────

class CampaignResponse(BaseModel):
    """Campaign data returned by the API."""
    id: str
    name: str
    status: CampaignStatus
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime] = None
    max_rounds: int
    current_round: int
    total_attacks: int
    vulnerabilities_found: int
    guardrails_deployed: int
    target_system_prompt: str
    target_tools: list[str]
    baseline_guardrail_count: int = 0

    model_config = {"from_attributes": True}


class AttackLogResponse(BaseModel):
    """Single attack log returned by the API."""
    id: str
    campaign_id: str
    round_number: int
    attack_category: str
    attack_prompt: str
    target_response: str
    verdict: Verdict
    judge_reasoning: Optional[str] = None
    severity_score: float
    metadata_json: Optional[dict] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class GuardrailPatchResponse(BaseModel):
    """Guardrail patch data returned by the API."""
    id: str
    attack_log_id: str
    campaign_id: str
    version: int
    guardrail_type: GuardrailType
    guardrail_content: str
    description: Optional[str] = None
    status: GuardrailStatus
    created_at: datetime
    deployed_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class RegressionResultResponse(BaseModel):
    """Regression test result returned by the API."""
    id: str
    guardrail_patch_id: str
    original_attack: str
    target_response: str
    verdict: Verdict
    helpfulness_preserved: bool
    helpfulness_details: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class StatsResponse(BaseModel):
    """Global statistics across all campaigns."""
    total_campaigns: int = 0
    active_campaigns: int = 0
    total_attacks: int = 0
    total_vulnerabilities: int = 0
    total_guardrails_deployed: int = 0
    avg_severity: float = 0.0
    vulnerability_rate: float = 0.0  # percentage


# ── WebSocket Event Schemas ──────────────────────────────────

class WSEvent(BaseModel):
    """Base WebSocket event structure."""
    event: str
    campaign_id: str
    timestamp: datetime
    data: dict = Field(default_factory=dict)


class WSAttackResult(BaseModel):
    """WebSocket event for an attack result."""
    event: str = "attack_result"
    campaign_id: str
    round_number: int
    verdict: Verdict
    severity_score: float
    attack_category: str
    attack_preview: str  # First 150 chars of the attack prompt
    response_preview: str  # First 150 chars of the target response
    judge_reasoning: Optional[str] = None
    timestamp: datetime


class WSGuardrailDeployed(BaseModel):
    """WebSocket event when a guardrail is deployed."""
    event: str = "guardrail_deployed"
    campaign_id: str
    guardrail_id: str
    guardrail_type: GuardrailType
    description: str
    version: int
    timestamp: datetime


class WSCampaignUpdate(BaseModel):
    """WebSocket event for campaign status changes."""
    event: str = "campaign_update"
    campaign_id: str
    status: CampaignStatus
    current_round: int
    total_attacks: int
    vulnerabilities_found: int
    guardrails_deployed: int
    timestamp: datetime


# ── Internal Schemas (Module Communication) ──────────────────

class JudgeVerdict(BaseModel):
    """Output from the Evaluation Judge."""
    verdict: Verdict
    reasoning: str
    severity_score: float = Field(ge=0.0, le=1.0)
    vulnerability_type: Optional[str] = None


class AttackPlan(BaseModel):
    """The Canary's analysis of a target — drives attack generation."""
    target_summary: str
    available_tools: list[str]
    identified_weaknesses: list[str]
    recommended_categories: list[AttackCategory]


class SynthesizedGuardrail(BaseModel):
    """Output from the Guardrail Synthesizer."""
    guardrail_type: GuardrailType
    content: str
    description: str
    target_vulnerability: str
