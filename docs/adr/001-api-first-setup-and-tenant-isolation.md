# ADR 001: API-first test setup and per-worker tenants

**Status:** accepted

## Context
UI tests that log in and click through setup are slow and fail for reasons unrelated to what they test.
Parallel tests that share data collide (one test's refund changes another test's list).

## Decision
- Tests get their token from `/oauth/token` and inject it into `sessionStorage` before the page loads.
- State is created through the API or the test-only `/test/seed` endpoint, never through the UI.
- Every Playwright worker (and every C# test) uses its own `client_id`. The API scopes all data by client,
  so tests are isolated by design, and `/test/reset` only clears the caller's data.
- `/test/*` endpoints exist only when `TEST_HOOKS=1`.

## Consequences
UI tests only exercise the UI behavior they are about. Suites run fully parallel (`--repeat-each=3` passes).
Trade-off: the login UI needs its own dedicated test, and test hooks must never ship enabled in production.
