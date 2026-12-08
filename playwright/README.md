# Playwright + TypeScript

```bash
npm test                 # api + ui projects; the config starts the app with TEST_HOOKS=1
npm run test:api
npm run test:ui
npm run test:bugs        # against BUG_MODE=refund-overflow,double-capture: expected to FAIL
npm run test:the-internet
npx playwright test --repeat-each=3   # flakiness check
npm run report
```

| Path | Purpose |
| --- | --- |
| `framework/fixtures.ts` | Worker-scoped tenant + token, per-test reset, API-authenticated `page`, page objects |
| `framework/payments-api.ts` | API client: raw methods for negative tests, typed helpers for setup |
| `framework/pages/` | Page objects with role/label locators |
| `framework/test-data.ts` | Builders and test cards |
| `tests/api/` | Auth, lifecycle, state machine, validation, idempotency, tenant isolation, webhooks |
| `tests/ui/` | Checkout, sign in, list actions, network interception and mocking |
| `tests/the-internet/` | Dynamic loading, iframes, shadow DOM, popups, dialogs, uploads, basic auth |
