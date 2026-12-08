import { expect, type Locator, type Page } from "@playwright/test";

export class PaymentsListPage {
  readonly page: Page;
  readonly table: Locator;
  readonly statusFilter: Locator;
  readonly emptyState: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    this.page = page;
    this.table = page.getByRole("table", { name: "Payments" });
    this.statusFilter = page.getByLabel("Filter by status");
    this.emptyState = page.getByText("No payments yet.");
    this.error = page.locator("#list-error");
  }

  async goto(): Promise<void> {
    await this.page.goto("/payments.html");
    await expect(this.table).toBeVisible();
  }

  row(paymentId: string): Locator {
    return this.table.getByRole("row").filter({ hasText: paymentId });
  }

  status(paymentId: string): Locator {
    return this.row(paymentId).getByTestId("status");
  }

  async capture(paymentId: string): Promise<void> {
    await this.row(paymentId).getByRole("button", { name: "Capture" }).click();
  }

  async refund(paymentId: string): Promise<void> {
    await this.row(paymentId).getByRole("button", { name: "Refund" }).click();
  }
}
