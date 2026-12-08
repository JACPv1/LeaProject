export type PaymentStatus = "authorized" | "captured" | "partially_refunded" | "refunded" | "failed";
export type Currency = "USD" | "EUR" | "GBP";

export interface Payment {
  id: string;
  clientId: string;
  amount: number;
  currency: Currency;
  description: string;
  status: PaymentStatus;
  refundedAmount: number;
  cardLast4: string;
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiError {
  error: { code: string; message: string };
}

export interface WebhookEvent {
  id: string;
  type: string;
  paymentId: string;
  data: Payment;
}

export interface CreatePaymentRequest {
  amount: number;
  currency: Currency;
  description?: string;
  card: { number: string };
}
