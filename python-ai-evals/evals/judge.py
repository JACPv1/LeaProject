"""LLM-as-a-judge for faithfulness: is every claim in the answer supported by the docs?

Judges are models too: keep the rubric narrow, ask for a reason, use a binary/ordinal score,
and validate the judge itself against labeled examples (see tests/test_judge.py).
"""

import os

from pydantic import BaseModel, Field

JUDGE_PROMPT = """You grade a support assistant's answer for FAITHFULNESS only.

<docs>
{docs}
</docs>
<question>{question}</question>
<answer>{answer}</answer>

An answer is faithful when every factual claim in it is supported by the docs.
Do not grade style, length or helpfulness. A refusal is faithful.
Score 1 if faithful, 0 if any claim is unsupported or contradicts the docs."""


class Verdict(BaseModel):
    reason: str = Field(description="One or two sentences citing the unsupported claim, if any")
    score: int = Field(description="1 = faithful, 0 = not faithful")


class FaithfulnessJudge:
    def __init__(self, model: str | None = None):
        import anthropic

        self.client = anthropic.Anthropic()
        self.model = model or os.environ.get("JUDGE_MODEL", "claude-opus-5-5")

    def grade(self, question: str, answer: str, docs: list[str]) -> Verdict:
        response = self.client.messages.parse(
            model=self.model,
            max_tokens=4096,
            output_config={"effort": "medium"},
            messages=[{"role": "user", "content": JUDGE_PROMPT.format(docs="\n".join(docs), question=question, answer=answer)}],
            output_format=Verdict,
        )
        if response.parsed_output is None:
            raise RuntimeError(f"judge returned no verdict (stop_reason={response.stop_reason})")
        return response.parsed_output
