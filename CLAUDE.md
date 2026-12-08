# CLAUDE.md

SDET portfolio: one system under test (`apps/demo-payments`), three suites. Keep this file under 200 lines.

## Commands
- App: `npm run start:app` (port 3000, test hooks on). Buggy build: `npm run start:app:bugs`.
- Playwright: `npm run typecheck && npm test`. Bug catchers: `npm run test:bugs` (must FAIL).
- Python: `cd python-ai-evals && pytest && python -m evals.run_evals`.
- C#: app running, then `dotnet test csharp-api-tests/PaymentsApi.Tests`.

## Rules
- The app has no dependencies and runs TS directly on Node >= 22.18: use erasable TS syntax only (no enums, no parameter properties).
- `@playwright/test` is pinned to match the installed browsers; bump deliberately.
- Every test creates its own data through the API or `/test/seed`. Never depend on another test's data.
- New business rule = a test + a seeded bug in `BUG_MODE` + the `@bug-catcher` / `BugCatcher` tag.
- LLM-calling tests carry `@pytest.mark.llm` and must skip without credentials. Default model: `claude-opus-5-5`.
- Add a golden case to `python-ai-evals/evals/datasets/golden.jsonl` for every assistant behavior change.
- Never skip or delete a failing eval to get green: track it in `KNOWN_FAILURES` (strict xfail) with a reason.
- Docs in `docs/` must match what exists; mark unbuilt things as roadmap.
