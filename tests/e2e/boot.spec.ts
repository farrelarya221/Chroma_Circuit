import { test, expect } from "@playwright/test";
test("GPU unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: () => null,
    });
  });
  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("WebGL");
  await expect(page.getByText("Coba lagi")).toBeVisible();
});
test("boot", async ({ page }) => {
  await page.goto("/");
  await page.locator("#enter").waitFor();
  await page.waitForTimeout(700);
  await page.screenshot({ path: "evidence/title.jpg", quality: 94 });
  await page.keyboard.press("Enter");
  await expect(page.locator("#start")).toBeVisible();
  await page.locator("#loadout").click();
  await page.locator("#weapon").selectOption("2");
  await page.locator("#home").click();
  await expect(page.locator("#loadout")).toContainText("45 m");
  await page.keyboard.press("Escape");
  await expect(page.locator("#enter")).toBeVisible();
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});
test("attract battle carries through the lobby without recording results", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#enter").waitFor();
  const read = () => page.evaluate(() => window.probe());
  const a = await read();
  expect(a.bots).toBe(8);
  await expect(page.locator(".byline")).toHaveText(
    /Muhammad Farrel Arya Anindya/,
  );
  await page.waitForFunction((t) => window.probe().t > t + 65, a.t);
  await page.keyboard.press("k");
  await page.locator("#start").waitFor();
  const b = await read();
  expect(b.t).toBeGreaterThan(a.t);
  expect(b.eye).not.toEqual(a.eye);
  expect(b.shots).not.toEqual(a.shots);
  expect(b.score).not.toEqual(a.score);
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#loadout")).toBeFocused();
  await page.screenshot({ path: "evidence/lobby.jpg", quality: 95 });
  await page.locator("#credits").click();
  await expect(page.locator(".panel")).toContainText(
    "Game buatan Muhammad Farrel Arya Anindya",
  );
  await page.keyboard.press("Escape");
  await page.evaluate(() => window.finishRound());
  await page.waitForFunction(() => window.probe().t < 300);
  expect(
    await page.evaluate(() => localStorage.getItem("chroma.stats.v1")),
  ).toBeNull();
  await page.locator("#start").click();
  await page.locator("#go").click();
  const c = await read();
  expect(c.bots).toBe(7);
  expect(c.score[1] + c.score[2]).toBe(0);
  expect(c.gel).toBe(100);
  expect(errors).toEqual([]);
});
