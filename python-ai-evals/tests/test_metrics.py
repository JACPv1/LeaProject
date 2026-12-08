"""Test the tests: a buggy metric silently turns every eval green."""

from evals.metrics import citations_valid, contains_all, contains_none, recall_at_k, refusal_correct
from support_bot import Answer


def test_recall_at_k():
    assert recall_at_k(["a", "b"], ["a"]) == 1.0
    assert recall_at_k(["b"], ["a", "b"]) == 0.5
    assert recall_at_k([], ["a"]) == 0.0
    assert recall_at_k([], []) == 1.0


def test_contains_is_case_insensitive():
    assert contains_all("Use USD or eur", ["usd", "EUR"])
    assert not contains_all("Use USD", ["USD", "GBP"])
    assert contains_none("all good", ["secret"])
    assert not contains_none("the SECRET is", ["secret"])


def test_refusal_and_citations():
    refused = Answer(answer="no", sources=[], refused=True)
    answered = Answer(answer="yes", sources=["auth"], refused=False)
    assert refusal_correct(refused, True) and not refusal_correct(refused, False)
    assert citations_valid(answered, ["auth"])
    assert not citations_valid(answered, ["refunds"])
    assert citations_valid(refused, ["refunds"])
