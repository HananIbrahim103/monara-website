import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.setItem("monarch.consent", JSON.stringify({ essential: true, analytics: false, marketing: false })));
});

test("custom cake enquiry → card → WhatsApp hand-off", async ({ page }) => {
  await page.goto("/custom-cake");
  const main = page.locator("main");
  await main.getByLabel("In your own words").fill("A two-tier plum and gold cake with fresh roses for a 60th birthday.");
  await main.getByRole("button", { name: "Continue" }).click();
  await main.getByRole("button", { name: /Pistachio/ }).first().click();
  await main.getByRole("button", { name: /^1\.5 kg/ }).click();
  await main.getByRole("button", { name: "Continue" }).click();
  await main.getByRole("button", { name: "Plum" }).click();
  await main.getByRole("button", { name: "Continue" }).click();
  await main.getByLabel("Area").fill("Jumeirah");
  // pick the earliest available date shown under the field
  const earliest = (await main.getByText(/Earliest available:/).textContent())!.replace(/.*: /, "").trim();
  await main.getByLabel("Date").fill(earliest);
  await main.getByRole("button", { name: "Continue" }).click();
  await main.getByLabel("Name").fill("Layla Test");
  await main.getByLabel(/Mobile/).fill("+971 50 111 2222");
  await main.getByLabel("Email").fill("cake@example.com");
  await main.getByRole("checkbox").check();
  await main.getByRole("button", { name: "Send enquiry" }).click();

  await expect(page).toHaveURL(/\/custom-cake\/[A-Za-z0-9_-]+$/, { timeout: 90_000 });
  await expect(page.getByText(/CK-\d{2}-\d{6}/).first()).toBeVisible();
  await expect(page.getByRole("img", { name: /Cake enquiry card/ })).toBeVisible();
  const wa = page.getByRole("link", { name: /Continue on WhatsApp/ });
  await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=/);
});

test("corporate quote request", async ({ page }) => {
  await page.goto("/corporate/quote");
  const main = page.locator("main");
  await main.getByLabel(/^Company/).fill("Acme International");
  await main.getByLabel(/Your name/).fill("Sam Buyer");
  await main.getByLabel(/Work email/).fill("sam@acme.example");
  await main.getByLabel(/^Phone/).fill("+44 20 7946 0000");
  await main.getByLabel(/Quantity/).fill("50");
  await main.getByLabel(/I agree/).check();
  await main.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText(/QT-\d{2}-\d+/)).toBeVisible();
});

test("quick contact is always one tap away", async ({ page, isMobile }) => {
  await page.goto("/product/golden-lux-hamper");
  if (isMobile) {
    const bar = page.getByRole("navigation", { name: "How can we help?" });
    await expect(bar.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute("href", /wa\.me\/.*Golden%20Lux%20Hamper/);
    await expect(bar.getByRole("link", { name: /Call/ })).toHaveAttribute("href", /^tel:/);
  } else {
    await expect(page.locator("a", { hasText: "WhatsApp" }).last()).toHaveAttribute("href", /wa\.me\/.*Golden%20Lux%20Hamper/);
  }
  await page.locator("[data-contact-trigger]").click();
  const panel = page.getByRole("dialog", { name: "How can we help?" });
  await expect(panel.getByRole("link", { name: /Call/ })).toHaveAttribute("href", /^tel:/);
  await expect(panel.getByRole("link", { name: /Corporate quote/ })).toBeVisible();
});
