import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function settledScroll(page: Page) {
  await page.evaluate(() => new Promise<void>(resolve => {
    let last = scrollY, stable = 0;
    const check = () => { stable = scrollY === last ? stable + 1 : 0; last = scrollY; if (stable >= 8) resolve(); else requestAnimationFrame(check); };
    requestAnimationFrame(check);
  }));
}
const landing = "/my-impact-director/";
const inline = "/my-impact-director/#ai-readiness";
const account = { id: "director-qa-alice", name: "Alice QA", email: "alice@example.invalid", organisation: "Test organisation" };
async function accountState(page: Page, signedIn = false) {
  await page.route("**/api/readiness-account/**", route => route.fulfill({ json: { signedIn, account: signedIn ? account : null, progress: {} } }));
  await page.route("**/api/onboarding/context/**", route => route.fulfill({ json: { context: null } }));
}

test("MID ongoing support, pricing and brand are accessible", async ({ page }) => {
  await accountState(page);
  await page.goto(landing);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("MY IMPACT DIRECTOR.");
  await expect(page.getByText("Human-led. AI-powered. Accessible to everyone.")).toBeVisible();
  await expect(page.locator("[data-folder-surface=my-impact-director]")).toHaveCSS("background-color", "rgb(18, 18, 18)");
  await expect(page.getByRole("heading", { name: "Imagine every organisation having its own Impact Director." })).toBeVisible();
  await expect(page.locator("main").getByRole("link", { name: "Book a 10-minute chat" })).toHaveAttribute("href", "#director-conversation");
  await expect(page.locator(".folder-action-bar").getByRole("button", { name: "Book a 10-minute chat" })).toBeVisible();
  await expect(page.locator("main").getByRole("link", { name: "Open Charity Impact Reports" })).toHaveAttribute("href", "/charity-impact-reports/");
  const examples = page.getByRole("list", { name: "Ways your Impact Director can help" });
  await expect(examples.getByRole("listitem")).toHaveCount(3);
  await expect(page.getByRole("list", { name: "Three digital reviews" })).toHaveCount(0);
  await expect(page.locator('dl[aria-label="One-off report and consultation prices"]')).toHaveCount(0);
  const monthly = page.locator('dl[aria-label="Indicative monthly support options"]');
  await expect(monthly.locator("dt")).toHaveCount(3);
  for (const price of ["From £149/month", "From £495/month", "From £1,500/month"]) {
    await expect(monthly.getByText(price, { exact: true })).toBeVisible();
  }
  await expect(page.getByText(/full-time salary|full-time cost|Essentials/)).toHaveCount(0);
  await expect(page.locator('main img[alt="My Impact Director"]')).toHaveAttribute("src", "/assets/my-impact-director-horizontal.svg");
  await expect(page.locator("main img[src*='cow']")).toHaveCount(0);
  await expect(page.getByText(/Less “ask AI”/)).toHaveCount(0);
  for (const photo of await page.locator("main img").all()) {
    await photo.scrollIntoViewIfNeeded();
    await expect(photo).toHaveJSProperty("complete", true);
    expect(await photo.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(100);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  const accessibility = await new AxeBuilder({ page }).include("main").analyze();
  expect(accessibility.violations).toEqual([]);
});

test("signed-out visitors see access requirements and safe return links before any assessment data loads", async ({ page }) => {
  await accountState(page);
  const requests: string[] = [];
  page.on("request", request => { if (request.url().includes("/api/impact-director/")) requests.push(request.url()); });
  await page.goto(landing);
  await page.getByRole("link", { name: "Check your AI readiness" }).click();
  await expect(page.getByText("Free to use. Sign in or create a free account to start.")).toBeVisible();
  const region = page.locator("#ai-readiness");
  const link = region.getByRole("link", { name: "Sign in to start" });
  await expect(link).toHaveAttribute("href", `/login/?return=${encodeURIComponent(inline)}`);
  await expect(region.getByRole("link", { name: "Create a free account" })).toHaveAttribute("href", `/get-started/?next=${encodeURIComponent(inline)}`);
  await expect(page.locator("#assessment")).toHaveCount(0);
  expect(requests).toEqual([]);
});

test("existing accounts open their saved assessment inline and keep dashboard access", async ({ page }) => {
  await accountState(page, true);
  let progress = { revision: 3, data: { version: 1, ratings: [4, ...Array(20).fill(0)], step: 1, organisation: "Fixture Charity", completed: false, reflections: ["", "", "", ""] } };
  await page.route("**/api/impact-director/**", route => {
    if (route.request().method() === "POST") {
      const input = route.request().postDataJSON();
      expect(input.accountId).toBe(account.id);
      expect(input.revision).toBe(progress.revision);
      progress = { data: input.data, revision: progress.revision + 1 };
      return route.fulfill({ json: { revision: progress.revision } });
    }
    return route.fulfill({ json: { account, progress } });
  });
  await page.goto(landing);
  await expect(page.locator("#assessment")).toHaveCount(0);
  await page.getByRole("link", { name: "Check your AI readiness" }).click();
  await expect(page).toHaveURL(/\/my-impact-director\/#ai-readiness$/);
  await expect(page.getByText(/Saved snapshot opened from your account/)).toBeVisible();
  await expect(page.getByText(/Colleagues can get practical help/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Explore the Free Tools" })).toHaveAttribute("href", "/dashboard/");
  const rating = page.getByRole("radio", { name: "4 stars: Mostly true" });
  await rating.focus();
  await page.keyboard.press("Space");
  await page.getByRole("button", { name: /^Next/ }).click();
  await expect(page.getByText(/Saved to your account/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: /We make time to learn/ })).toBeVisible();
  expect(progress.data.ratings[1]).toBe(4);

});

test("the inline assessment discards data if the signed-in owner changes between checks", async ({ page }) => {
  await accountState(page, true);
  await page.route("**/api/impact-director/**", route => route.fulfill({ json: {
    account: { ...account, id: "director-qa-different", name: "Other member" }, progress: null,
  } }));
  await page.goto(inline);
  await expect(page.getByText(/Your signed-in account changed/)).toBeVisible();
  await expect(page.getByText("Hello, Other.", { exact: false })).toHaveCount(0);
  await expect(page.getByText(/Our team feels comfortable using/)).toHaveCount(0);
});

test("monthly support and human enquiries do not require registration", async ({ page }) => {
  await accountState(page);
  await page.goto(landing);
  await page.getByRole("link", { name: "Explore pricing" }).click();
  await expect(page).toHaveURL(/#director-pricing$/);
  await expect(page.locator("#director-pricing")).toBeInViewport();
  for (const link of await page.getByRole("link", { name: /Talk to Marcus|Let’s Talk About Your Organisation/ }).all()) {
    expect(await link.getAttribute("href")).toMatch(/^mailto:marcus@mysocialimpact.org/);
  }
  await expect(page.getByRole("link", { name: "Explore the Free Tools" })).toHaveAttribute("href", "/get-started/?next=%2Fdashboard%2F");
});

test("existing inline booking opens, preserves edits and confirms only after success", async ({ page }) => {
  await accountState(page, true);
  const start = "2026-12-10T10:00:00.000Z";
  let requests = 0;
  await page.route("**/api/booking/availability/**", route => route.fulfill({ json: { slots: [{ start, end: "2026-12-10T10:10:00.000Z" }] } }));
  await page.route("**/api/booking/free/**", async route => {
    requests++;
    const body = route.request().postDataJSON();
    expect(body.source).toBe("my-impact-director");
    expect(body.serviceId).toBe("free");
    expect(body.email).toBe(account.email);
    expect(body.evidence).toContain("Impact priorities");
    expect(body.idempotencyKey).toMatch(/^[a-f0-9-]{36}$/);
    await route.fulfill(requests === 1 ? { status: 503, json: { error: "Test calendar unavailable." } } : { json: { start, invitationSent: false } });
  });
  await page.goto(landing);
  await expect(page.locator("#director-booking-panel")).toHaveCount(0);
  const trigger = page.locator(".folder-action-bar").getByRole("button", { name: "Book a 10-minute chat" });
  await page.locator("main").getByRole("link", { name: "Book a 10-minute chat" }).click();
  await expect(page).toHaveURL(/#director-conversation$/);
  await page.locator("#director-conversation").getByRole("button", { name: "Book a 10-minute chat" }).click();
  const panel = page.locator("#director-booking-panel");
  await expect(panel).toBeVisible();
  await settledScroll(page);
  await expect(panel.getByLabel("Your name")).toHaveValue(account.name);
  await panel.getByLabel("What would you like to discuss?").fill("Impact priorities");
  await panel.getByRole("button", { name: "Close ×" }).click();
  await expect(panel).toHaveCount(0);
  await trigger.click();
  await settledScroll(page);
  await expect(panel.getByLabel("What would you like to discuss?")).toHaveValue("Impact priorities");
  await panel.getByRole("combobox").selectOption(start);
  expect((await new AxeBuilder({ page }).include("#director-booking-panel").analyze()).violations).toEqual([]);
  await panel.getByRole("button", { name: "Book my free introduction" }).click();
  await expect(panel.getByRole("alert")).toContainText("Test calendar unavailable.");
  await expect(page.getByText("You’re booked.")).toHaveCount(0);
  await panel.getByRole("button", { name: "Book my free introduction" }).click();
  await expect(panel.getByText("You’re booked.")).toBeVisible();
  await expect(panel.getByText(/Email invitation delivery has not been confirmed/)).toBeVisible();
  expect(requests).toBe(2);
});

test("keyboard, reduced motion and fixed actions remain usable", async ({ page }) => {
  await accountState(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(landing);
  const support = page.getByRole("link", { name: "Explore pricing" });
  await support.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#director-pricing$/);
  const button = page.locator(".folder-action-bar").getByRole("button", { name: "Book a 10-minute chat" });
  const bounds = await button.boundingBox();
  expect(bounds!.y).toBeGreaterThanOrEqual(0);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  expect(bounds!.height).toBeGreaterThanOrEqual(40);
});

test("direct anonymous tool URLs and API remain protected", async ({ request }) => {
  const page = await request.get("/my-impact-director/workspace/", { maxRedirects: 0 });
  expect(page.status()).toBe(307);
  expect(page.headers().location).toContain("/get-started/?next=");
  expect((await request.get("/api/impact-director/")).status()).toBe(401);
});


test("tablet tabs stay within the viewport and remain reachable", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1000 });
  await accountState(page);
  await page.goto(landing);
  await expect(page.locator("main").getByRole("link", { name: "Check your AI readiness" })).toHaveAttribute("href", "#ai-readiness");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  const tabs = page.getByRole("navigation", { name: "SORP2026 products" });
  await expect(tabs.getByRole("link", { name: /My Impact Director/ })).toBeVisible();
});
