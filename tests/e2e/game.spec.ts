import { expect, test, type Page } from "@playwright/test";
declare global {
  interface Window {
    probe(): {
      t: number;
      pos: { x: number; y: number; z: number };
      renderPos: number[];
      eye: number[];
      zoom: number;
      opacity: number;
      pose: { heading: number; flight: number; stride: number; slide: number };
      reboots: number;
      spawn: number;
      hp: number;
      area: number;
      kills: number;
      gel: number;
      glide: boolean;
      sprint: boolean;
      refilling: boolean;
      score: number[];
      actors: number;
      bots: number;
      shots: number[];
      triangles: number;
      calls: number;
      resources: { textures: number; geometries: number };
    };
    finishRound(): void;
  }
}
const read = (page: Page) => page.evaluate(() => window.probe());
test("10 rematches with no resource growth", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#enter").click();
  await page.locator("#start").click();
  await page.locator("#go").click();
  await page.waitForTimeout(500);
  const before = await read(page);
  console.log("Medium", before.calls, before.triangles);
  expect(before.calls).toBeLessThanOrEqual(150);
  expect(before.triangles).toBeLessThanOrEqual(250000);
  for (let i = 0; i < 10; i++) {
    await page.evaluate(() => window.finishRound());
    await page.locator("#again").click();
    await page.waitForTimeout(180);
    const state = await read(page);
    expect(state.t).toBe(0);
    expect(state.actors).toBe(8);
    expect(state.score[1]).toBe(0);
    expect(state.resources.geometries).toBeLessThanOrEqual(
      before.resources.geometries + 2,
    );
    expect(state.resources.textures).toBeLessThanOrEqual(
      before.resources.textures + 1,
    );
  }
  expect(errors).toEqual([]);
});
test("storage, fallback, pause and resize", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, "requestPointerLock", {
      value: () => Promise.reject(new Error("denied")),
    });
    localStorage.setItem("chroma.settings.v1", "{bad");
  });
  await page.goto("/");
  await page.locator("#enter").click();
  for (const [width, height] of [
    [390, 844],
    [1024, 768],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator("#start")).toBeInViewport();
    await page.waitForTimeout(250);
    await page.screenshot({ path: "evidence/home-" + width + ".jpg" });
  }
  await page.locator("#train").click();
  await page.waitForTimeout(350);
  await page.mouse.move(960, 540);
  await page.mouse.down();
  await page.waitForTimeout(900);
  await page.mouse.up();
  expect((await read(page)).area).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await page.locator("#resume").waitFor();
  const state = await read(page);
  await page.waitForTimeout(250);
  expect((await read(page)).t).toBe(state.t);
  await page.locator("#resume").click();
  await page.keyboard.down("Shift");
  await page.keyboard.down("w");
  await expect
    .poll(async () => (await read(page)).glide, { intervals: [45] })
    .toBe(true);
  await page.keyboard.up("w");
  const gel = (await read(page)).gel;
  await page.waitForTimeout(400);
  expect((await read(page)).gel).toBeGreaterThan(gel);
  await page.keyboard.up("Shift");
  await page.keyboard.press("Escape");
  await page.locator("#home").click();
  await page.locator("#settings").click();
  await page.locator("#language").selectOption("1");
  await page.locator("#back").click();
  await expect(page.locator("#start")).toContainText("Quick match");
});
