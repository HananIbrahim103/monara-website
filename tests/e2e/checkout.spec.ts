import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.setItem("monarch.consent", JSON.stringify({ essential: true, analytics: false, marketing: false })));
});

test("browse → product → basket → checkout (demo payment) → order confirmation", async ({ page }) => {
  await page.goto("/hampers");
  await expect(page.getByRole("heading", { level: 1, name: "Hampers" })).toBeVisible();
  await page.getByRole("link", { name: "Golden Lux Hamper" }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Golden Lux Hamper" })).toBeVisible();

  await page.getByLabel(/Card message/).fill("With warm wishes for the season.");
  await page.getByRole("button", { name: /Add to basket/ }).click();
  await expect(page.getByText("Added to your basket")).toBeVisible();

  await page.goto("/cart");
  await expect(page.getByText("Golden Lux Hamper").first()).toBeVisible();
  await page.goto("/checkout");
  const main = page.locator("main");

  await main.getByLabel(/Full name/).fill("Test Buyer");
  await main.getByLabel(/^Email/).fill("buyer@example.com");
  await main.getByLabel(/Mobile/).fill("+971 50 123 4567");
  await page.getByRole("button", { name: "Continue" }).click();

  await main.getByLabel(/Recipient name/).fill("Ms Recipient");
  await main.getByLabel(/Recipient mobile/).fill("+971 50 765 4321");
  await main.getByLabel(/Area/).fill("Business Bay");
  await main.getByLabel(/Building/).fill("Tower One, Office 1201");
  // wait for delivery slots to load
  await expect(main.getByLabel(/Time window/)).toBeEnabled();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  await main.getByLabel(/Demo payment/).check();
  await page.getByRole("button", { name: /Place order/ }).click();
  await expect(page).toHaveURL(/\/order\//);
  await expect(page.getByText(/is confirmed/)).toBeVisible();
  await expect(page.getByText("Ms Recipient")).toBeVisible();
});

test("product page exposes Product JSON-LD", async ({ page }) => {
  await page.goto("/product/golden-lux-hamper");
  const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(ld.some((s) => s.includes('"@type":"Product"'))).toBeTruthy();
});
