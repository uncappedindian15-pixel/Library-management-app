import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PATHS = [
  "/dashboard",
  "/students",
  "/students/new",
  "/seats",
  "/seats?view=list",
  "/fees",
  "/fees?filter=overdue",
  "/settings",
  "/more",
  "/notifications",
  "/login",
];

async function audit(page: import("@playwright/test").Page, dark = false) {
  if (dark) {
    await page.evaluate(() => {
      document.documentElement.classList.add("dark");
      localStorage.setItem("studyos-theme", "dark");
    });
    await page.waitForTimeout(400);
  }
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  return results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
}

for (const path of PATHS) {
  test(`axe: ${path} has no serious violations`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path, { waitUntil: "networkidle", timeout: 60_000 });
    expect(await audit(page)).toEqual([]);
  });
}

test("axe: dashboard is clean in dark mode", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/dashboard", { waitUntil: "networkidle", timeout: 60_000 });
  expect(await audit(page, true)).toEqual([]);
});

test("axe: students is clean at desktop width", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/students", { waitUntil: "networkidle", timeout: 60_000 });
  expect(await audit(page)).toEqual([]);
});
