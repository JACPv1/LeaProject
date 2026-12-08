# LeaProject: an SDET portfolio you can run in one command

One small payments system, tested three ways, the way a strong SDET would in a real team:

| Suite | Stack | What it proves |
| --- | --- | --- |
| [`playwright/`](playwright/) | **Playwright + TypeScript** | Fixtures, page objects, API-first setup, parallel-safe test data, network mocking, data-driven negative tests, hard UI patterns |
| [`python-ai-evals/`](python-ai-evals/) | **Python + pytest**, Claude as a judge | Evaluating an LLM (RAG) assistant: golden datasets, retrieval recall, refusal and prompt-injection tests, PII checks, calibrated LLM-as-judge, CI quality gates |
| [`csharp-api-tests/`](csharp-api-tests/) | **C# + xUnit + RestSharp** | REST API testing in .NET: typed client, theories, idempotency, concurrency, tenant-isolation security tests |

The system under test is [`apps/demo-payments`](apps/demo-payments/): an OAuth-protected payments API with a state machine
(`authorized -> captured -> partially_refunded -> refunded`, plus `failed`), idempotency keys, webhooks, a checkout UI,
test-only seed/reset hooks, and **seeded bugs you can switch on** to prove the tests catch them.

> Learning track: start with [docs/learning-roadmap.md](docs/learning-roadmap.md), practice with
> [docs/exercises.md](docs/exercises.md), and prepare interviews with [docs/interview-guide.md](docs/interview-guide.md).

## Quick start

Requirements: Node 22.18+, Python 3.11+, .NET 8 SDK.

```bash
# Playwright (starts the app automatically)
npm ci && npx playwright install chromium
npm test                    # API + UI suites
npm run test:bugs           # runs against a buggy build: these tests SHOULD fail
npm run test:the-internet   # UI patterns on the public practice site (needs internet)

# Python AI evals
cd python-ai-evals && python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev,llm]"
pytest                                     # offline provider; LLM-judge tests skip without credentials
python -m evals.run_evals                  # scorecard + quality gates
EVAL_PROVIDER=claude pytest                # evaluate the real model (needs `ant auth login` or ANTHROPIC_API_KEY)

# C# API tests (start the app first)
npm run start:app &
dotnet test csharp-api-tests/PaymentsApi.Tests
```

## What runs in CI

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs four jobs on every PR and nightly:

1. **Playwright**: typecheck, API + UI suites, then a step that **requires the bug-catcher tests to fail** against a buggy build (a cheap form of mutation testing). The HTML report with traces is uploaded.
2. **the-internet**: hard UI patterns against a public site, non-blocking.
3. **Python evals**: pytest, then the eval scorecard with per-category gates. LLM-judge tests run when the `ANTHROPIC_API_KEY` secret is set.
4. **C#**: starts the app and runs `dotnet test` with a TRX report.

## Repository map

```text
apps/demo-payments/        system under test (TypeScript, no dependencies)
playwright/framework/      fixtures, API client, page objects, test-data builders
playwright/tests/          api/, ui/, the-internet/
python-ai-evals/           support_bot/ (the AI under test), evals/ (dataset, metrics, judge), tests/
csharp-api-tests/          PaymentsApi.Tests (xUnit + RestSharp)
docs/                      roadmap, exercises, interview guide, ADRs
```

## Design decisions

- [ADR 001: API-first test setup and per-worker tenants](docs/adr/001-api-first-setup-and-tenant-isolation.md)
- [ADR 002: Deterministic metrics first, LLM judge second](docs/adr/002-deterministic-metrics-before-llm-judge.md)
- [ADR 003: Seeded bugs to prove the suite works](docs/adr/003-seeded-bugs.md)

## Roadmap (honest status)

Built: everything above. Next: Playwright sharding + merged reports, a flakiness dashboard fed by the JSON reporter,
contract tests (OpenAPI schema validation), visual regression, k6 load test, and a DeepEval or promptfoo port of the evals.
