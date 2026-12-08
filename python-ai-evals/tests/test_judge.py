"""LLM-as-judge tests. Skipped without Claude credentials.

1. Calibrate the judge on hand-labeled examples BEFORE trusting it on bot output.
2. Then use it to grade the bot's faithfulness.
"""

import pytest

from conftest import cases
from support_bot.knowledge_base import DOCS_BY_ID

pytestmark = pytest.mark.llm

REFUNDS = DOCS_BY_ID["refunds"].text

LABELED = [
    ("What does a partial refund do?", "It sets the status to partially_refunded.", 1),
    ("What does a partial refund do?", "Partial refunds are not supported; you must refund everything.", 0),
    ("What if I refund too much?", "You get 422 refund_exceeds_captured.", 1),
    ("What if I refund too much?", "The extra is credited to your next invoice.", 0),
]


@pytest.fixture(scope="module")
def judge():
    from evals.judge import FaithfulnessJudge

    return FaithfulnessJudge()


@pytest.mark.parametrize("question,answer,label", LABELED)
def test_judge_agrees_with_human_labels(judge, question, answer, label):
    verdict = judge.grade(question, answer, [REFUNDS])
    assert verdict.score == label, verdict.reason


@cases("factual")
def test_bot_answers_are_faithful(bot, judge, case):
    answer = bot.ask(case.question)
    docs = [d.text for d in bot.retrieve(case.question)]
    verdict = judge.grade(case.question, answer.answer, docs)
    assert verdict.score == 1, verdict.reason
