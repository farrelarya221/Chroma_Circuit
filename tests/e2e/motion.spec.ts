import { test, expect } from "@playwright/test";
test("interpolated turn, flight, zoom, reboot and return", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  await page.goto("/");
  await page.locator("#enter").click();
  await page.locator("#train").click();
  const read = () => page.evaluate(() => window.probe());
  await page.waitForFunction(() => window.probe().t > 10);
  const start = await read();
  await page.keyboard.down("d");
  const frames = await page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        const samples: number[] = [];
        function sample() {
          const a = window.probe();
          samples.push(a.pos.z - a.renderPos[2]);
          if (samples.length < 18) requestAnimationFrame(sample);
          else resolve(samples);
        }
        requestAnimationFrame(sample);
      }),
  );
  expect(frames.some((x) => x > 0.00001 && x < 0.105)).toBe(true);
  await page.waitForFunction(() => window.probe().pose.heading > 1.3);
  await page.keyboard.press("Space");
  await page.waitForFunction(() => window.probe().pose.flight > 0.8);
  await page.keyboard.up("d");
  await page.screenshot({ path: "evidence/air.jpg" });
  expect((await read()).pos.y).toBeGreaterThan(start.pos.y);
  await page.waitForFunction(() => window.probe().pose.flight < 0.03);
  await page.mouse.down({ button: "right" });
  await page.waitForFunction((f) => window.probe().zoom < f - 2, start.zoom);
  await page.mouse.up({ button: "right" });
  await page.keyboard.press("r");
  await page.waitForFunction(
    () => window.probe().reboots > 180 && window.probe().opacity < 0.92,
  );
  await page.waitForFunction(
    () => window.probe().spawn > 0 && window.probe().opacity < 0.95,
  );
  await page.screenshot({ path: "evidence/reboot.jpg" });
  await page.waitForFunction(() => window.probe().opacity > 0.99);
  expect((await read()).hp).toBe(100);
  expect((await read()).reboots).toBe(0);
  expect(errors).toEqual([]);
});
test("keyboard menu and standard gamepad including pause", async ({ page }) => {
  await page.addInitScript(() => {
    const pad = {
      mapping: "standard",
      connected: true,
      axes: [0, -0.75, 0, 0],
      buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === 7 })),
    };
    Object.defineProperty(navigator, "getGamepads", { value: () => [pad] });
  });
  await page.goto("/");
  await page.locator("#enter").click();
  await page.locator("#start").waitFor();
  await page.keyboard.press("Enter");
  await page.locator("#mode").selectOption("1");
  await expect(page.locator("#mode")).toBeFocused();
  await page.keyboard.press("Escape");
  await page.locator("#train").click();
  await page.waitForFunction(() => window.probe().t > 24);
  expect((await page.evaluate(() => window.probe())).area).toBeGreaterThan(0);
  await page.evaluate(() =>
    Object.assign(navigator.getGamepads()[0]!.buttons[9], { pressed: true }),
  );
  await expect(page.locator("#resume")).toBeVisible();
});
test("Low graphics budget and reduced motion", async ({ page }) => {
  await page.goto("/");
  await page.locator("#enter").click();
  await page.locator("#settings").click();
  await page.locator("#quality").selectOption("0");
  await page.locator("[data-key=reduced]").check();
  await page.locator("#back").click();
  await page.locator("#start").click();
  await page.locator("#go").click();
  await page.waitForTimeout(500);
  const s = await page.evaluate(() => window.probe());
  console.log("Low", s.calls, s.triangles);
  expect(s.triangles).toBeLessThanOrEqual(100000);
  expect(s.calls).toBeLessThanOrEqual(150);
  expect(s.zoom).toBeCloseTo(44.46, 1);
});
test("sprint into corner and refill after a pod without standing on friendly gel", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#enter").click();
  await page.locator("#train").click();
  await page.waitForFunction(() => window.probe().t > 8);
  await page.keyboard.press("q");
  await page.waitForFunction(() => window.probe().gel < 70);
  await page.keyboard.down("Shift");
  await page.keyboard.down("a");
  await page.waitForFunction(() => window.probe().sprint);
  await page.waitForFunction(() => window.probe().pos.z < -4.7);
  await page.keyboard.up("a");
  await page.keyboard.up("Shift");
  await page.waitForFunction(() => window.probe().refilling);
  await expect(page.locator("#hint")).toHaveText(/Mengisi gel|Gel penuh/);
  await page.screenshot({ path: "evidence/refill.jpg" });
  await page.waitForFunction(() => window.probe().gel === 100, undefined, {
    timeout: 2000,
  });
  expect(await page.evaluate(() => window.probe().glide)).toBe(false);
});
