import { test, expect } from "../../framework/fixtures.ts";
import { aPayment, CARDS } from "../../framework/test-data.ts";

test.describe("Payment lifecycle", () => {
  test("authorize -> capture -> refund updates status and amounts @smoke", async ({ api }) => {
    const created = await api.create(aPayment({ amount: 4200 }));
    expect(created).toMatchObject({ status: "authorized", amount: 4200, refundedAmount: 0, cardLast4: "4242" });

    const captured = await api.capture(created.id);
    expect(captured.status).toBe("captured");

    const refunded = await api.refund(created.id);
    expect(refunded).toMatchObject({ status: "refunded", refundedAmount: 4200 });

    // Read-after-write: the GET must agree with what the mutations returned.
    expect(await api.get(created.id)).toMatchObject({ status: "refunded", refundedAmount: 4200 });
  });

  test("partial refunds accumulate until fully refunded", async ({ api }) => {
    const p = await api.seed("captured", 1000);
    expect(await api.refund(p.id, 300)).toMatchObject({ status: "partially_refunded", refundedAmount: 300 });
    expect(await api.refund(p.id, 700)).toMatchObject({ status: "refunded", refundedAmount: 1000 });
  });

  test("a declined card creates a failed payment, not an error", async ({ api }) => {
    const p = await api.create(aPayment({ card: { number: CARDS.declined } }));
    expect(p).toMatchObject({ status: "failed", failureReason: "card_declined" });
  });

  test("list filters by status and only returns this tenant's payments", async ({ api }) => {
    const authorized = await api.seed("authorized");
    const captured = await api.seed("captured");
    const ids = (await api.list("captured")).map((p) => p.id);
    expect(ids).toEqual([captured.id]);
    expect(ids).not.toContain(authorized.id);
  });
});

test.describe("Invalid state transitions return 409 @bug-catcher", () => {
  // Data-driven: every illegal edge of the state machine, one readable test each.
  const cases = [
    { from: "failed", action: "capture" },
    { from: "captured", action: "capture" },
    { from: "refunded", action: "capture" },
    { from: "authorized", action: "refund" },
    { from: "failed", action: "refund" },
    { from: "refunded", action: "refund" },
  ] as const;

  for (const { from, action } of cases) {
    test(`${action} from ${from}`, async ({ api }) => {
      const p = await api.seed(from);
      const res = action === "capture" ? await api.captureRaw(p.id) : await api.refundRaw(p.id);
      expect(res.status()).toBe(409);
      expect((await res.json()).error.code).toBe("invalid_transition");
      expect((await api.get(p.id)).status, "state must not change on a rejected transition").toBe(from);
    });
  }

  test("refund larger than the remaining amount is rejected", async ({ api }) => {
    const p = await api.seed("captured", 1000);
    const res = await api.refundRaw(p.id, 1001);
    expect(res.status()).toBe(422);
    expect((await api.get(p.id)).refundedAmount).toBe(0);
  });
});
