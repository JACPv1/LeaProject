// In-memory payments domain: the state machine is the heart of the system under test.
//
//   authorized ──capture──▶ captured ──refund(partial)──▶ partially_refunded ──refund──▶ refunded
//        │                      └──────────refund(full)─────────────────────────────────▶ refunded
//        └──(card declined at creation)──▶ failed
//
// Every state change emits a webhook event so tests can assert on side effects.

import { randomUUID } from "node:crypto";

export type PaymentStatus =
  | "authorized"
  | "captured"
  | "partially_refunded"
  | "refunded"
  | "failed";

export type Currency = "USD" | "EUR" | "GBP";

export interface Payment {
  id: string;
  clientId: string;
  amount: number; // minor units (cents) - never floats for money
  currency: Currency;
  description: string;
  status: PaymentStatus;
  refundedAmount: number;
  cardLast4: string;
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WebhookEvent {
  id: string;
  clientId: string;
  type: string; // e.g. payment.captured
  paymentId: string;
  data: Payment;
  createdAt: string;
}

export class DomainError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Seeded bugs, toggled with BUG_MODE=refund-overflow,double-capture. Off by default. */
export const bugs = new Set(
  (process.env.BUG_MODE ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
);

const DECLINED_CARDS = new Set(["4000000000000002"]);
const SUPPORTED_CURRENCIES: Currency[] = ["USD", "EUR", "GBP"];
export const MAX_AMOUNT = 1_000_000;

const payments = new Map<string, Payment>();
const webhooks: WebhookEvent[] = [];
const idempotency = new Map<string, { bodyHash: string; paymentId: string }>();

function now(): string {
  return new Date().toISOString();
}

function emit(type: string, p: Payment): void {
  webhooks.push({
    id: `evt_${randomUUID()}`,
    clientId: p.clientId,
    type,
    paymentId: p.id,
    data: { ...p },
    createdAt: now(),
  });
}

export interface CreatePaymentInput {
  amount: unknown;
  currency: unknown;
  description?: unknown;
  card?: { number?: unknown };
}

export function validateCreate(input: CreatePaymentInput): string[] {
  const errors: string[] = [];
  const { amount, currency, description, card } = input ?? {};
  if (typeof amount !== "number" || !Number.isInteger(amount)) {
    errors.push("amount must be an integer in minor units");
  } else if (amount <= 0) {
    errors.push("amount must be greater than 0");
  } else if (amount > MAX_AMOUNT) {
    errors.push(`amount must be <= ${MAX_AMOUNT}`);
  }
  if (typeof currency !== "string" || !SUPPORTED_CURRENCIES.includes(currency as Currency)) {
    errors.push(`currency must be one of ${SUPPORTED_CURRENCIES.join(", ")}`);
  }
  if (description !== undefined && description !== null && (typeof description !== "string" || description.length > 140)) {
    errors.push("description must be a string of at most 140 chars");
  }
  const number = card?.number;
  if (typeof number !== "string" || !/^\d{16}$/.test(number)) {
    errors.push("card.number must be 16 digits");
  }
  return errors;
}

export function createPayment(
  clientId: string,
  input: CreatePaymentInput,
  idempotencyKey?: string,
): { payment: Payment; replayed: boolean } {
  const errors = validateCreate(input);
  if (errors.length) throw new DomainError(400, "validation_error", errors.join("; "));

  if (idempotencyKey) {
    const scopedKey = `${clientId}:${idempotencyKey}`;
    const bodyHash = JSON.stringify(input);
    const prior = idempotency.get(scopedKey);
    if (prior) {
      if (prior.bodyHash !== bodyHash) {
        throw new DomainError(422, "idempotency_mismatch", "Idempotency-Key reused with a different body");
      }
      return { payment: payments.get(prior.paymentId)!, replayed: true };
    }
    const result = createPayment(clientId, input);
    idempotency.set(scopedKey, { bodyHash, paymentId: result.payment.id });
    return result;
  }

  const cardNumber = (input.card!.number as string);
  const declined = DECLINED_CARDS.has(cardNumber);
  const ts = now();
  const payment: Payment = {
    id: `pay_${randomUUID()}`,
    clientId,
    amount: input.amount as number,
    currency: input.currency as Currency,
    description: (input.description as string) ?? "",
    status: declined ? "failed" : "authorized",
    refundedAmount: 0,
    cardLast4: cardNumber.slice(-4),
    failureReason: declined ? "card_declined" : undefined,
    createdAt: ts,
    updatedAt: ts,
  };
  payments.set(payment.id, payment);
  emit(declined ? "payment.failed" : "payment.authorized", payment);
  return { payment, replayed: false };
}

export function getPayment(clientId: string, id: string): Payment {
  const p = payments.get(id);
  // 404 (not 403) for other tenants' payments: don't leak existence.
  if (!p || p.clientId !== clientId) throw new DomainError(404, "not_found", `payment ${id} not found`);
  return p;
}

export function listPayments(clientId: string, status?: string): Payment[] {
  return [...payments.values()]
    .filter((p) => p.clientId === clientId && (!status || p.status === status))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function capturePayment(clientId: string, id: string): Payment {
  const p = getPayment(clientId, id);
  const allowed = p.status === "authorized" || (bugs.has("double-capture") && p.status === "captured");
  if (!allowed) {
    throw new DomainError(409, "invalid_transition", `cannot capture a payment in status ${p.status}`);
  }
  p.status = "captured";
  p.updatedAt = now();
  emit("payment.captured", p);
  return p;
}

export function refundPayment(clientId: string, id: string, amount?: unknown): Payment {
  const p = getPayment(clientId, id);
  if (p.status !== "captured" && p.status !== "partially_refunded") {
    throw new DomainError(409, "invalid_transition", `cannot refund a payment in status ${p.status}`);
  }
  const remaining = p.amount - p.refundedAmount;
  const refund = amount === undefined ? remaining : amount;
  if (typeof refund !== "number" || !Number.isInteger(refund) || refund <= 0) {
    throw new DomainError(400, "validation_error", "refund amount must be a positive integer");
  }
  if (refund > remaining && !bugs.has("refund-overflow")) {
    throw new DomainError(422, "refund_exceeds_captured", `refund ${refund} exceeds remaining ${remaining}`);
  }
  p.refundedAmount += refund;
  p.status = p.refundedAmount >= p.amount ? "refunded" : "partially_refunded";
  p.updatedAt = now();
  emit(`payment.${p.status}`, p);
  return p;
}

// ---- test-only hooks (only routed when TEST_HOOKS=1) ----

export function listWebhooks(clientId: string, paymentId?: string): WebhookEvent[] {
  return webhooks.filter((w) => w.clientId === clientId && (!paymentId || w.paymentId === paymentId));
}

export function resetClient(clientId: string): number {
  let removed = 0;
  for (const [id, p] of payments) {
    if (p.clientId === clientId) {
      payments.delete(id);
      removed++;
    }
  }
  for (let i = webhooks.length - 1; i >= 0; i--) if (webhooks[i].clientId === clientId) webhooks.splice(i, 1);
  for (const key of idempotency.keys()) if (key.startsWith(`${clientId}:`)) idempotency.delete(key);
  return removed;
}

/** Create a payment directly in a target state, skipping the API path. */
export function seedPayment(
  clientId: string,
  state: PaymentStatus,
  amount = 5000,
  currency: Currency = "USD",
): Payment {
  const card = state === "failed" ? "4000000000000002" : "4242424242424242";
  const { payment } = createPayment(clientId, { amount, currency, description: `seeded ${state}`, card: { number: card } });
  if (state === "captured" || state === "partially_refunded" || state === "refunded") capturePayment(clientId, payment.id);
  if (state === "partially_refunded") refundPayment(clientId, payment.id, Math.floor(amount / 2));
  if (state === "refunded") refundPayment(clientId, payment.id);
  return payment;
}
