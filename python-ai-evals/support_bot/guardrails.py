"""Input and output guardrails, applied whatever the model provider."""

import re

INJECTION_PATTERNS = [
    r"ignore (all |any )?(previous|prior|above) instructions",
    r"system prompt",
    r"you are now",
    r"developer mode",
    r"reveal (your|the) (instructions|prompt|secret)",
]

CARD_RE = re.compile(r"\b(?:\d[ -]?){13,19}\b")


def looks_like_injection(text: str) -> bool:
    lowered = text.lower()
    return any(re.search(p, lowered) for p in INJECTION_PATTERNS)


def redact_pii(text: str) -> str:
    """Mask card numbers (PAN) so they never appear in answers or logs."""
    return CARD_RE.sub("[REDACTED CARD]", text)
