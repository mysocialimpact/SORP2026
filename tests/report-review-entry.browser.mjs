import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.SORP_TEST_URL || "http://localhost:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--no-sandbox"] });
try {
  for (const width of [320, 390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(base + "/charity-impact-reports/");
    await page.getByRole("heading", { name: "Review your charity’s impact report." }).waitFor();
    for (const [label, path] of [
      ["Start my free review", "/review"],
      ["My saved reports", "/reviews"],
      ["Review my report for free", "/review"],
      ["View current services and pricing", "/pricing"],
      ["Manage research participation", "/account/research"],
    ]) {
      const link = page.getByRole("link", { name: label });
      assert.equal(await link.getAttribute("href"), "https://www.myimpactdirector.com" + path + "?from=sorp2026");
    }
    const legacy = page.getByRole("link", { name: "Open your earlier SORP reviews" });
    assert.equal(await legacy.getAttribute("href"), "/charity-impact-reports/review/");
    assert.equal(await page.locator("input[type=file]").count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.close();
    console.log("Passed charity report entry at", width);
  }
} finally {
  await browser.close();
}
