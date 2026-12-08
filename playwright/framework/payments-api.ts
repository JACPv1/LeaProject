import { expect, type APIRequestContext, type APIResponse } from "@playwright/test";
import type { CreatePaymentRequest, Payment, WebhookEvent } from "./types.ts";

export const CLIENT_SECRET = process.env.CLIENT_SECRET ?? "demo-secret";

export async function fetchToken(request: APIRequestContext, clientId: string, secret = CLIENT_SECRET): Promise<string> {
  const res = await request.post("/oauth/token", {
    data: { grant_type: "client_credentials", client_id: clientId, client_secret: secret },
  });
  expect(res, "token request should succeed").toBeOK();
  return (await res.json()).access_token as string;
}

/**
 * Thin API client. Two layers on purpose:
 *  - raw methods return APIResponse, for negative tests that assert on status codes;
 *  - typed helpers assert success and return the parsed body, for setup and happy paths.
 */
export class PaymentsApi {
  private readonly request: APIRequestContext;
  private readonly token: string;

  constructor(request: APIRequestContext, token: string) {
    this.request = request;
    this.token = token;
  }

  private get headers(): Record<string, string> {
    return { authorization: `Bearer ${this.token}` };
  }

  createRaw(body: unknown, idempotencyKey?: string): Promise<APIResponse> {
    const headers = idempotencyKey ? { ...this.headers, "idempotency-key": idempotencyKey } : this.headers;
    return this.request.post("/payments", { data: body, headers });
  }
  getRaw(id: string): Promise<APIResponse> {
    return this.request.get(`/payments/${id}`, { headers: this.headers });
  }
  captureRaw(id: string): Promise<APIResponse> {
    return this.request.post(`/payments/${id}/capture`, { headers: this.headers });
  }
  refundRaw(id: string, amount?: number): Promise<APIResponse> {
    return this.request.post(`/payments/${id}/refund`, { data: amount === undefined ? {} : { amount }, headers: this.headers });
  }

  async create(body: CreatePaymentRequest): Promise<Payment> {
    return this.ok(await this.createRaw(body), 201);
  }
  async get(id: string): Promise<Payment> {
    return this.ok(await this.getRaw(id), 200);
  }
  async list(status?: string): Promise<Payment[]> {
    const res = await this.request.get("/payments", { headers: this.headers, params: status ? { status } : {} });
    return (await this.ok<{ data: Payment[] }>(res, 200)).data;
  }
  async capture(id: string): Promise<Payment> {
    return this.ok(await this.captureRaw(id), 200);
  }
  async refund(id: string, amount?: number): Promise<Payment> {
    return this.ok(await this.refundRaw(id, amount), 200);
  }

  // ---- test hooks ----
  async seed(state: Payment["status"], amount?: number): Promise<Payment> {
    return this.ok(await this.request.post("/test/seed", { data: { state, amount }, headers: this.headers }), 201);
  }
  async reset(): Promise<void> {
    await this.ok(await this.request.post("/test/reset", { headers: this.headers }), 200);
  }
  async webhooks(paymentId: string): Promise<WebhookEvent[]> {
    const res = await this.request.get("/test/webhooks", { headers: this.headers, params: { paymentId } });
    return (await this.ok<{ data: WebhookEvent[] }>(res, 200)).data;
  }

  private async ok<T>(res: APIResponse, status: number): Promise<T> {
    // Include the body in the failure message: "expected 201, got 409 {...}" beats "expected true".
    expect(res.status(), `${res.url()} -> ${await res.text()}`).toBe(status);
    return (await res.json()) as T;
  }
}
