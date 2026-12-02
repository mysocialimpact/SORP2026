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
  await expect(plans.locator(":scope > li")).toHaveCount(4);
  const plus=plans.locator('[data-plan="plus"]');
  await plus.locator("summary").click();
  await expect(plus.locator("details")).toContainText("not yet on sale");
  await expect(plans.locator("details[open]")).toHaveCount(1);
  await expect(main.getByRole("link",{name:"View 30-minute session"})).toHaveAttribute("href",/session=30$/);
  await expect(main.getByRole("link",{name:/Explore My Impact Director/})).toHaveAttribute("href","/my-impact-director/#director-pricing");
  const payment=main.locator("#home-support");
  await expect(payment).toContainText("tools remain free either way");
  await payment.getByRole("button",{name:"Other",exact:true}).click();
  await payment.getByLabel("Custom contribution amount in pounds").fill("0");
  await expect(payment.getByRole("button",{name:/Make a voluntary contribution/})).toBeDisabled();
  await payment.getByLabel("Custom contribution amount in pounds").fill("8");
  await expect(payment.getByRole("button",{name:/Make a voluntary contribution/})).toBeEnabled();
  expect(await main.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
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
