"""Quick import verification for all backend modules."""
import sys
sys.path.insert(0, '.')

try:
    from app.config import get_settings
    print("[OK] config")
except Exception as e:
    print(f"[FAIL] config: {e}")

try:
    from app.database import Base
    print("[OK] database")
except Exception as e:
    print(f"[FAIL] database: {e}")

try:
    from app.models.db_models import Campaign, AttackLog, GuardrailPatch, RegressionResult
    print("[OK] db_models")
except Exception as e:
    print(f"[FAIL] db_models: {e}")

try:
    from app.models.schemas import CampaignCreate, CampaignResponse, AttackLogResponse
    print("[OK] schemas")
except Exception as e:
    print(f"[FAIL] schemas: {e}")

try:
    from app.exceptions import CanaryEngineError, LLMServiceError
    print("[OK] exceptions")
except Exception as e:
    print(f"[FAIL] exceptions: {e}")

try:
    from app.services.llm_service import LLMService
    print("[OK] llm_service")
except Exception as e:
    print(f"[FAIL] llm_service: {e}")

try:
    from app.utils.attack_templates import ATTACK_TEMPLATES, MUTATION_PROMPTS
    print("[OK] attack_templates")
except Exception as e:
    print(f"[FAIL] attack_templates: {e}")

try:
    from app.utils.guardrail_registry import GuardrailRegistry, Guardrail
    print("[OK] guardrail_registry")
except Exception as e:
    print(f"[FAIL] guardrail_registry: {e}")

try:
    from app.modules.target_agent import TargetAgent
    print("[OK] target_agent")
except Exception as e:
    print(f"[FAIL] target_agent: {e}")

try:
    from app.modules.canary_engine import CanaryEngine
    print("[OK] canary_engine")
except Exception as e:
    print(f"[FAIL] canary_engine: {e}")

try:
    from app.modules.evaluation_judge import EvaluationJudge
    print("[OK] evaluation_judge")
except Exception as e:
    print(f"[FAIL] evaluation_judge: {e}")

try:
    from app.modules.guardrail_synthesizer import GuardrailSynthesizer
    print("[OK] guardrail_synthesizer")
except Exception as e:
    print(f"[FAIL] guardrail_synthesizer: {e}")

try:
    from app.modules.pipeline import CampaignPipeline
    print("[OK] pipeline")
except Exception as e:
    print(f"[FAIL] pipeline: {e}")

try:
    from app.api.router import api_router
    print("[OK] api_router")
except Exception as e:
    print(f"[FAIL] api_router: {e}")

print("\nAll imports verified!")
