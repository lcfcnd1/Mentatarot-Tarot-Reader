import type { Env } from "../env";
import type { UserRow } from "../db/types";

export function parseAdminEmails(env: Env): Set<string> {
  const raw = env.ADMIN_EMAILS ?? "";
  return new Set(
    raw
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isAdminUser(user: UserRow, env: Env): boolean {
  if (user.role === "admin") return true;
  return parseAdminEmails(env).has(user.email.toLowerCase());
}