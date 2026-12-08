import { test, expect } from "../../framework/fixtures.ts";

test.describe("OAuth client-credentials @smoke", () => {
  test("issues a bearer token for valid credentials", async ({ request }) => {
    const res = await request.post("/oauth/token", {
      data: { grant_type: "client_credentials", client_id: "auth-test", client_secret: "demo-secret" },
    });
    expect(res).toBeOK();
    const body = await res.json();
    expect(body).toMatchObject({ token_type: "Bearer", expires_in: expect.any(Number) });
    expect(body.access_token).toMatch(/^[a-f0-9]{48}$/);
  });

  test("rejects a wrong secret with 401 invalid_client", async ({ request }) => {
    const res = await request.post("/oauth/token", {
      data: { grant_type: "client_credentials", client_id: "auth-test", client_secret: "nope" },
    });
    expect(res.status()).toBe(401);
    expect((await res.json()).error.code).toBe("invalid_client");
  });

  test("rejects unsupported grant types", async ({ request }) => {
    const res = await request.post("/oauth/token", { data: { grant_type: "password" } });
    expect(res.status()).toBe(400);
    expect((await res.json()).error.code).toBe("unsupported_grant_type");
  });

  for (const header of [undefined, "Bearer not-a-real-token", "Basic abc"]) {
    test(`protects /payments when Authorization is ${header ?? "missing"}`, async ({ request }) => {
      const res = await request.get("/payments", { headers: header ? { authorization: header } : {} });
      expect(res.status()).toBe(401);
    });
  }
});
