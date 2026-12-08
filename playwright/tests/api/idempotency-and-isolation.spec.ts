import { randomUUID } from "node:crypto";
import { test, expect } from "../../framework/fixtures.ts";
import { fetchToken, PaymentsApi } from "../../framework/payments-api.ts";
import { aPayment } from "../../framework/test-data.ts";

test.describe("Idempotency-Key", () => {
  test("a retried request returns the original payment, not a duplicate charge", async ({ api }) => {
    const key = randomUUID();
    const first = await api.createRaw(aPayment(), key);
    const retry = await api.createRaw(aPayment(), key);
    expect(first.status()).toBe(201);
    expect(retry.status()).toBe(200);
    expect(retry.headers()["idempotent-replayed"]).toBe("true");
    expect((await retry.json()).id).toBe((await first.json()).id);
    expect(await api.list()).toHaveLength(1);
  });

  test("concurrent requests with the same key create exactly one payment", async ({ api }) => {
    const key = randomUUID();
    const responses = await Promise.all(Array.from({ length: 5 }, () => api.createRaw(aPayment(), key)));
    const ids = new Set(await Promise.all(responses.map(async (r) => (await r.json()).id)));
    expect(ids.size).toBe(1);
  });

  test("reusing a key with a different body is rejected with 422", async ({ api }) => {
    const key = randomUUID();
    await api.createRaw(aPayment({ amount: 100 }), key);
    const res = await api.createRaw(aPayment({ amount: 200 }), key);
    expect(res.status()).toBe(422);
    expect((await res.json()).error.code).toBe("idempotency_mismatch");
  });
});

test.describe("Tenant isolation (security)", () => {
  test("another client cannot read or mutate my payment", async ({ api, request }) => {
    const mine = await api.seed("authorized");
    const intruder = new PaymentsApi(request, await fetchToken(request, `intruder-${randomUUID()}`));
    expect((await intruder.getRaw(mine.id)).status()).toBe(404);
    expect((await intruder.captureRaw(mine.id)).status()).toBe(404);
    expect(await intruder.list()).toEqual([]);
    expect((await api.get(mine.id)).status).toBe("authorized");
  });
});
