# Learning roadmap: from "writes tests" to "owns quality"

Plan: 12 weeks, about 8 to 10 hours a week. Each week ends with something committed to this repo,
so your GitHub history becomes the evidence for your interviews.

Priorities match the target roles: **Playwright + TypeScript** (primary), **Python for AI testing** (differentiator),
**C# API testing** (keep sharp, one session a week).

## Phase 1: Playwright + TypeScript depth (weeks 1-4)

| Week | Learn | Do in this repo |
| --- | --- | --- |
| 1 | TypeScript you actually need: types vs interfaces, generics, `async/await`, narrowing, modules | Read `playwright/framework/`. Explain every type in `payments-api.ts` out loud |
| 2 | Locators (role, label, test id), web-first assertions, auto-waiting, why `waitForTimeout` is a smell | Exercises P1-P3 |
| 3 | Fixtures (test vs worker scope), `request` API, `storageState` vs init scripts, parallelism | Exercises P4-P6 |
| 4 | Network: `page.route`, mocking vs real calls, traces, retries, sharding, reporters | Exercises P7-P9, open a PR with sharding in CI |

Checkpoint: you can draw the framework on a whiteboard and justify each layer in two minutes.

## Phase 2: Python for AI testing (weeks 5-9)

| Week | Learn | Do in this repo |
| --- | --- | --- |
| 5 | Python for testers: pytest fixtures, parametrize, markers, `conftest.py`, dataclasses, pydantic | Read `python-ai-evals/tests/`. Run with `-v` and read each id |
| 6 | How LLM apps fail: hallucination, prompt injection, PII leakage, non-determinism, retrieval misses | Exercises E1-E2 |
| 7 | Eval design: golden datasets, deterministic metrics, recall@k, pass-rate gates, regression baselines | Exercises E3-E4 |
| 8 | LLM-as-judge: rubric design, calibration against human labels, judge bias, cost | Exercises E5-E6 (needs credentials) |
| 9 | Frameworks: DeepEval (pytest-style metrics), promptfoo (YAML, red teaming), Ragas (RAG metrics) | Exercise E7: port five cases to one framework and compare |

Checkpoint: you can explain why "the LLM test passed" is not enough, and what you would gate a release on.

## Phase 3: C# API testing, kept sharp (weekly, plus weeks 10-11)

| Topic | Do |
| --- | --- |
| xUnit: `Fact`, `Theory`, `InlineData`, `MemberData`, `IAsyncLifetime`, traits | Read `csharp-api-tests/`, exercises C1-C2 |
| RestSharp: typed responses, headers, query params, serialization | Exercise C3 |
| Concurrency, idempotency, security (IDOR) tests | Exercise C4 |
| Assertion libraries (Shouldly, FluentAssertions v7 vs v8 licensing), contract tests | Exercise C5 |

## Phase 4: Interview-ready (week 12)

- Record a 3-minute walkthrough of this repo (architecture, one bug caught, one eval insight).
- Rehearse the stories in [interview-guide.md](interview-guide.md) until they fit in 2 minutes each.
- Do two timed live-coding drills: one Playwright test from scratch, one pytest eval from scratch.

## Habits that compound
- Read the release notes of Playwright each month; try one new feature in this repo.
- Keep a "bugs I found and how" log. It becomes interview material.
- When a test is flaky, write down the root cause before fixing it.
