import { env, SELF } from "cloudflare:test";
import { describe, expect, it, beforeAll } from "vitest";
import { resetTestSchema } from "./d1-setup";

describe("Admin API authorization", () => {
  beforeAll(async () => {
    await resetTestSchema(env.DB);
  });

  it("deniega acceso sin sesión", async () => {
    const res = await SELF.fetch("http://localhost/api/admin/reading-types");
    expect(res.status).toBe(401);
  });
});