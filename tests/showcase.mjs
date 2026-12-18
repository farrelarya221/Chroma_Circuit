import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const size = { width: 1280, height: 720 };
  const context = await browser.newContext({
    viewport: size,
    recordVideo: { dir: "test-results/intro", size },
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  await page.goto("http://127.0.0.1:4173/");
  await page.locator("#enter").waitFor();
  const wait = (t) => page.waitForTimeout(t);
  const snap = async (name) =>
    page.screenshot({ path: "evidence/" + name + ".jpg", quality: 94 });
  await wait(3400);
  await page.keyboard.press("Space");
  await page.locator("#start").waitFor();
  await wait(1150);
  await page.keyboard.press("ArrowDown");
  await wait(850);
  await snap("lobby");
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press("ArrowDown");
    await wait(850);
  }
  await page.keyboard.press("Enter");
  const credits = await page.locator(".credits").innerText();
  assert.match(credits, /Muhammad Farrel Arya Anindya/);
  await wait(1500);
  await snap("creator");
  await page.keyboard.press("Escape");
  await wait(2000);
  await page.keyboard.press("Escape");
  await page.locator("#enter").waitFor();
  await wait(1400);
  const video = page.video();
  await context.close();
  await video.saveAs("evidence/intro.webm");
  await video.delete();
  assert.deepEqual(errors, []);
  console.log("Intro, battle lobby and credit captured.");
} finally {
  await browser.close();
}
