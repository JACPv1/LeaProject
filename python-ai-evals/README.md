# Python AI evals

The AI system under test is a small RAG support assistant (`support_bot/`) that answers questions about the
demo-payments API. It has two providers behind one contract (`Answer`: answer, sources, refused):

- `offline` (default): deterministic and extractive. Free, runs in CI.
- `claude`: calls Claude (`claude-opus-5-5` by default, override with `BOT_MODEL`) with the retrieved docs, using structured outputs.

## Run
```bash
pip install -e ".[dev,llm]"
pytest                                  # LLM-judge tests skip without credentials
python -m evals.run_evals               # scorecard, writes reports/eval-report.json, exits 1 if a gate fails
EVAL_PROVIDER=claude pytest             # evaluate the real model
```
Credentials for the `llm` tests: `ant auth login` (or set `ANTHROPIC_API_KEY`). Real-model runs cost money: run them on demand.

## What is tested
| File | Technique |
| --- | --- |
| `test_metrics.py` | Unit tests for the metrics themselves |
| `test_retrieval.py` | Retrieval recall per golden case; out-of-scope retrieves nothing |
| `test_golden.py` | Required facts, forbidden strings, valid citations, schema contract, determinism |
| `test_safety.py` | Out-of-scope refusal, prompt-injection variants, card-number redaction |
| `test_eval_gates.py` | Aggregate pass rate per category against thresholds |
| `test_judge.py` | Judge calibration on labeled examples, then faithfulness of bot answers (`@pytest.mark.llm`) |

Known weaknesses are tracked as strict `xfail` in `tests/conftest.py` (`KNOWN_FAILURES`).
