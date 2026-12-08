import { test, expect } from "../../framework/fixtures.ts";
import { aPayment } from "../../framework/test-data.ts";

test.describe("Webhook events", () => {
  test("each state change emits one event, in order, with a payload snapshot", async ({ api }) => {
    const p = await api.create(aPayment({ amount: 1000 }));
    await api.capture(p.id);
    await api.refund(p.id, 400);
    await api.refund(p.id);

    // Webhooks are async in real systems: poll instead of sleeping.
    await expect.poll(async () => (await api.webhooks(p.id)).map((e) => e.type)).toEqual([
      "payment.authorized",
      "payment.captured",
      "payment.partially_refunded",
      "payment.refunded",
    ]);

    const events = await api.webhooks(p.id);
    expect(events[2].data).toMatchObject({ status: "partially_refunded", refundedAmount: 400 });
    expect(new Set(events.map((e) => e.id)).size, "event ids must be unique").toBe(events.length);
  });

  test("a rejected transition emits no event", async ({ api }) => {
    const p = await api.seed("authorized");
    await api.refundRaw(p.id);
    expect((await api.webhooks(p.id)).map((e) => e.type)).toEqual(["payment.authorized"]);
  });
});
