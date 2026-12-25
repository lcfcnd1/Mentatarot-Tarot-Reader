import type { Env } from "../worker/env";

declare module "cloudflare:test" {
  // ProvidedEnv incluye bindings de wrangler.jsonc en tests
  interface ProvidedEnv extends Env {
    MIGRATIONS: D1Migration[];
  }
}