import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineWorkersConfig } from "@cloudflare/vitest-pool-workers/config";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineWorkersConfig({
  resolve: {
    alias: {
      "@shared": path.resolve(root, "shared"),
    },
  },
  test: {
    include: ["tests/admin-auth.test.ts", "tests/order-payment.test.ts"],
    poolOptions: {
      workers: {
        main: "./worker/index.ts",
        wrangler: { configPath: "./wrangler.jsonc" },
        miniflare: {
          bindings: {
            SESSION_SECRET: "test-session-secret-min-32-characters",
            APP_URL: "http://localhost:8787",
            ADMIN_EMAILS: "admin@test.com",
            MERCADOPAGO_MOCK: "true",
            XAI_MODEL: "grok-4-1-fast",
          },
        },
      },
    },
  },
});