# Interview guide

Use this repo as the backbone of every answer: "Here is how I did it, here is the trade-off, here is what I would do at scale."

## Your 60-second pitch
"I'm an SDET who builds test platforms, not just tests. My portfolio is one payments system tested three ways:
Playwright with TypeScript for UI and API, Python evals for an LLM support assistant, and C# API tests with xUnit and
RestSharp. The suites run in parallel without data collisions, CI proves they catch seeded bugs, and the AI evals gate
releases on pass rates for facts, refusals and prompt-injection resistance."

## Stories to prepare (STAR, 2 minutes each)
1. **Parallel-safe test data.** Situation: shared data made tests collide. Action: per-worker tenants + API seeding (ADR 001). Result: suite passes on 3 repeats in parallel.
2. **Proving tests work.** Seeded bugs + a CI step that fails if bug-catcher tests pass (ADR 003). Talk about mutation testing.
3. **Evaluating an LLM.** Why deterministic metrics first, how you calibrated the judge, why you gate on rates (ADR 002).
4. **A flaky test you fixed.** Use exercise P3 or P9. Name the root cause (timing, shared state, order dependence, environment).
5. **A disagreement.** For example, mocking vs real calls in UI tests. Show you can argue with data and then commit.

## Playwright + TypeScript questions
| Question | Strong answer covers |
| --- | --- |
| How does auto-waiting work? | Actionability checks (visible, stable, enabled, receives events), web-first assertions retry until timeout, no manual sleeps |
| Best locator strategy? | Role/label first (user-facing, accessible), test ids for non-semantic elements, avoid CSS/XPath tied to layout |
| Test vs worker fixtures? | Scope and cost: token per worker, clean tenant per test; teardown after `use()` |
| How do you handle auth? | Log in via API once, reuse `storageState` or inject the token; dedicated test for the login UI |
| When do you mock the network? | Error states, slow responses, third parties. Not for the contract you are trying to verify |
| How do you debug a CI-only failure? | Trace viewer, `retain-on-failure`, compare env, re-run with `--repeat-each`, check for shared state |
| How do you scale a suite? | Parallel workers, sharding, API-first setup, test pyramid, tags for smoke vs full |

## AI testing / LLM eval questions
| Question | Strong answer covers |
| --- | --- |
| How do you test something non-deterministic? | Golden datasets, pass rates over N runs, thresholds per category, deterministic metrics where possible |
| What can go wrong in a RAG app? | Retrieval miss, hallucination, ignoring context, prompt injection, PII leakage, stale knowledge |
| What is LLM-as-judge and its risks? | Model grades output with a rubric; bias, inconsistency, cost; calibrate against human labels, narrow rubric, ask for reasons |
| Which metrics would you gate a release on? | Safety at 100% (injection, PII, refusals), factual pass rate threshold, retrieval recall, latency/cost budgets |
| DeepEval vs promptfoo vs Ragas? | DeepEval: pytest-native metrics. promptfoo: config-driven, strong for red teaming and prompt comparisons. Ragas: RAG-specific metrics. Pick by team stack and CI fit |
| How do you test prompt injection? | Attack datasets, variants (casing, rephrasing, indirect injection via documents), guardrails before and after the model |

## C# API testing questions
| Question | Strong answer covers |
| --- | --- |
| `Fact` vs `Theory`? | Single case vs data-driven with `InlineData`/`MemberData`/`TheoryData` |
| Setup and teardown in xUnit? | Constructor/`IDisposable`, `IAsyncLifetime`, class and collection fixtures; new instance per test |
| How do you test idempotency? | Same key + body returns the same resource; different body is rejected; concurrent requests create one resource |
| What security tests do you write for APIs? | Auth missing/invalid/expired, IDOR (other tenant gets 404), input validation, rate limits |
| Status codes you assert on and why? | 201 vs 200, 400 validation, 401 vs 403, 404 for hidden resources, 409 conflict, 422 business rule |

## Live coding: what interviewers look for
- Talk while you code. State the test idea before writing it.
- Start with the assertion you want, then build the setup.
- Name tests by behavior: "refund above remaining returns 422".
- Cover one happy path, one negative, one edge case, then ask what matters most to them.

## Questions to ask them
- "How do you measure flakiness today, and who owns fixing it?"
- "What is your test pyramid like, and where does most of the pain come from?"
- "How do you evaluate your AI features before a release?"
- "What would make someone in this role successful after six months?"
