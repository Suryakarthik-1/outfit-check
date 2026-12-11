import { defineConfig, devices } from "@playwright/test";

const url = "http://127.0.0.1:4314";

export default defineConfig({
  testDir: "./tests",
  use: { ...devices["Pixel 7"], baseURL: url },
  webServer: { command: "npm run dev -- --hostname 127.0.0.1 --port 4314", port: 4314, timeout: 60_000 },
});
