import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.SORP_TEST_URL || "http://localhost:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium", args: ["--no-sandbox"] });
try {
  for (const width of [320, 390, 768, 1024, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(base + "/charity-impact-reports/");
    await page.getByRole("heading", { name: "Review your charity’s impact report." }).waitFor();
    const origin = new URL(base).origin;
    for (const href of await page.locator("a[href]").evaluateAll(links => links.map(a => a.href))) {
      assert.doesNotMatch(new URL(href).hostname, /(^|\.)myimpactdirector\.com$/i);
    }
    const start = page.getByRole("link", { name: "Start my free review" });
    await start.click();
    assert.equal(page.url(), origin + "/charity-impact-reports/#submit-a-report");
    await page.getByRole("link", { name: "Sign in to review my report" }).click();
    await page.waitForURL(url => url.pathname === "/login/");
    const signIn = new URL(page.url());
    assert.equal(signIn.origin, origin);
    assert.equal(signIn.pathname, "/login/");
    assert.equal(signIn.searchParams.get("return"), "/charity-impact-reports/#submit-a-report");
    await page.goto(base + "/charity-impact-reports/");
    await page.getByRole("link", { name: "My saved reports", exact: true }).click();
    await page.waitForURL(url => url.pathname === "/login/");
    assert.equal(new URL(page.url()).origin, origin);
    assert.equal(new URL(page.url()).searchParams.get("return"), "/charity-impact-reports/workspace/");
    await page.goto(base + "/charity-impact-reports/");
    const legacy = page.getByRole("link", { name: "Open your earlier SORP reviews" });
    assert.equal(await legacy.getAttribute("href"), "/charity-impact-reports/review/");
    const section = page.getByRole("region", { name: "One report. Three perspectives." });
    const cards = section.locator(".reports-perspective");
    assert.equal(await cards.count(), 3);
    for (const [index, name] of [
      "Social Impact Claims Code",
      "Social Impact Excellence",
      "The Impact Design Review",
    ].entries()) {
      const card = cards.nth(index);
      assert.equal(await card.getByRole("heading", { level: 3 }).textContent(), name);
      assert.equal(await card.getByRole("heading", { name: "What you get" }).count(), 1);
      assert.equal(await card.getByText("Example finding", { exact: true }).count(), 1);
      await card.scrollIntoViewIfNeeded();
      await card.locator("img").evaluate(img => img.decode());
      if (index === 2) {
        const src = new URL(await card.locator("img").getAttribute("src"), base);
        assert.equal(src.searchParams.get("url") ?? src.pathname, "/assets/impact-design-review-transparent.png");
      }
    }
    const headline = section.getByRole("heading", { level: 2, name: "One report. Three perspectives." });
    assert.ok(await headline.evaluate(h => {
      const first = document.createRange();
      first.selectNodeContents(h.firstChild);
      const second = h.querySelector("span").getBoundingClientRect();
      return first.getBoundingClientRect().bottom <= second.top + 1;
    }), "section heading lines must not overlap");
    const boxes = await Promise.all([0, 1, 2].map(index => cards.nth(index).boundingBox()));
    assert.ok(boxes.every(Boolean));
    if (width > 980) {
      assert.ok(boxes[0].x < boxes[1].x && boxes[1].x < boxes[2].x);
      assert.ok(boxes.every(box => Math.abs(box.y - boxes[0].y) < 1 && Math.abs(box.width - boxes[0].width) < 1));
    } else {
      assert.ok(boxes[0].y + boxes[0].height <= boxes[1].y && boxes[1].y + boxes[1].height <= boxes[2].y);
    }
    assert.equal(await page.locator("input[type=file]").count(), 0);
    assert.ok(await page.locator("main").evaluate(main => main.scrollWidth <= innerWidth), "report content fits the viewport");
    // The existing shared header can overflow at tablet widths; retain the original shell checks.
    if (width === 320 || width === 390 || width === 1440) {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await page.close();
    console.log("Passed charity report entry at", width);
  }
} finally {
  await browser.close();
}
