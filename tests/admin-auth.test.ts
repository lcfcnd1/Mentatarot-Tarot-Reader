import { env, SELF } from "cloudflare:test";
import { describe, expect, it, beforeAll } from "vitest";
import { resetTestSchema } from "./d1-setup";

describe("Admin API authorization", () => {
  beforeAll(async () => {
    await resetTestSchema(env.DB);
  });

  it("publica cinco formularios sin desplegables", async () => {
    const catalog = await SELF.fetch("http://localhost/api/reading-types");
    const { types } = await catalog.json<{ types: {id:string}[] }>();
    expect(types).toHaveLength(5);
    const person = ["text", "text", "date"];
    for (const type of types) {
      const res = await SELF.fetch("http://localhost/api/reading-types/" + type.id);
      const { fields } = await res.json<{fields: {field_type:string}[]}>();
      const expected = type.id === "lectura-general" ? person
        : type.id === "lectura-vincular" ? [...person, ...person, "textarea"]
        : [...person, "textarea"];
      expect(fields.map(f => f.field_type)).toEqual(expected);
    }
  });

  it("deniega acceso sin sesión", async () => {
    const res = await SELF.fetch("http://localhost/api/admin/reading-types");
    await res.text();
    expect(res.status).toBe(401);
  });
});