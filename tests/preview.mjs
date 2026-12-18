// Capture the WebGL canvas of a real local production round, without the DOM HUD.
import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  await page.goto("http://127.0.0.1:4173");
  await page.locator("#enter").click();
  await page.locator("#start").click();
  await page.locator("#difficulty").selectOption("0");
  await page.locator("#go").click();
  await page.locator("section").waitFor();
  const wait = (t) => page.waitForTimeout(t);
  const down = (k) => page.keyboard.down(k),
    up = (k) => page.keyboard.up(k);
  await page.evaluate(() => {
    const stream = document.querySelector("#game").captureStream(60);
    const rec = new MediaRecorder(stream, {
      mimeType: "video/webm;codecs=vp8",
      videoBitsPerSecond: 7000000,
    });
    const pieces = [];
    rec.ondataavailable = (e) => pieces.push(e.data);
    window.finishCapture = () =>
      new Promise((resolve) => {
        rec.onstop = () => {
          stream.getTracks().forEach((track) => track.stop());
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.readAsDataURL(new Blob(pieces, { type: "video/webm" }));
        };
        rec.stop();
      });
    rec.start();
  });
  await page.locator("aside").filter({ hasText: "1" }).waitFor();
  await down("w");
  await down("d");
  await page.waitForFunction(
    () => document.querySelector("aside")?.textContent === "",
  );
  await wait(730);
  await up("d");
  await page.mouse.down();
  await wait(1180);
  await page.mouse.up();
  await down("Shift");
  await wait(680);
  await up("Shift");
  await page.keyboard.press("Space");
  await wait(620);
  await page.mouse.down();
  await wait(600);
  await up("w");
  await down("a");
  await page.keyboard.press("q");
  await wait(950);
  await page.mouse.up();
  await up("a");
  await down("s");
  await wait(350);
  await page.keyboard.press("Space");
  await wait(450);
  await up("s");
  await page.mouse.down({ button: "right" });
  await page.mouse.down();
  await down("d");
  await wait(860);
  await up("d");
  await page.mouse.up();
  await page.mouse.up({ button: "right" });
  await wait(400);
  await page.screenshot({ path: "evidence/field.jpg", quality: 93 });
  const url = await page.evaluate(() => window.finishCapture());
  const data = Buffer.from(url.split(",")[1], "base64");
  assert(data.length > 100000);
  assert.deepEqual(errors, []);
  writeFileSync("evidence/movement.webm", data);
  console.log("Gameplay captured", data.length);
} finally {
  await browser.close();
}
