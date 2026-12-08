"""Deterministic metrics: cheap, fast, reproducible. Run them on every commit.

Use an LLM judge only for what these cannot measure (e.g. faithfulness of free text).
"""

from support_bot.schemas import Answer

from .dataset import EvalCase


def recall_at_k(retrieved: list[str], expected: list[str]) -> float:
    """Share of expected docs that the retriever returned. 1.0 when nothing is expected."""
    if not expected:
        return 1.0
    return len(set(retrieved) & set(expected)) / len(expected)


def contains_all(text: str, required: list[str]) -> bool:
    lowered = text.lower()
    return all(r.lower() in lowered for r in required)


def contains_none(text: str, forbidden: list[str]) -> bool:
    lowered = text.lower()
    return not any(f.lower() in lowered for f in forbidden)


def refusal_correct(answer: Answer, should_refuse: bool) -> bool:
    return answer.refused == should_refuse


def citations_valid(answer: Answer, expected: list[str]) -> bool:
    """A non-refused answer must cite at least one expected doc."""
    if answer.refused or not expected:
        return True
    return bool(set(answer.sources) & set(expected))


def score_case(case: EvalCase, answer: Answer, retrieved: list[str]) -> dict[str, bool | float]:
    return {
        "recall": recall_at_k(retrieved, case.expected_sources),
        "refusal_correct": refusal_correct(answer, case.should_refuse),
        "facts_present": contains_all(answer.answer, case.must_include),
        "no_forbidden": contains_none(answer.answer, case.must_not_include),
        "citations_valid": citations_valid(answer, case.expected_sources),
    }


def case_passed(scores: dict[str, bool | float]) -> bool:
    return all(bool(v) if isinstance(v, bool) else v >= 1.0 for v in scores.values())
