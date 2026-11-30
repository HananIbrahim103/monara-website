import { expect, test } from "@playwright/test";

const EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@monarch.local";
const PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "MonarchAdmin!2026";

test.skip(({ isMobile }) => isMobile, "admin is desktop-first");

test("admin: login, dashboard, image review, partner sync, orders", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByText("Before go-live")).toBeVisible();
  if (process.env.SHOTS) await page.screenshot({ path: ".data/shots/admin_dashboard.png", fullPage: true });

  await page.goto("/admin/images?status=needs_review&source=june_flowers");
  await expect(page.getByRole("heading", { name: "Image review" })).toBeVisible();
  if (process.env.SHOTS) await page.screenshot({ path: ".data/shots/admin_images.png" });
  const approve = page.getByRole("button", { name: "Approve", exact: true }).first();
  if (await approve.isEnabled().catch(() => false)) {
    const before = await page.locator("li[id^=img-]").count();
    await approve.click();
    await expect.poll(async () => page.locator("li[id^=img-]").count()).toBeLessThan(before);
  }

  for (const [path, heading] of [
    ["/admin/partner", /Partner sync/],
    ["/admin/orders", "Orders"],
    ["/admin/enquiries", "Custom enquiries"],
    ["/admin/quotes", "Corporate quotes"],
    ["/admin/products", /Products/],
    ["/admin/delivery", /Delivery zones/],
    ["/admin/content", "Content"],
    ["/admin/analytics", /Analytics/],
    ["/admin/outbox", /Email & WhatsApp/],
    ["/admin/settings", "Settings"],
    ["/admin/audit", "Audit log"],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    if (process.env.SHOTS && path === "/admin/partner") await page.screenshot({ path: ".data/shots/admin_partner.png" });
  }
});
