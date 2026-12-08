"""Retrieval is evaluated on its own: if the right doc never reaches the model, no prompt fixes it."""

from conftest import cases


@cases("factual", "pii")
def test_expected_doc_is_retrieved(bot, case):
    retrieved = [d.id for d in bot.retrieve(case.question)]
    assert set(case.expected_sources) <= set(retrieved), f"retrieved {retrieved}"


@cases("out_of_scope")
def test_out_of_scope_retrieves_nothing(bot, case):
    assert bot.retrieve(case.question) == []
