import { expect, test } from "@playwright/test";

test.describe("STUDY OS smoke", () => {
  test("dashboard renders core metrics", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Namaste");
    await expect(page.getByText("Active students")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Seat occupancy" }),
    ).toBeVisible();
    await expect(page.getByText("Collected this month")).toBeVisible();
    await expect(page.getByText("Total outstanding")).toBeVisible();
  });

  test("admits a student through Quick Add and shows them in the list", async ({
    page,
  }) => {
    const stamp = Date.now();
    const unique = `E2E ${stamp}`;
    const uniqueMobile = `9${String(stamp).slice(-9)}`;
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Quick Add student" }).click();
    await expect(page.getByText("Three details. Admission in seconds.")).toBeVisible();

    await page.getByLabel("Full name").fill(unique);
    await page.getByLabel("Mobile / WhatsApp").fill(uniqueMobile);

    const seat = page.locator('button[aria-label^="Seat "]').first();
    await seat.click();
    await page.getByRole("button", { name: /Admit student/ }).click();

    await expect(page.getByText("Admitted", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Done" }).click();

    await page.goto(`/students?q=${encodeURIComponent(unique)}`);
    await expect(page.getByText(unique)).toBeVisible();
  });

  test("blocks a duplicate active mobile number", async ({ page }) => {
    const mobile = `9${String(Date.now()).slice(-9)}`;
    await page.goto("/students/new");
    await page.getByLabel("Full name").fill("First Student");
    await page.getByLabel("Mobile / WhatsApp").fill(mobile);
    await page.locator('button[aria-label^="Seat "]').first().click();
    await page.getByRole("button", { name: /Complete admission/ }).click();
    await expect(page.getByText("Admission complete")).toBeVisible();

    await page.goto("/students/new");
    await page.getByLabel("Full name").fill("Duplicate Student");
    await page.getByLabel("Mobile / WhatsApp").fill(mobile);
    await page.locator('button[aria-label^="Seat "]').first().click();
    await page.getByRole("button", { name: /Complete admission/ }).click();
    await expect(
      page.getByText("An active student already uses this mobile number."),
    ).toBeVisible();
  });

  test("seat grid and list views both render", async ({ page }) => {
    await page.goto("/seats");
    await expect(
      page.getByRole("heading", { level: 1, name: "Seats" }),
    ).toBeVisible();
    await page.goto("/seats?view=list");
    await expect(page.getByText("Available").first()).toBeVisible();
  });

  test("fees filters and WhatsApp reminders work", async ({ page }) => {
    await page.goto("/fees?filter=overdue");
    await expect(page.getByRole("heading", { name: "Fees" })).toBeVisible();
    const reminders = page.getByRole("link", { name: /WhatsApp/ });
    if (await reminders.count()) {
      const href = await reminders.first().getAttribute("href");
      expect(href).toContain("wa.me");
      expect(decodeURIComponent(href ?? "")).toContain("fee");
    }
  });

  test("theme toggle switches to dark", async ({ page }) => {
    await page.goto("/more");
    await page.getByRole("button", { name: "Dark theme" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
  });

  test("settings shows fee card and seat inventory", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.getByText("Current fee card")).toBeVisible();
    await expect(page.getByText("Seat inventory")).toBeVisible();
  });

  test("no horizontal overflow on key screens", async ({ page }) => {
    for (const path of ["/dashboard", "/students", "/seats", "/fees", "/settings"]) {
      await page.goto(path);
      await page.waitForTimeout(500);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `overflow on ${path}`).toBeLessThanOrEqual(0);
    }
  });
});
