import type { CreatePaymentRequest } from "./types.ts";

export const CARDS = {
  approved: "4242424242424242",
  declined: "4000000000000002",
} as const;

/** Test data builder: sensible defaults, override only what the test is about. */
export function aPayment(overrides: Partial<CreatePaymentRequest> = {}): CreatePaymentRequest {
  return {
    amount: 2500,
    currency: "USD",
    description: "Playwright test payment",
    card: { number: CARDS.approved },
    ...overrides,
  };
}
