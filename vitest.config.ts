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
    hookTimeout: 30000,
    testTimeout: 30000,
    include: [
      "tests/admin-auth.test.ts",
      "tests/admin-orders.test.ts",
      "tests/admin-test-reading.test.ts",
      "tests/order-payment.test.ts",
      "tests/generation-failure.test.ts",
    ],
    poolOptions: {
      workers: {
        main: "./worker/index.ts",

        miniflare: {
          compatibilityDate: "2025-12-25",
          d1Databases: ["DB"],
          bindings: {
            SESSION_SECRET: "test-session-secret-min-32-characters",
            APP_URL: "http://localhost:8787",
            ADMIN_EMAILS: "admin@test.com",
            MERCADOPAGO_MOCK: "true",
            XAI_API_KEY: "test",
            XAI_MODEL: "grok-4.20-0309-non-reasoning",
          },
        },
      },
    },
  },
});