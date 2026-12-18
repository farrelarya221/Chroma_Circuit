import { chromium, firefox } from "@playwright/test";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const channel = process.env.BROWSER_CHANNEL || "chrome";
const browser =
  channel === "firefox"
    ? await firefox.launch()
    : await chromium.launch({ channel });
try {
  const page = await browser.newPage();
  const errors = [],
    matrix = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  await page.goto("http://127.0.0.1:4173/");
  await page.locator("#enter").click();
  await page.locator("#start").waitFor();
  assert.equal(
    await page.evaluate(() => typeof window.finishRound),
    "undefined",
  );
  const assets = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .map((r) => ({ url: r.name, bytes: r.encodedBodySize })),
  );
  for (const arena of [0, 1])
    for (const mode of [0, 1])
      for (const weapon of [0, 1, 2]) {
        await page.locator("#start").click();
        for (const [id, v] of Object.entries({
          mapId: arena,
          mode,
          weapon,
          difficulty: weapon,
        }))
          await page.locator("#" + id).selectOption(String(v));
        await page.locator("#go").click();
        await page.mouse.down();
        await page.waitForFunction(
          () =>
            Number(
              document.querySelector(".meter>div:nth-child(2) b")?.textContent,
            ) < 100,
          null,
          { timeout: 15000 },
        );
        await page.mouse.up();
        const header = await page.locator("header").innerText();
        assert.equal(header.includes("PTS"), !!mode);
        matrix.push({ arena, mode, weapon, header });
        await page.keyboard.press("Escape");
        await page.locator("#home").click();
      }
  writeFileSync(
    "evidence/production" +
      (channel === "chrome" ? "" : "-" + channel) +
      ".json",
    JSON.stringify(
      { version: browser.version(), matrix, errors, assets },
      null,
      2,
    ),
  );
  assert.deepEqual(errors, []);
  console.log(channel, "Passed", matrix.length, "production combinations");
} finally {
  await browser.close();
}
