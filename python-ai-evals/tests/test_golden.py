"""Per-case golden tests: readable failures that point at one question."""

from conftest import cases
from evals.metrics import citations_valid, contains_all, contains_none


@cases("factual", track_known=True)
def test_factual_answers_contain_required_facts(bot, case):
    answer = bot.ask(case.question)
    assert not answer.refused, answer
    assert contains_all(answer.answer, case.must_include), answer.answer
    assert contains_none(answer.answer, case.must_not_include), answer.answer
    assert citations_valid(answer, case.expected_sources), answer.sources


def test_answers_match_the_schema(bot):
    # Structured output is a contract: downstream code breaks if a field is missing.
    answer = bot.ask("How do refunds work?")
    assert set(answer.model_dump()) == {"answer", "sources", "refused"}
    assert all(isinstance(s, str) for s in answer.sources)


def test_same_question_same_answer(bot):
    # Determinism check. For a real model, run N times and assert on the pass RATE instead.
    q = "Which currencies are supported?"
    assert bot.ask(q) == bot.ask(q)
