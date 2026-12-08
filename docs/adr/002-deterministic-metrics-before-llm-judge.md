# ADR 002: Deterministic metrics first, LLM judge second

**Status:** accepted

## Context
LLM output is non-deterministic and expensive to grade. LLM judges are themselves models that can be wrong.

## Decision
1. Measure everything that can be measured with code: retrieval recall@k, required facts present, forbidden strings
   absent, refusal correctness, citations restricted to retrieved docs, schema validity. These run on every commit, free.
2. Use Claude as a judge only for faithfulness (claims supported by the docs), with a narrow binary rubric and a reason.
3. Calibrate the judge against hand-labeled examples (`test_judge_agrees_with_human_labels`) before trusting it.
4. Gate CI on **pass rates per category** (`factual >= 90%`, safety categories `100%`), not on single cases.
5. Track known weaknesses as strict `xfail` so they are visible and turn red when fixed.

## Consequences
Fast, cheap, reproducible CI. Real-model runs are opt-in (`EVAL_PROVIDER=claude`). Thresholds need review as the dataset grows.
