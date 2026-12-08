import { test, expect } from "../../framework/fixtures.ts";

test.describe("Payments list UI", () => {
  test("shows an empty state for a new tenant", async ({ api, paymentsPage }) => {
    void api; // fixture resets the tenant
    await paymentsPage.goto();
    await expect(paymentsPage.emptyState).toBeVisible();
  });

  test("capture then refund from the list (state seeded via API)", async ({ api, paymentsPage }) => {
    const p = await api.seed("authorized", 1500);
    await paymentsPage.goto();

    await expect(paymentsPage.status(p.id)).toHaveText("authorized");
    await paymentsPage.capture(p.id);
    await expect(paymentsPage.status(p.id)).toHaveText("captured");
    await paymentsPage.refund(p.id);
    await expect(paymentsPage.status(p.id)).toHaveText("refunded");
    await expect(paymentsPage.row(p.id).getByRole("button")).toHaveCount(0);
  });

  test("status filter narrows the table", async ({ api, paymentsPage }) => {
    const captured = await api.seed("captured");
    const failed = await api.seed("failed");
    await paymentsPage.goto();
    await paymentsPage.statusFilter.selectOption("failed");
    await expect(paymentsPage.row(failed.id)).toBeVisible();
    await expect(paymentsPage.row(captured.id)).toHaveCount(0);
  });
});
