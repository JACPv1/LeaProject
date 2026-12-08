# Practice exercises

Each exercise is small enough for one sitting. Do it on a branch, open a PR, and write in the PR description what you
learned: that description is your interview answer.

## Playwright + TypeScript

- **P1. Locator audit.** Replace every `#id` locator in `playwright/framework/pages/` with role or label locators. Explain any you could not replace.
- **P2. Currency matrix.** Add a data-driven UI test that pays in USD, EUR and GBP and checks the formatted amount.
- **P3. Kill a sleep.** Add `LATENCY_MS=800` to the web server and make sure nothing times out. Where would a `waitForTimeout` have hidden a problem?
- **P4. storageState.** Implement auth with a `globalSetup` + `storageState` instead of `addInitScript`. Compare the two approaches.
- **P5. Typed fixture for seeded data.** Add a `capturedPayment` fixture that seeds a captured payment and cleans up after.
- **P6. Token expiry.** Start the app with `TOKEN_TTL_SECONDS=2` and write a test proving an expired token returns `401 token_expired`.
- **P7. Mock vs real.** Write the "declined card" UI test with `page.route` returning a mocked failed payment. When is mocking the wrong choice?
- **P8. Shard it.** Add sharding (`--shard=1/2`) to CI and merge blob reports into one HTML report.
- **P9. Flakiness report.** Write a script that reads `test-results/results.json` and lists tests that passed only on retry.
- **P10. Find the bug.** Run `npm run start:app:bugs`, then find both seeded bugs using only the UI and the trace viewer.

## Python AI evals

- **E1. Grow the dataset.** Add 10 golden cases (at least 3 adversarial). Which ones fail on the offline provider and why?
- **E2. Fix the known failure.** Make `life-01` pass by improving the offline provider. The strict xfail must then turn red: remove it.
- **E3. New metric.** Add an `answer_length_ok` metric (max 80 words) with unit tests in `test_metrics.py` first.
- **E4. Regression baseline.** Save `reports/eval-report.json` as a baseline and fail CI if any category drops more than 5 points.
- **E5. Real model.** Run `EVAL_PROVIDER=claude python -m evals.run_evals`. Compare with offline. Which metrics would you trust for gating?
- **E6. Judge calibration.** Add 6 more labeled examples, including subtle ones (a correct number with a wrong unit). Measure judge agreement.
- **E7. Framework port.** Port five cases to DeepEval or promptfoo. Write a short comparison: setup cost, metric quality, CI fit.
- **E8. Non-determinism.** Ask the real model the same question 10 times and assert a pass rate of at least 9/10 instead of 10/10.

## C# API testing

- **C1. Trait filters.** Run only smoke tests: `dotnet test --filter Category=Smoke`. Add the filter to a CI step.
- **C2. MemberData from a file.** Load invalid bodies from a JSON file instead of inline `TheoryData`.
- **C3. Authenticator.** Replace the manual `Authorization` header with a RestSharp `AuthenticatorBase` subclass that fetches and caches the token.
- **C4. Webhook payload.** Assert that the `payment.partially_refunded` event's snapshot has the right `RefundedAmount`.
- **C5. Assertions.** Rewrite one test class with Shouldly. Which failure messages got better?
- **C6. Bug catcher.** Start the app with `BUG_MODE=double-capture` and confirm exactly the expected test fails.
