// Demo Payments API - a small, dependency-free system under test.
// Run: node apps/demo-payments/src/server.ts   (Node >= 22.18 strips TS types natively)

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import {
  DomainError,
  bugs,
  capturePayment,
  createPayment,
  getPayment,
  listPayments,
  listWebhooks,
  refundPayment,
  resetClient,
  seedPayment,
  type PaymentStatus,
} from "./store.ts";

const PORT = Number(process.env.PORT ?? 3000);
const CLIENT_SECRET = process.env.CLIENT_SECRET ?? "demo-secret";
const TOKEN_TTL_SECONDS = Number(process.env.TOKEN_TTL_SECONDS ?? 900);
const TEST_HOOKS = process.env.TEST_HOOKS === "1";
const LATENCY_MS = Number(process.env.LATENCY_MS ?? 0);
const PUBLIC_DIR = join(import.meta.dirname, "..", "public");

const tokens = new Map<string, { clientId: string; expiresAt: number }>();

function send(res: ServerResponse, status: number, body?: unknown, headers: Record<string, string> = {}): void {
  res.writeHead(status, { "content-type": "application/json", ...headers });
  res.end(body === undefined ? undefined : JSON.stringify(body));
}

function sendError(res: ServerResponse, status: number, code: string, message: string): void {
  send(res, status, { error: { code, message } });
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new DomainError(400, "invalid_json", "request body is not valid JSON");
  }
}

function authenticate(req: IncomingMessage): string {
  const header = req.headers.authorization ?? "";
  const match = /^Bearer (.+)$/.exec(header);
  const entry = match ? tokens.get(match[1]) : undefined;
  if (!entry) throw new DomainError(401, "unauthorized", "missing or invalid bearer token");
  if (entry.expiresAt < Date.now()) {
    tokens.delete(match![1]);
    throw new DomainError(401, "token_expired", "bearer token expired");
  }
  return entry.clientId;
}

const MIME: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

async function serveStatic(res: ServerResponse, path: string): Promise<boolean> {
  const file = path === "/" ? "/index.html" : path;
  if (file.includes("..")) return false;
  try {
    const content = await readFile(join(PUBLIC_DIR, file));
    res.writeHead(200, { "content-type": MIME[extname(file)] ?? "application/octet-stream" });
    res.end(content);
    return true;
  } catch {
    return false;
  }
}

async function route(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
  const method = req.method ?? "GET";
  const path = url.pathname;

  if (method === "GET" && path === "/health") return send(res, 200, { status: "ok", bugs: [...bugs] });

  if (method === "POST" && path === "/oauth/token") {
    const body = (await readJson(req)) as Record<string, unknown>;
    if (body.grant_type !== "client_credentials") {
      return sendError(res, 400, "unsupported_grant_type", "grant_type must be client_credentials");
    }
    if (typeof body.client_id !== "string" || !body.client_id || body.client_secret !== CLIENT_SECRET) {
      return sendError(res, 401, "invalid_client", "invalid client credentials");
    }
    const token = randomBytes(24).toString("hex");
    tokens.set(token, { clientId: body.client_id, expiresAt: Date.now() + TOKEN_TTL_SECONDS * 1000 });
    return send(res, 200, { access_token: token, token_type: "Bearer", expires_in: TOKEN_TTL_SECONDS });
  }

  if (path === "/payments" || path.startsWith("/payments/")) {
    const clientId = authenticate(req);
    if (LATENCY_MS) await new Promise((r) => setTimeout(r, LATENCY_MS));
    const [, , id, action] = path.split("/"); // "", "payments", id?, action?

    if (method === "POST" && !id) {
      const key = req.headers["idempotency-key"];
      const { payment, replayed } = createPayment(clientId, (await readJson(req)) as never, typeof key === "string" ? key : undefined);
      return send(res, replayed ? 200 : 201, payment, replayed ? { "idempotent-replayed": "true" } : {});
    }
    if (method === "GET" && !id) return send(res, 200, { data: listPayments(clientId, url.searchParams.get("status") ?? undefined) });
    if (method === "GET" && id && !action) return send(res, 200, getPayment(clientId, id));
    if (method === "POST" && id && action === "capture") return send(res, 200, capturePayment(clientId, id));
    if (method === "POST" && id && action === "refund") {
      const body = (await readJson(req)) as { amount?: unknown };
      return send(res, 200, refundPayment(clientId, id, body.amount));
    }
    return sendError(res, 404, "not_found", "route not found");
  }

  // Test-only hooks: exist only when TEST_HOOKS=1, never in "production".
  if (TEST_HOOKS && path.startsWith("/test/")) {
    const clientId = authenticate(req);
    if (method === "POST" && path === "/test/reset") return send(res, 200, { removed: resetClient(clientId) });
    if (method === "POST" && path === "/test/seed") {
      const body = (await readJson(req)) as { state?: PaymentStatus; amount?: number };
      return send(res, 201, seedPayment(clientId, body.state ?? "authorized", body.amount));
    }
    if (method === "GET" && path === "/test/webhooks") {
      return send(res, 200, { data: listWebhooks(clientId, url.searchParams.get("paymentId") ?? undefined) });
    }
  }

  if (method === "GET" && (await serveStatic(res, path))) return;
  sendError(res, 404, "not_found", "route not found");
}

const server = createServer((req, res) => {
  route(req, res).catch((err: unknown) => {
    if (err instanceof DomainError) return sendError(res, err.status, err.code, err.message);
    console.error(err);
    sendError(res, 500, "internal_error", "unexpected error");
  });
});

server.listen(PORT, () => {
  console.log(`demo-payments listening on http://localhost:${PORT} (test hooks: ${TEST_HOOKS ? "on" : "off"}, bugs: ${[...bugs].join(",") || "none"})`);
});
