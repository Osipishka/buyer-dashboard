import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

const baseURL = process.env.TEST_URL ?? "http://127.0.0.1:3178";
const chrome = existsSync(
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
);

export default defineConfig({
  testDir: "./tests",
  use: { baseURL, channel: chrome ? "chrome" : undefined },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { viewport: { width: 360, height: 800 } } },
  ],
  webServer: process.env.TEST_URL
    ? undefined
    : {
        command: "pnpm start --hostname 127.0.0.1 --port 3178",
        url: baseURL,
      },
});
