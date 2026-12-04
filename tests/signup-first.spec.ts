import { expect, test } from "@playwright/test";

for (const destination of ["/social-impact-excellence/assessment/", "/charity-impact-reports/#submit-a-report"]) {
  test(`signup offers providers before the introduction and preserves ${destination}`, async ({ page }) => {
    await page.goto("/get-started/?next=" + encodeURIComponent(destination));
    const panel = page.locator(".account-portal");
    await expect(panel.locator(".sign-in-option")).toHaveText([/Continue with Google/, /Continue with Apple/, "Continue with email"]);
    await expect(page.getByRole("button", {name: "Fill In the Essentials"})).toHaveCount(0);
    await expect(panel.getByRole("link", {name:"Log in", exact:true})).toHaveAttribute("href","/login/?return=" + encodeURIComponent(destination));
    await panel.getByText("Continue with email",{exact:true}).click();
    await expect(panel.getByLabel("Choose a password")).toBeVisible();
    for (const provider of ["Google", "Apple"]) {
      const choice = panel.getByRole("link",{name:"Continue with " + provider});
      if (await choice.count()) {
        const next = new URL((await choice.getAttribute("href"))!, "https://sorp2026.org").searchParams.get("next")!;
        expect(new URL(next, "https://sorp2026.org").searchParams.get("next")).toBe(destination);
      }
    }
  });
}

test("local fixture email signup opens profile choices then returns to reports", async ({page}) => {
  test.skip(process.env.SORP_LOCAL_SIGNUP_FIXTURE !== "true", "Requires the isolated local account service");
  const dest = "/charity-impact-reports/#submit-a-report";
  await page.goto("/get-started/?next=" + encodeURIComponent(dest));
  const portal = page.locator(".account-portal");
  await portal.getByText("Continue with email",{exact:true}).click();
  await portal.getByLabel("Full name").fill("Signup Fixture");
  await portal.getByLabel("Email address").fill("signup-first@example.invalid");
  await portal.getByLabel("Choose a password").fill("Synthetic-local-account-2026");
  await portal.getByRole("button",{name:/Create my SORP account/}).click();
  await expect(page.getByRole("button", {name:"Fill In the Essentials"})).toBeVisible();
  const skip = page.getByRole("link",{name:/Skip for now/});
  await expect(skip).toHaveAttribute("href",dest);
  await skip.click();
  await expect(page).toHaveURL(/\/charity-impact-reports\/#submit-a-report$/);
});
