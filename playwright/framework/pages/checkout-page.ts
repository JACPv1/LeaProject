import { expect, type Locator, type Page } from "@playwright/test";
import { CARDS } from "../test-data.ts";

/** Page object: exposes intent (pay), not mechanics (fill #amount). Locators are role/label based. */
export class CheckoutPage {
  readonly page: Page;
  readonly amount: Locator;
  readonly currency: Locator;
  readonly description: Locator;
  readonly cardNumber: Locator;
  readonly payButton: Locator;
  readonly result: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    this.page = page;
    this.amount = page.getByLabel("Amount");
    this.currency = page.getByLabel("Currency");
    this.description = page.getByLabel("Description");
    this.cardNumber = page.getByLabel("Card number");
    this.payButton = page.getByRole("button", { name: "Pay" });
    this.result = page.getByRole("status");
    this.error = page.locator("#checkout-error");
  }

  async goto(): Promise<void> {
    await this.page.goto("/");
    await expect(this.payButton).toBeVisible();
  }

  async pay(opts: { amount: number; currency?: string; description?: string; card?: string }): Promise<void> {
    await this.amount.fill(String(opts.amount));
    await this.currency.selectOption(opts.currency ?? "USD");
    if (opts.description) await this.description.fill(opts.description);
    await this.cardNumber.fill(opts.card ?? CARDS.approved);
    await this.payButton.click();
  }

  async createdPaymentId(): Promise<string> {
    const id = this.result.getByTestId("payment-id");
    await expect(id).toHaveText(/^pay_/);
    return (await id.textContent())!;
  }
}
