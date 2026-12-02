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

test("reduced motion disables entrance translation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/dashboard", { waitUntil: "networkidle", timeout: 60_000 });
  const animatedContainers = page.locator('main [data-entrance-fade]');
  const count = await animatedContainers.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const styles = await animatedContainers.nth(i).evaluate((element) => {
      const computed = getComputedStyle(element);
      return { opacity: computed.opacity, transform: computed.transform };
    });
    expect(styles.opacity).toBe("1");
    expect(["none", "matrix(1, 0, 0, 1, 0, 0)"]).toContain(styles.transform);
  }
});
