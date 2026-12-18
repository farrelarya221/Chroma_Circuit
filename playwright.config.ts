import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 90000,
  use: {
    browserName:
      process.env.BROWSER_CHANNEL === "firefox" ? "firefox" : "chromium",
    channel:
      process.env.BROWSER_CHANNEL === "firefox"
        ? undefined
        : process.env.BROWSER_CHANNEL || "chrome",
    launchOptions: {
      args:
        process.env.BROWSER_CHANNEL === "firefox"
          ? []
          : ["--enable-unsafe-swiftshader"],
    },
    baseURL: "http://127.0.0.1:5183",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 5183 --strictPort",
    url: "http://127.0.0.1:5183",
  },
});
