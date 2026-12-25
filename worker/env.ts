export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  APP_URL: string;
  CORS_ORIGINS?: string;
  SESSION_SECRET: string;
  ADMIN_EMAILS?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  MERCADOPAGO_ACCESS_TOKEN?: string;
  MERCADOPAGO_WEBHOOK_SECRET?: string;
  MERCADOPAGO_MOCK?: string;
  XAI_API_KEY?: string;
  /** Base opcional del servicio de lectura (por defecto https://api.x.ai). Útil para pruebas locales. */
  XAI_BASE_URL?: string;
  XAI_MODEL?: string;
}

export function isProduction(env: Env): boolean {
  return (env.APP_URL ?? "").startsWith("https://");
}

export function mercadoPagoMockEnabled(env: Env): boolean {
  if (isProduction(env)) return false;
  return env.MERCADOPAGO_MOCK === "true";
}

export function googleAuthEnabled(env: Env): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

export function corsOrigins(env: Env): string[] {
  const base = [env.APP_URL.replace(/\/$/, "")];
  if (env.CORS_ORIGINS) {
    for (const o of env.CORS_ORIGINS.split(",")) {
      const t = o.trim();
      if (t) base.push(t);
    }
  }
  return [...new Set(base)];
}