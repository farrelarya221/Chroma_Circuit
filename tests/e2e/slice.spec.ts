import { test, expect } from "@playwright/test";
test("slice", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") {
      errors.push(e.text());
      console.log(e.text());
    }
  });
  await page.goto("/");
  await page.locator("#enter").click();
  await page.locator("#start").waitFor();
  await page.waitForTimeout(1300);
  await page.screenshot({ path: "evidence/home.jpg", quality: 93 });
  await page.locator("#start").click();
  await page.locator("#go").click();
  await page.keyboard.down("w");
  await page.mouse.down();
  await expect(page.locator("section")).toContainText(
    /GEL [1-9][0-9](?![0-9])/,
    { timeout: 20000 },
  );
  await page.waitForTimeout(450);
  await page.screenshot({ path: "evidence/play.jpg", quality: 93 });
  await page.keyboard.press("Escape");
  await page.locator("#resume").click();
  await expect(page.locator("section")).toBeVisible();
  expect(errors).toEqual([]);
});
