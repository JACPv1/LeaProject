import { test, expect } from "../../framework/fixtures.ts";
import { aPayment } from "../../framework/test-data.ts";

// Boundary values and equivalence classes for POST /payments.
const invalid: Array<[string, unknown]> = [
  ["amount 0", aPayment({ amount: 0 })],
  ["negative amount", aPayment({ amount: -1 })],
  ["amount above max (1_000_001)", aPayment({ amount: 1_000_001 })],
  ["fractional amount", aPayment({ amount: 10.5 })],
  ["amount as string", { ...aPayment(), amount: "100" }],
  ["unsupported currency", { ...aPayment(), currency: "JPY" }],
  ["lowercase currency", { ...aPayment(), currency: "usd" }],
  ["description over 140 chars", aPayment({ description: "x".repeat(141) })],
  ["card with 15 digits", aPayment({ card: { number: "424242424242424" } })],
  ["missing card", { amount: 100, currency: "USD" }],
  ["empty body", {}],
];

test.describe("POST /payments validation", () => {
  for (const [name, body] of invalid) {
    test(`rejects ${name} with 400`, async ({ api }) => {
      const res = await api.createRaw(body);
      expect(res.status()).toBe(400);
      expect((await res.json()).error.code).toBe("validation_error");
    });
  }

  for (const amount of [1, 1_000_000]) {
    test(`accepts boundary amount ${amount}`, async ({ api }) => {
      expect((await api.create(aPayment({ amount }))).amount).toBe(amount);
    });
  }
});
