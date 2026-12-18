import { chromium } from "@playwright/test";
import { preview } from "vite";
import { writeFileSync } from "node:fs";
const server = await preview({
  preview: { port: 5303, host: "127.0.0.1", strictPort: true },
});
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: {
      width: process.env.LOW ? 1280 : 1920,
      height: process.env.LOW ? 720 : 1080,
    },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  await page.goto("http://127.0.0.1:5303");
  await page.locator("#enter").click();
  if (process.env.LOW) {
    await page.locator("#settings").click();
    await page.locator("#quality").selectOption("0");
    await page.locator("#back").click();
  }
  await page.locator("#start").click();
  if (process.env.CIRCUIT) {
    await page.locator("#mode").selectOption("1");
    await page.locator("#mapId").selectOption("1");
    await page.locator("#weapon").selectOption("1");
    await page.locator("#difficulty").selectOption("2");
  }
  if (await page.locator("#go").count()) await page.locator("#go").click();
  const gpu = await page.evaluate(() => {
    const gl = document.querySelector("#game").getContext("webgl2");
    return gl.getParameter(
      gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
    );
  });
  const rounds = [];
  for (let i = 0; i < Number(process.env.ROUNDS || 3); i++) {
    if (i) await page.locator("#again").click();
    const start = Date.now();
    await page.keyboard.down("w");
    await page.mouse.down();
    await page.waitForTimeout(6500);
    await page.keyboard.up("w");
    if (process.env.CIRCUIT)
      await page.screenshot({ path: "evidence/reservoir.jpg", quality: 90 });
    const perf = await page.evaluate(
      () =>
        new Promise((resolve) => {
          let last = performance.now(),
            start = last;
          const a = [];
          function f(now) {
            if (now > last) a.push(now - last);
            last = now;
            if (now - start < 30000) requestAnimationFrame(f);
            else {
              a.sort((x, y) => x - y);
              resolve([
                a.length,
                a[0],
                a[Math.floor(a.length / 2)],
                a[Math.floor(a.length * 0.95)],
                a.at(-1),
              ]);
            }
          }
          requestAnimationFrame(f);
        }),
    );
    await page.mouse.up();
    if (process.env.LOW) {
      const report = { browser: browser.version(), gpu, perf, errors };
      console.log(report);
      writeFileSync("evidence/low.json", JSON.stringify(report, null, 2));
      await page.screenshot({ path: "evidence/edge-low.jpg" });
      break;
    }
    await page.locator("#again").waitFor({ timeout: 600000 });
    const seconds = (Date.now() - start) / 1000;
    const result = await page.locator("main").innerText();
    rounds.push({ seconds, perf, result });
    const report = { browser: browser.version(), gpu, rounds, errors };
    console.log(report);
    writeFileSync(
      "evidence/" + (process.env.RUN || "p0") + ".json",
      JSON.stringify(report, null, 2),
    );
    await page.screenshot({
      path: "evidence/" + (process.env.RUN || "p0") + "-results.jpg",
    });
  }
} finally {
  await browser.close();
  await server.close();
}
