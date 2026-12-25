import { createMiddleware } from "hono/factory";
import type { Env } from "./env";
import {
  getSessionIdFromCookieHeader,
  parseSessionToken,
} from "./auth/session";
import type { UserRow } from "./db/types";
import { isAdminUser } from "./auth/admin";

export type AppVariables = {
  user: UserRow | null;
  sessionId: string | null;
};

export const authMiddleware = createMiddleware<{
  Bindings: Env;
  Variables: AppVariables;
}>(async (c, next) => {
  const cookieRaw = c.req.header("Cookie");
  const token = getSessionIdFromCookieHeader(cookieRaw);
  let user: UserRow | null = null;
  let sessionId: string | null = null;

  if (token) {
    sessionId = await parseSessionToken(token, c.env.SESSION_SECRET);
    if (sessionId) {
      const session = await c.env.DB.prepare(
        "SELECT user_id, expires_at FROM sessions WHERE id = ?",
      )
        .bind(sessionId)
        .first<{ user_id: string; expires_at: string }>();

      if (session && new Date(session.expires_at) > new Date()) {
        user =
          (await c.env.DB.prepare("SELECT * FROM users WHERE id = ?")
            .bind(session.user_id)
            .first<UserRow>()) ?? null;
      }
    }
  }

  c.set("user", user);
  c.set("sessionId", sessionId);
  await next();
});

export function requireUser(c: {
  get: (k: "user") => UserRow | null;
  json: (body: unknown, status?: number) => Response;
}): UserRow | Response {
  const user = c.get("user");
  if (!user) {
    return c.json({ error: "Tenés que iniciar sesión." }, 401);
  }
  return user;
}

export function requireAdmin(
  c: {
    get: (k: "user") => UserRow | null;
    env: Env;
    json: (body: unknown, status?: number) => Response;
  },
): UserRow | Response {
  const user = c.get("user");
  if (!user) return c.json({ error: "Acceso denegado." }, 401);
  if (!isAdminUser(user, c.env)) {
    return c.json({ error: "No tenés permisos de administración." }, 403);
  }
  return user;
}