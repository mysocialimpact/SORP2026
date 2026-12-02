import { expect, test } from "@playwright/test";
test.skip(process.env.SORP_GET_STARTED_SIGN_IN_FIRST_ENABLED !== "true", "Requires isolated gateway flag.");
test("orders providers, uses the same-origin email session, then makes enrichment optional", async ({ page }) => {
  let signed = false;
  await page.route("**/api/readiness-account/", async route => {
    if (route.request().method() === "POST") { signed = true; return route.fulfill({ json: { ok: true } }); }
    return route.fulfill({ json: { signedIn: signed } });
  });
  await page.goto("/get-started/?next=%2Fare-you-sorp-ready%2Freview%2F%3Fentry%3Dintro");
  const choices = page.getByRole("list", { name:"Sign-in options" }).getByRole("listitem");
  await expect(choices).toHaveCount(3);
  await expect(choices.nth(0)).toContainText("Continue with Google");
  await expect(choices.nth(1)).toContainText("Sign in with Apple");
  await expect(page.getByLabel("Email address")).toHaveCount(0);
  await page.getByRole("button",{name:"Continue with email"}).click();
  await page.getByLabel("Email address").fill("fixture@example.invalid");
  await page.getByLabel("Password",{exact:true}).fill("fake-fixture-password");
  await page.getByRole("button",{name:"Sign in",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Welcome to SORP 2026."})).toBeVisible();
  await expect(page.getByRole("link",{name:"Continue to the free tools"})).toHaveAttribute("href","/are-you-sorp-ready/review/?entry=intro");
  await page.getByText("Tell us a bit about yourself (optional)").click();
  await page.getByLabel("I represent a charity").check();
  await page.getByRole("button",{name:"Open the optional introduction"}).click();
  await expect(page.getByRole("button",{name:/Have a Conversation|Conversation back soon/})).toBeVisible();
  await expect(page.getByRole("button",{name:"Fill In the Essentials"})).toBeVisible();
  await expect(page.getByRole("link",{name:"Skip to the free tools"})).toBeVisible();
});