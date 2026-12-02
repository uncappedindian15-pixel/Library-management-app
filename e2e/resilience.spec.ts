import { expect, test } from "@playwright/test";

test("skip link jumps to the main content", async ({ page }) => {
  await page.goto("/dashboard", { waitUntil: "networkidle", timeout: 60_000 });
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main-content$/);
  await expect(page.locator("#main-content")).toBeFocused();
});

test("unknown routes render the branded 404", async ({ page }) => {
  const response = await page.goto("/this-route-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page wandered off" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to dashboard" })).toBeVisible();
});

test("security headers are present", async ({ request }) => {
  const response = await request.get("/dashboard");
  const headers = response.headers();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toContain("camera=()");
});

test("cron sweep rejects requests without the bearer secret", async ({ request }) => {
  const response = await request.get("/api/cron/sweep-dues");
  expect(response.status()).toBe(401);
});
