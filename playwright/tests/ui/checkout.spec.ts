import { test, expect } from "../../framework/fixtures.ts";
import { CARDS } from "../../framework/test-data.ts";

test.describe("Checkout UI", () => {
  test("paying with an approved card authorizes a payment @smoke", async ({ api, checkoutPage }) => {
    await checkoutPage.goto();
    await checkoutPage.pay({ amount: 1999, description: "UI happy path" });

    await expect(checkoutPage.result).toContainText("authorized for $19.99");
    const id = await checkoutPage.createdPaymentId();

    // Verify through the API, not only the UI: the UI could render success for a failed call.
    expect(await api.get(id)).toMatchObject({ amount: 1999, status: "authorized", description: "UI happy path" });
  });

  test("a declined card shows an error and no success message", async ({ api, checkoutPage }) => {
    await checkoutPage.goto();
    await checkoutPage.pay({ amount: 500, card: CARDS.declined });
    await expect(checkoutPage.error).toHaveText("Payment declined: card_declined");
    await expect(checkoutPage.result).toBeEmpty();
    expect((await api.list())[0].status).toBe("failed");
  });

  test("server-side validation errors are surfaced to the user", async ({ checkoutPage }) => {
    await checkoutPage.goto();
    await checkoutPage.pay({ amount: 500, card: "1234" });
    await expect(checkoutPage.error).toContainText("card.number must be 16 digits");
  });

  test("a slow API keeps the Pay button disabled until it answers", async ({ page, checkoutPage }) => {
    // Network interception: delay the call to observe the in-flight state deterministically.
    await page.route("**/payments", async (route) => {
      await new Promise((r) => setTimeout(r, 750));
      await route.continue();
    });
    await checkoutPage.goto();
    await checkoutPage.pay({ amount: 100 });
    await expect(checkoutPage.payButton).toBeDisabled();
    await expect(checkoutPage.payButton).toBeEnabled();
    await expect(checkoutPage.result).toContainText("authorized");
  });

  test("a 500 from the API is handled gracefully (mocked)", async ({ page, checkoutPage }) => {
    await page.route("**/payments", (route) =>
      route.fulfill({ status: 500, json: { error: { code: "internal_error", message: "Something went wrong" } } }),
    );
    await checkoutPage.goto();
    await checkoutPage.pay({ amount: 100 });
    await expect(checkoutPage.error).toHaveText("Something went wrong");
  });
});

test.describe("Sign in", () => {
  // Opt out of the token-injecting page fixture by using a fresh context.
  test("wrong secret shows an error; right secret reveals checkout", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL });
    const page = await context.newPage();
    await page.goto("/");
    await page.getByLabel("Client secret").fill("wrong");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert").first()).toHaveText("Invalid client credentials");

    await page.getByLabel("Client secret").fill("demo-secret");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("button", { name: "Pay" })).toBeVisible();
    await context.close();
  });
});
