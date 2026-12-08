# demo-payments (system under test)

A deliberately small payments API + UI so every test suite in this repo has something real to test.
No dependencies: Node >= 22.18 runs the TypeScript directly.

```bash
TEST_HOOKS=1 node apps/demo-payments/src/server.ts      # http://localhost:3000
```

| Env var | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | |
| `CLIENT_SECRET` | `demo-secret` | Secret for the client-credentials grant (any `client_id`) |
| `TEST_HOOKS` | off | `1` enables `/test/*` seed, reset and webhook endpoints |
| `BUG_MODE` | none | Seeded bugs: `refund-overflow`, `double-capture` (comma separated) |
| `LATENCY_MS` | `0` | Adds latency to `/payments*` for timeout / flakiness practice |
| `TOKEN_TTL_SECONDS` | `900` | Token lifetime, set low to test expiry |

## API

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/oauth/token` | `{grant_type:"client_credentials", client_id, client_secret}` |
| POST | `/payments` | `{amount, currency, description?, card:{number}}`, optional `Idempotency-Key` header |
| GET | `/payments?status=` | Lists the caller's payments only (tenant isolation) |
| GET | `/payments/:id` | 404 for other tenants' payments |
| POST | `/payments/:id/capture` | `authorized -> captured`, else 409 |
| POST | `/payments/:id/refund` | `{amount?}` full or partial, 422 if more than remaining |
| POST | `/test/reset`, `/test/seed` | Test hooks, scoped to the caller's client |
| GET | `/test/webhooks?paymentId=` | Recorded webhook events |

Cards: `4242424242424242` approves, `4000000000000002` declines (status `failed`).
