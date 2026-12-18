import { test, expect } from "@playwright/test";
test("Reservoir · Expert · Circuit Control · persistence", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  await page.goto("/");
  await page.locator("#enter").click();
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.locator("#start").click();
  await page.locator("#weapon").selectOption("2");
  await page.locator("#mode").selectOption("1");
  await page.locator("#mapId").selectOption("1");
  await page.locator("#difficulty").selectOption("2");
  await page.screenshot({ path: "evidence/setup.jpg" });
  await page.locator("#go").click();
  await page.keyboard.down("w");
  await page.mouse.down();
  await page.waitForTimeout(4500);
  await page.mouse.up();
  await page.keyboard.up("w");
  await expect(page.locator("header")).toContainText("PTS");
  await page.keyboard.down("Tab");
  await expect(page.locator("article table")).toBeVisible();
  await page.screenshot({ path: "evidence/scoreboard.jpg" });
  await page.keyboard.up("Tab");
  await page.evaluate(() => window.finishRound());
  await page.locator("#again").waitFor();
  await page.locator("#layer").click();
  await page.screenshot({ path: "evidence/results.jpg" });
  await page.locator("#home").click();
  await page.reload();
  await page.locator("#enter").click();
  await page.locator("#profile").click();
  await expect(page.locator("main")).toContainText("Reservoir");
  await page.locator("#home").click();
  await page.locator("#settings").click();
  await page.locator("#keys").click();
  await page.locator("[data-bind=KeyQ]").selectOption("KeyZ");
  await page.locator("#settings").click();
  await page.locator("#back").click();
  await page.locator("#start").click();
  await page.locator("#daily").click();
  await page.locator("#launch").click();
  await expect(page.locator("section")).toContainText("Z");
  expect(errors).toEqual([]);
});
test("fire at stationary target with real mouse input", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(HTMLCanvasElement.prototype, "requestPointerLock", {
      value: () => Promise.reject(),
    }),
  );
  await page.goto("/");
  await page.locator("#enter").click();
  await page.locator("#train").click();
  await page.mouse.move(600, 400);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(570, 308);
  await page.mouse.down();
  await expect
    .poll(async () => page.evaluate(() => window.probe().kills), {
      timeout: 6000,
    })
    .toBeGreaterThan(0);
  await page.mouse.up();
  await page.mouse.up({ button: "right" });
});
