import { env, fetchMock, SELF } from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import { createSessionToken, sessionExpiresAt } from "../worker/auth/session";
import { resetTestSchema } from "./d1-setup";

describe("Admin lectura de prueba", () => {
  let adminCookie: string;
  let userCookie: string;

  async function jsonFetch(
    path: string,
    opts: { method?: string; body?: unknown; cookie?: string } = {},
  ) {
    const res = await SELF.fetch(`http://localhost/api/${path}`, {
      method: opts.method ?? "GET",
      headers: {
        Cookie: opts.cookie ?? adminCookie,
        "Content-Type": "application/json",
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    const payload = await res.json().catch(() => ({}));
    return { status: res.status, payload };
  }

  beforeAll(async () => {
    fetchMock.activate();
    fetchMock.disableNetConnect();
    await resetTestSchema(env.DB);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO users(id,email) VALUES ('admin','admin@test.com')"),
      env.DB.prepare("INSERT INTO users(id,email) VALUES ('u','other@test.com')"),
      env.DB.prepare("INSERT INTO sessions(id,user_id,expires_at) VALUES ('sa','admin',?)").bind(
        sessionExpiresAt(),
      ),
      env.DB.prepare("INSERT INTO sessions(id,user_id,expires_at) VALUES ('su','u',?)").bind(
        sessionExpiresAt(),
      ),
      env.DB.prepare(
        `INSERT INTO reading_types(id,slug,name,description,price_ars,card_count,prompt_template,active)
         VALUES ('t','t','Prueba admin','Detalle',100,1,'Guía de prueba',1)`,
      ),
      env.DB.prepare(
        `INSERT INTO form_fields(id,reading_type_id,field_type,label,required,sort_order)
         VALUES ('f1','t','text','Tu nombre',1,0)`,
      ),
    ]);
    adminCookie =
      "mentatarot_session=" +
      encodeURIComponent(await createSessionToken("sa", env.SESSION_SECRET));
    userCookie =
      "mentatarot_session=" +
      encodeURIComponent(await createSessionToken("su", env.SESSION_SECRET));
  });

  it("deniega sin sesión (401) y sin permisos de admin (403)", async () => {
    const unauth = await jsonFetch("admin/test-reading", {
      method: "POST",
      body: { readingTypeId: "t", answers: { f1: "Ana" } },
      cookie: "",
    });
    expect(unauth.status).toBe(401);

    const forbidden = await jsonFetch("admin/test-reading", {
      method: "POST",
      body: { readingTypeId: "t", answers: { f1: "Ana" } },
      cookie: userCookie,
    });
    expect(forbidden.status).toBe(403);
  });

  it("valida lectura inexistente y campos obligatorios", async () => {
    expect(
      (await jsonFetch("admin/test-reading", {
        method: "POST",
        body: { readingTypeId: "no-existe", answers: {} },
      })).status,
    ).toBe(404);

    const missingField = await jsonFetch("admin/test-reading", {
      method: "POST",
      body: { readingTypeId: "t", answers: {} },
    });
    expect(missingField.status).toBe(422);
    expect(missingField.payload).toMatchObject({ error: "Revisá el formulario." });
  });

  it("guarda en admin_test_readings, lista y borra sin tocar pedidos ni lecturas", async () => {
    const ordersBefore = await env.DB.prepare("SELECT count(*) as n FROM orders").first<{
      n: number;
    }>();
    const readingsBefore = await env.DB.prepare("SELECT count(*) as n FROM readings").first<{
      n: number;
    }>();

    const content = {
      titulo: "Luz",
      intro: "Inicio",
      cierre: "Fin",
      cartas: [
        {
          posicion: "Hoy",
          carta: "Sol",
          orientacion: "derecha",
          interpretacion: "Claridad",
        },
      ],
    };
    fetchMock
      .get("https://api.x.ai")
      .intercept({ path: "/v1/chat/completions", method: "POST" })
      .reply(200, { choices: [{ message: { content: JSON.stringify(content) } }] });

    const res = await jsonFetch("admin/test-reading", {
      method: "POST",
      body: { readingTypeId: "t", answers: { f1: "Marta" } },
    });
    expect(res.status).toBe(200);
    const reading = res.payload as {
      reading: {
        id: string;
        cards: Array<{ name: string; orientation: string }>;
        content: typeof content;
        promptSnapshot: string;
        readingType: { id: string; name: string };
        generatedAt: string;
      };
    };
    expect(reading.reading.cards).toHaveLength(1);
    expect(reading.reading.content.titulo).toBe("Luz");
    expect(reading.reading.promptSnapshot).toBe("Guía de prueba");
    expect(reading.reading.readingType).toMatchObject({ id: "t", name: "Prueba admin" });

    const stored = await env.DB.prepare(
      "SELECT * FROM admin_test_readings WHERE id = ?",
    )
      .bind(reading.reading.id)
      .first<{
        reading_type_id: string;
        prompt_snapshot: string;
        answers_json: string;
        admin_email: string;
      }>();
    expect(stored?.reading_type_id).toBe("t");
    expect(stored?.prompt_snapshot).toBe("Guía de prueba");
    expect(JSON.parse(stored!.answers_json)).toEqual({ f1: "Marta" });
    expect(stored?.admin_email).toBe("admin@test.com");

    const list = await jsonFetch("admin/test-readings");
    expect(list.status).toBe(200);
    expect((list.payload as { tests: Array<{ id: string }> }).tests[0]?.id).toBe(
      reading.reading.id,
    );

    const filtered = await jsonFetch("admin/test-readings?readingTypeId=t");
    expect(
      (filtered.payload as { tests: unknown[] }).tests.every(
        (row) => (row as { reading_type_id: string }).reading_type_id === "t",
      ),
    ).toBe(true);

    const one = await jsonFetch(`admin/test-readings/${reading.reading.id}`);
    expect(one.status).toBe(200);
    expect((one.payload as { test: { promptSnapshot: string } }).test.promptSnapshot).toBe(
      "Guía de prueba",
    );

    expect((await jsonFetch(`admin/test-readings/${reading.reading.id}`, { method: "DELETE" })).status).toBe(200);
    expect(
      await env.DB.prepare("SELECT id FROM admin_test_readings WHERE id = ?")
        .bind(reading.reading.id)
        .first(),
    ).toBeNull();

    expect((await jsonFetch("admin/test-readings", { cookie: userCookie })).status).toBe(403);

    const ordersAfter = await env.DB.prepare("SELECT count(*) as n FROM orders").first<{
      n: number;
    }>();
    const readingsAfter = await env.DB.prepare("SELECT count(*) as n FROM readings").first<{
      n: number;
    }>();
    expect(ordersAfter?.n).toBe(ordersBefore?.n);
    expect(readingsAfter?.n).toBe(readingsBefore?.n);
  });
});