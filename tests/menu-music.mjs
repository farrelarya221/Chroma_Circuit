import { chromium } from "@playwright/test";
import { preview } from "vite";
const server = await preview({
  preview: { host: "127.0.0.1", port: 5328, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  await page.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (target, ...args) {
      if (target instanceof AudioDestinationNode) {
        if (!window.meter) {
          window.meter = this.context.createAnalyser();
          connect.call(window.meter, target);
        }
        return connect.call(this, window.meter);
      }
      return connect.call(this, target, ...args);
    };
  });
  await page.goto("http://127.0.0.1:5328");
  await page.locator("#enter").waitFor();
  await page.keyboard.press("k");
  const sound = () =>
    page.waitForFunction(() => {
      if (!window.meter) return false;
      const data = new Float32Array(2048);
      window.meter.getFloatTimeDomainData(data);
      return data.some((x) => Math.abs(x) > 0.004);
    });
  await sound();
  await page.keyboard.press("Escape");
  await page.locator("#enter").waitFor();
  await page.waitForTimeout(1200);
  await sound();
  await page.locator("#enter").click();
  await page.locator("#mute").click();
  await page.waitForTimeout(1400);
  const silence = await page.evaluate(() => {
    const a = new Float32Array(2048);
    window.meter.getFloatTimeDomainData(a);
    return a.every((x) => Math.abs(x) < 0.0001);
  });
  if (!silence) throw Error("mute");
  await page.locator("#mute").click();
  await sound();
  await page.locator("#start").click();
  await page.locator("#go").click();
  await page.waitForTimeout(2100);
  await sound();
  await page.keyboard.press("Escape");
  await page.locator("#resume").waitFor();
  await page.waitForFunction(() => window.meter.context.state === "suspended");
  await page.locator("#resume").click();
  await sound();
  console.log(
    "Verified output waveform in lobby, title and arena, mute, pause and resume",
  );
} finally {
  await browser.close();
  await server.close();
}
