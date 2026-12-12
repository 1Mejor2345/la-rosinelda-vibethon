import { randomUUID } from "node:crypto";
import { defineConfig } from "@playwright/test";

const port = Number(process.env.ROSI_TEST_PORT || 3278);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid ROSI_TEST_PORT");
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests",
  workers: 1, // The two roles share stock, offers and the invoice sequence.
  forbidOnly: Boolean(process.env.CI),
  timeout: 90_000,
  use: { baseURL, reducedMotion: "reduce", trace: "retain-on-failure" },
  webServer: {
    command: `npm run db:seed && npm run start -- --hostname 127.0.0.1 --port ${port}`,
    url: baseURL + "/login",
    reuseExistingServer: false,
    env: {
      TURSO_DATABASE_URL: `file:.next/verify-${randomUUID()}.db`,
      SESSION_SECRET: randomUUID(),
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});
