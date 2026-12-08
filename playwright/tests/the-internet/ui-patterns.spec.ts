import { test, expect } from "@playwright/test";

// Hard-UI patterns against https://the-internet.herokuapp.com (public practice site).
// Each test names the pattern and the anti-pattern it replaces: these are interview talking points.

test.describe("the-internet UI patterns", () => {
  test("dynamic loading: web-first assertion instead of waitForTimeout", async ({ page }) => {
    await page.goto("/dynamic_loading/2");
    await page.getByRole("button", { name: "Start" }).click();
    // Auto-retrying assertion waits for the element; a fixed sleep would be slow AND flaky.
    await expect(page.locator("#finish")).toHaveText("Hello World!", { timeout: 15_000 });
  });

  test("iframes: frameLocator instead of switching driver context", async ({ page }) => {
    await page.goto("/iframe");
    const editor = page.frameLocator("#mce_0_ifr").locator("body");
    await expect(editor).toBeAttached();
    await expect(editor).toContainText("Your content goes here.");
  });

  test("shadow DOM: Playwright CSS pierces open shadow roots", async ({ page }) => {
    await page.goto("/shadowdom");
    await expect(page.locator("my-paragraph").first().locator("[slot=my-text]")).toHaveText("Let's have some different text!");
  });

  test("new window: wait for the popup event, then act on it", async ({ page }) => {
    await page.goto("/windows");
    const [popup] = await Promise.all([page.waitForEvent("popup"), page.getByRole("link", { name: "Click Here" }).click()]);
    await expect(popup.getByRole("heading")).toHaveText("New Window");
  });

  test("JS confirm: register a dialog handler before triggering it", async ({ page }) => {
    await page.goto("/javascript_alerts");
    page.once("dialog", (dialog) => dialog.dismiss());
    await page.getByRole("button", { name: "Click for JS Confirm" }).click();
    await expect(page.locator("#result")).toHaveText("You clicked: Cancel");
  });

  test("JS prompt: accept with input", async ({ page }) => {
    await page.goto("/javascript_alerts");
    page.once("dialog", (dialog) => dialog.accept("playwright"));
    await page.getByRole("button", { name: "Click for JS Prompt" }).click();
    await expect(page.locator("#result")).toHaveText("You entered: playwright");
  });

  test("file upload: setInputFiles with an in-memory buffer", async ({ page }) => {
    await page.goto("/upload");
    await page.locator("#file-upload").setInputFiles({ name: "evidence.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
    await page.getByRole("button", { name: "Upload" }).click();
    await expect(page.locator("#uploaded-files")).toHaveText("evidence.txt");
  });

  test("basic auth: httpCredentials on the context, not credentials in the URL", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, httpCredentials: { username: "admin", password: "admin" } });
    const page = await context.newPage();
    await page.goto("/basic_auth");
    await expect(page.getByText("Congratulations!")).toBeVisible();
    await context.close();
  });

  test("checkboxes: assert state, not clicks", async ({ page }) => {
    await page.goto("/checkboxes");
    const boxes = page.getByRole("checkbox");
    await boxes.first().check();
    await expect(boxes.first()).toBeChecked();
    await boxes.last().uncheck();
    await expect(boxes.last()).not.toBeChecked();
  });

  test("dropdown: selectOption by label", async ({ page }) => {
    await page.goto("/dropdown");
    await page.locator("#dropdown").selectOption({ label: "Option 2" });
    await expect(page.locator("#dropdown")).toHaveValue("2");
  });

  test("form auth: login and logout flow", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Username").fill("tomsmith");
    await page.getByLabel("Password").fill("SuperSecretPassword!");
    await page.getByRole("button", { name: "Login" }).click();
    await expect(page.locator("#flash")).toContainText("You logged into a secure area!");
    await page.getByRole("link", { name: "Logout" }).click();
    await expect(page.locator("#flash")).toContainText("You logged out");
  });

  test("broken images: check naturalWidth via evaluate", async ({ page }) => {
    await page.goto("/broken_images");
    const widths = await page.locator(".example img").evaluateAll((imgs) => imgs.map((i) => (i as HTMLImageElement).naturalWidth));
    // The page intentionally ships 2 broken images: the test documents that, it doesn't hide it.
    expect(widths.filter((w) => w === 0)).toHaveLength(2);
  });
});
