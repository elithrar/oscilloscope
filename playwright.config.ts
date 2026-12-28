import { availableParallelism } from "node:os";
import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4285";
export default defineConfig({
  testDir: "./test",
  testMatch: "**/*.spec.ts",
  forbidOnly: true,
  workers: Math.min(6, Math.max(1, Math.floor(availableParallelism() / 2))),
  timeout: 60000,
  reporter: "list",
  use: {
    baseURL,
    actionTimeout: 8000,
    viewport: { width: 1240, height: 850 },
    reducedMotion: "reduce",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run build && npm run preview -- --host 127.0.0.1 --port 4285 --strictPort",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120000,
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" } },
    { name: "webkit", use: { browserName: "webkit" } },
    {
      name: "phone",
      use: {
        browserName: "webkit",
        viewport: { width: 375, height: 812 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
});
