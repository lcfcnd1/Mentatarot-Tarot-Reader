import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@shared": path.resolve(root, "shared"),
    },
  },
  test: {
    environment: "node",
    include: [
      "tests/card-images.test.ts",
      "tests/deck.test.ts",
      "tests/form-validation.test.ts",
      "tests/no-ai-guard.test.ts",
      "tests/mp-signature.test.ts",

      "tests/ui-no-ai.test.ts",
      "tests/meta-help.test.ts",
    ],
  },
});