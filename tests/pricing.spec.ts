import { test, expect } from "@playwright/test";
test("pricing is discoverable and distinguishes free tools, future software, human work and contributions", async ({ page }) => {
  await page.goto("/ask-sorp/");
  const headerLink = page.getByRole("navigation", {name:"Platform information"}).getByRole("link", {name:"Pricing"});
  await expect(headerLink).toBeInViewport();
  await headerLink.click();
  await expect(page).toHaveURL(/\/pricing\/$/);
  await expect(headerLink).toHaveAttribute("aria-current","page");
  const main=page.locator("#main");
  await expect(main.getByRole("heading",{level:1})).toContainText("Start free.");
  const plans=main.getByRole("list",{name:"Platform plans"});
  await expect(plans.locator(":scope > li")).toHaveCount(3);
  const plus=plans.locator('[data-plan="plus"]');
  await plus.locator("summary").click();
  await expect(plus.locator("details")).toContainText("not yet on sale");
  await expect(plans.locator("details[open]")).toHaveCount(1);
  await expect(main.locator("#free").getByRole("listitem")).toHaveCount(5);
  await expect(main.locator("#free")).toContainText("No card needed");
  await expect(main.locator("#free")).toContainText("Ask 3 free questions");
  await expect(main.locator("#free")).toContainText("Get 3 digital reviews from 1 report");
  await expect(main.locator("#plans").getByRole("heading",{name:"Bespoke software"})).toBeVisible();
  await expect(main.locator("#plans")).toContainText("not on sale");
  await expect(main.locator("#support").getByRole("listitem")).toHaveCount(3);
  for (const amount of ["£149","£495","£1,500"]) await expect(main.locator("#support")).toContainText(amount);
  await expect(main.getByRole("link",{name:"Prefer to talk it through?"})).toHaveAttribute("href",/session=10$/);
  await expect(main.getByRole("link",{name:"Check your AI readiness"})).toHaveAttribute("href","/my-impact-director/#ai-readiness");
  await expect(main.getByRole("link",{name:/Explore My Impact Director/})).toHaveAttribute("href","/my-impact-director/#director-pricing");
  const payment=main.locator("#home-support");
  await expect(payment).toContainText("tools remain free either way");
  await payment.getByRole("button",{name:"Other",exact:true}).click();
  await payment.getByLabel("Custom contribution amount in pounds").fill("0");
  await expect(payment.getByRole("button",{name:/Make a voluntary contribution/})).toBeDisabled();
  await payment.getByLabel("Custom contribution amount in pounds").fill("8");
  await expect(payment.getByRole("button",{name:/Make a voluntary contribution/})).toBeEnabled();
  // Route interception verifies the request shape without any contact with Stripe.
  await page.route("**/api/sorp-payments/checkout", route =>
    route.fulfill({status:503,json:{error:"Test: payment not sent"}}));
  const request = page.waitForRequest("**/api/sorp-payments/checkout");
  await payment.getByRole("button",{name:/Make a voluntary contribution/}).click();
  expect((await request).postDataJSON()).toMatchObject({paymentType:"voluntary_support",presentation:"embedded",amountMinor:800});
  await expect(payment.getByRole("alert")).toContainText("Test: payment not sent");
  expect(await main.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
});

test("free tools open their own product journeys", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation",{name:"Platform information"}).getByRole("link",{name:"Pricing"}).click();
  for (const [label, url] of [
    ["Check your SORP readiness", "/are-you-sorp-ready/"],
    ["Ask a SORP question", "/ask-sorp/"],
    ["Review your impact report", "/charity-impact-reports/"],
    ["Explore Social Impact Excellence", "/social-impact-excellence/"],
    ["Check your AI readiness", "/my-impact-director/#ai-readiness"],
  ] as const) {
    await page.locator("#free").getByRole("link",{name:label}).click();
    await expect(page).toHaveURL(base => base.pathname + base.hash === url);
    await page.goBack();
    await expect(page).toHaveURL(/\/pricing\/$/);
  }
});

test("public navigation fits the pricing page without horizontal page scroll", async ({page}) => {
  for (const width of [320, 375, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({width,height:850});
    await page.goto("/pricing/");
    const nav = page.getByRole("navigation",{name:"Platform information"});
    await expect(nav.getByRole("link",{name:"Pricing"})).toBeInViewport();
    expect(await nav.getByRole("link",{name:"Contact Us"}).evaluate(el=>el.getBoundingClientRect().right<=innerWidth)).toBe(true);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  }
});
