import { test as base, expect } from "@playwright/test";
import { PaymentsApi, fetchToken } from "./payments-api.ts";
import { CheckoutPage } from "./pages/checkout-page.ts";
import { PaymentsListPage } from "./pages/payments-list-page.ts";

interface WorkerFixtures {
  /** One tenant per worker: parallel workers can never see each other's data. */
  clientId: string;
  token: string;
}

interface TestFixtures {
  api: PaymentsApi;
  checkoutPage: CheckoutPage;
  paymentsPage: PaymentsListPage;
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  clientId: [
    async ({}, use, workerInfo) => {
      await use(`pw-worker-${workerInfo.workerIndex}-${Date.now()}`);
    },
    { scope: "worker" },
  ],

  token: [
    async ({ playwright, clientId }, use, workerInfo) => {
      const baseURL = workerInfo.project.use.baseURL;
      const request = await playwright.request.newContext({ baseURL });
      await use(await fetchToken(request, clientId));
      await request.dispose();
    },
    { scope: "worker" },
  ],

  api: async ({ request, token }, use) => {
    const api = new PaymentsApi(request, token);
    await api.reset(); // every test starts from an empty tenant
    await use(api);
  },

  // Authenticate through the API and inject the token: no UI login in every test.
  page: async ({ page, token }, use) => {
    await page.addInitScript((t) => sessionStorage.setItem("dp_token", t), token);
    await use(page);
  },

  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
  paymentsPage: async ({ page }, use) => {
    await use(new PaymentsListPage(page));
  },
});

export { expect };
