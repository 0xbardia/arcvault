/**
 * Dashboard Composition Upgrade — Playwright visual/layout regression.
 * Runs against the production build (BASE_URL).
 */

import { test, expect, type Page } from "@playwright/test";

const baseURL = process.env.BASE_URL ?? "http://127.0.0.1:3100";

async function attachMonitors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failed: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  page.on("requestfailed", (req) => failed.push(req.url()));
  return { consoleErrors, pageErrors, failed };
}

test.describe("Dashboard composition", () => {
  test("disconnected dashboard is compact, has one h1, product language", async ({
    page,
  }) => {
    const mon = await attachMonitors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${baseURL}/dashboard`, { waitUntil: "networkidle" });

    const h1 = page.locator("h1");
    await expect(h1).toHaveCount(1);
    await expect(h1).toBeVisible();

    const h1Box = await h1.boundingBox();
    expect(h1Box).toBeTruthy();
    expect(h1Box!.height).toBeLessThan(90);

    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/RPC scan/i);
    expect(body).not.toMatch(/12-dec/i);
    expect(body).not.toMatch(/(^|\s)stale(\s|$)/i);

    const main = page.locator("main#main-content");
    const mainBox = await main.boundingBox();
    expect(mainBox).toBeTruthy();
    // Intentional width use: content should occupy a large share of 1440
    expect(mainBox!.width).toBeGreaterThan(1440 * 0.72);

    // Disconnected state should largely fit above the fold
    const state = page.locator(
      "[data-testid='dash-disconnected'], .dash-state",
    );
    await expect(state.first()).toBeVisible();
    const stateBox = await state.first().boundingBox();
    if (stateBox) {
      expect(stateBox.y + stateBox.height).toBeLessThan(900 + 120);
    }

    // Footer on dashboard should not show marketing slogan
    const footer = page.locator("[data-testid='footer-dashboard']");
    await expect(footer).toBeVisible();
    await expect(footer).not.toContainText(
      "A saving habit should not cost you ownership",
    );
    await expect(footer).toContainText("Testnet MVP");

    // No horizontal overflow
    const overflow = await page.evaluate(() => {
      return (
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1
      );
    });
    expect(overflow).toBe(false);

    // No error boundary
    await expect(
      page.getByText("The dashboard encountered an error"),
    ).toHaveCount(0);

    const bigintish = mon.pageErrors.filter((e) => /BigInt/i.test(e));
    expect(bigintish).toHaveLength(0);
  });

  test("desktop width, heading footprint, no developer copy at 1920", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(`${baseURL}/dashboard`, { waitUntil: "networkidle" });

    const mainBox = await page.locator("main#main-content").boundingBox();
    expect(mainBox).toBeTruthy();
    expect(mainBox!.width).toBeGreaterThan(1920 * 0.7);
    expect(mainBox!.width).toBeLessThan(1920 * 0.95);

    const h1Box = await page.locator("h1").boundingBox();
    expect(h1Box!.height).toBeLessThan(100);

    const html = await page.content();
    expect(html).not.toMatch(/requires an RPC scan/i);
    expect(html).not.toMatch(/12-dec/i);
  });

  test("mobile single-column, no horizontal overflow", async ({ page }) => {
    for (const size of [
      { width: 430, height: 932 },
      { width: 390, height: 844 },
      { width: 360, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await page.goto(`${baseURL}/dashboard`, { waitUntil: "networkidle" });
      const overflow = await page.evaluate(() => {
        return (
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth + 1
        );
      });
      expect(overflow, `overflow at ${size.width}`).toBe(false);
      await expect(page.locator("h1")).toHaveCount(1);
    }
  });

  test("125% zoom remains usable at 1440 logical", async ({ page }) => {
    await page.setViewportSize({ width: 1152, height: 720 }); // ~1440@125%
    await page.goto(`${baseURL}/dashboard`, { waitUntil: "networkidle" });
    const overflow = await page.evaluate(() => {
      return (
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1
      );
    });
    expect(overflow).toBe(false);
    await expect(page.locator("h1")).toBeVisible();
  });

  test("landing and dashboard share product chrome", async ({ page }) => {
    await page.goto(`${baseURL}/`, { waitUntil: "networkidle" });
    await expect(page.locator(".wordmark").first()).toBeVisible();
    // testnet-banner renders when arcConfig is populated (env vars present)
    const landingBanner = page.getByTestId("testnet-banner");
    const landingBannerCount = await landingBanner.count();

    await page.goto(`${baseURL}/dashboard`, { waitUntil: "networkidle" });
    await expect(page.locator(".wordmark").first()).toBeVisible();
    await expect(page.locator(".app-header")).toBeVisible();

    // When testnet-banner is present on landing, it must also be present on
    // dashboard (product chrome consistency).  When env config is incomplete
    // the banner may not render — that is an env condition, not a regression.
    if (landingBannerCount > 0) {
      await expect(page.getByTestId("testnet-banner")).toBeVisible();
    }
  });

  test("health and routes remain healthy", async ({ request }) => {
    const health = await request.get(`${baseURL}/api/health`);
    expect(health.ok()).toBeTruthy();
    const body = await health.json();
    expect(body.status).toBe("ok");

    for (const path of ["/", "/dashboard", "/app"]) {
      const res = await request.get(`${baseURL}${path}`);
      expect(res.status(), path).toBeLessThan(500);
    }
  });
});

/**
 * Fixture-backed connected layout checks.
 * Uses injected DOM markers only when present; skips if wallet not connected.
 */
test.describe("Connected goal layout (when available)", () => {
  test("if connected active goal is present, deposit is above fold at 1440", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${baseURL}/dashboard`, { waitUntil: "networkidle" });

    const action = page.locator("[data-testid='action-panel']");
    if ((await action.count()) === 0) {
      test.skip(true, "No connected active goal in this environment");
      return;
    }

    const primary = page.locator(".dash__primary");
    const side = page.locator(".dash__side");
    const pBox = await primary.boundingBox();
    const sBox = await side.boundingBox();
    expect(pBox!.width).toBeGreaterThan(sBox!.width);

    const aBox = await action.boundingBox();
    // Top of action panel should be reachable above the fold
    expect(aBox!.y).toBeLessThan(900);

    await expect(page.getByTestId("goal-next-action")).toBeVisible();
    await expect(page.getByTestId("goal-progress-primary")).toBeVisible();
    await expect(page.getByTestId("wallet-summary")).toBeVisible();

    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/RPC scan/i);
    expect(body).not.toMatch(/\bstale\b/i);
  });
});
