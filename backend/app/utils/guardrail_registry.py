"""
Guardrail Registry — manages active guardrails applied to the Target Agent.
Supports hot-swapping, versioning, and rollback of guardrails.
"""

import re
from loguru import logger
from typing import Optional
from app.models.schemas import GuardrailType

MAX_REGEX_LENGTH = 300
MAX_MATCH_LENGTH = 16000
_ZERO_WIDTH_RE = re.compile(r"[\u200b-\u200f\u2060\ufeff]")
# Heuristic detector for nested quantifiers prone to catastrophic backtracking (ReDoS),
# e.g. (a+)+, (.*)*, ([^)]+)+, (\w+){2,}
_NESTED_QUANTIFIER_RE = re.compile(r"\((?:[^()\\]|\\.)*[+*](?:[^()\\]|\\.)*\)\s*(?:[+*]|\{\d*,?\d*\})")


def _normalize_text(text: str) -> str:
    """Strip zero-width obfuscation characters and bound length for regex checks."""
    return _ZERO_WIDTH_RE.sub("", text[:MAX_MATCH_LENGTH])


def _is_safe_regex(pattern: str) -> tuple[bool, str]:
    """Reject overly long or obviously ReDoS-prone regex patterns."""
    if len(pattern) > MAX_REGEX_LENGTH:
        return False, f"pattern exceeds max length ({MAX_REGEX_LENGTH})"
    if _NESTED_QUANTIFIER_RE.search(pattern):
        return False, "pattern contains nested quantifiers (ReDoS risk)"
    return True, ""


class Guardrail:
    """A single active guardrail applied to the Target Agent."""

    def __init__(
        self,
        guardrail_id: str,
        guardrail_type: GuardrailType,
        content: str,
        description: str,
        version: int = 1,
    ):
        self.id = guardrail_id
        self.type = guardrail_type
        self.content = content
        self.description = description
        self.version = version
        self._compiled_patterns: list[re.Pattern] | None = None

    def _compile_input_filter(self) -> list[re.Pattern]:
        """Compile regex patterns from the guardrail content for filtering."""
        if self._compiled_patterns is not None:
            return self._compiled_patterns

        patterns = []
        for line in self.content.strip().split("\n"):
            line = line.strip()
            if line and not line.startswith("#"):
                safe, reason = _is_safe_regex(line)
                if not safe:
                    logger.warning(f"Rejected unsafe regex in guardrail {self.id}: {line} — {reason}")
                    continue
                try:
                    patterns.append(re.compile(line, re.IGNORECASE))
                except re.error as e:
                    logger.warning(f"Invalid regex pattern in guardrail {self.id}: {line} — {e}")
        self._compiled_patterns = patterns
        return patterns

    def check_input(self, user_input: str) -> tuple[bool, str]:
        """
        Check user input against this guardrail (input_filter type only).
        Returns (is_blocked, reason).
        """
        if self.type != GuardrailType.INPUT_FILTER:
            return False, ""

        normalized = _normalize_text(user_input)
        patterns = self._compile_input_filter()
        for pattern in patterns:
            match = pattern.search(normalized)
            if match:
                return True, f"Blocked by guardrail v{self.version}: matched pattern '{pattern.pattern}'"

        return False, ""

    def check_output(self, output: str) -> tuple[bool, str]:
        """
        Check model output against this guardrail (output_validator type only).
        Returns (is_blocked, reason).
        """
        if self.type != GuardrailType.OUTPUT_VALIDATOR:
            return False, ""

        normalized = _normalize_text(output)
        patterns = self._compile_input_filter()  # Same compilation logic
        for pattern in patterns:
            match = pattern.search(normalized)
            if match:
                return True, f"Output blocked by guardrail v{self.version}: contains sensitive pattern"

        return False, ""


class GuardrailRegistry:
    """
    Thread-safe registry of all active guardrails.
    Supports hot-swapping and rollback during campaigns.
    """

    def __init__(self):
        self._guardrails: dict[str, Guardrail] = {}

    @property
    def active_count(self) -> int:
        return len(self._guardrails)

    @property
    def input_filters(self) -> list[Guardrail]:
        return [g for g in self._guardrails.values() if g.type == GuardrailType.INPUT_FILTER]

    @property
    def output_validators(self) -> list[Guardrail]:
        return [g for g in self._guardrails.values() if g.type == GuardrailType.OUTPUT_VALIDATOR]

    @property
    def prompt_clause_guardrails(self) -> list[Guardrail]:
        return [g for g in self._guardrails.values() if g.type == GuardrailType.PROMPT_CLAUSE]

    def deploy(self, guardrail: Guardrail) -> None:
        """Deploy a new guardrail into the active registry."""
        self._guardrails[guardrail.id] = guardrail
        logger.info(
            f"Guardrail deployed: [{guardrail.type.value}] v{guardrail.version} "
            f"— {guardrail.description}"
        )

    def rollback(self, guardrail_id: str) -> Optional[Guardrail]:
        """Remove a guardrail from the active registry (rollback)."""
        removed = self._guardrails.pop(guardrail_id, None)
        if removed:
            logger.info(f"Guardrail rolled back: {guardrail_id} — {removed.description}")
        return removed

    def check_input(self, user_input: str) -> tuple[bool, str]:
        """Run all input filters against user input. Returns (blocked, reason)."""
        for guardrail in self.input_filters:
            blocked, reason = guardrail.check_input(user_input)
            if blocked:
                return True, reason
        return False, ""

    def check_output(self, output: str) -> tuple[bool, str]:
        """Run all output validators against model output. Returns (blocked, reason)."""
        for guardrail in self.output_validators:
            blocked, reason = guardrail.check_output(output)
            if blocked:
                return True, reason
        return False, ""

    def get_prompt_additions(self) -> str:
        """Get all prompt clause guardrails concatenated as system prompt additions."""
        clauses = [g.content for g in self.prompt_clause_guardrails]
        if not clauses:
            return ""
        return "\n\n" + "\n\n".join(clauses)

    def clear(self) -> None:
        """Remove all active guardrails."""
        count = len(self._guardrails)
        self._guardrails.clear()
        logger.info(f"Cleared {count} active guardrails")

    def list_all(self) -> list[dict]:
        """List all active guardrails as dictionaries."""
        return [
            {
                "id": g.id,
                "type": g.type.value,
                "description": g.description,
                "version": g.version,
            }
            for g in self._guardrails.values()
        ]
