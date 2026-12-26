import { env, SELF } from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import { createSessionToken, sessionExpiresAt } from "../worker/auth/session";
import { resetTestSchema } from "./d1-setup";

describe("Admin pedidos", () => {
  let adminCookie: string;
  let userCookie: string;

  async function adminFetch(path: string, init?: RequestInit) {
    const res = await SELF.fetch(`http://localhost/api/admin/${path}`, {
      ...init,
      headers: {
        Cookie: adminCookie,
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });
    return res;
  }

  beforeAll(async () => {
    await resetTestSchema(env.DB);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO users(id,email) VALUES ('admin','admin@test.com')"),
      env.DB.prepare("INSERT INTO users(id,email) VALUES ('cliente','cliente@mail.com')"),
      env.DB.prepare("INSERT INTO sessions(id,user_id,expires_at) VALUES ('sa','admin',?)").bind(sessionExpiresAt()),
      env.DB.prepare("INSERT INTO sessions(id,user_id,expires_at) VALUES ('su','cliente',?)").bind(sessionExpiresAt()),
      env.DB.prepare(`INSERT INTO reading_types(id,slug,name,description,price_ars,card_count,prompt_template)
        VALUES ('t','t','Test','Desc',1000,1,'Guia')`),
      env.DB.prepare(
        `INSERT INTO form_fields(id,reading_type_id,field_type,label,required,sort_order)
         VALUES ('f1','t','text','Nombre',1,0)`,
      ),
      env.DB.prepare(
        `INSERT INTO orders(id,user_id,reading_type_id,status,price_ars,answers_json,snapshot,rejected)
         VALUES ('ord1','cliente','t','pending',1000,'{"f1":"Ana"}','{"name":"Test","card_count":1}',0)`,
      ),
    ]);
    adminCookie =
      "mentatarot_session=" +
      encodeURIComponent(await createSessionToken("sa", env.SESSION_SECRET));
    userCookie =
      "mentatarot_session=" +
      encodeURIComponent(await createSessionToken("su", env.SESSION_SECRET));
  });

  it("devuelve 401 sin sesión", async () => {
    const res = await SELF.fetch("http://localhost/api/admin/orders");
    expect(res.status).toBe(401);
  });

  it("devuelve 403 a usuario no admin", async () => {
    const res = await SELF.fetch("http://localhost/api/admin/orders", {
      headers: { Cookie: userCookie },
    });
    expect(res.status).toBe(403);
  });

  it("lista pedidos con datos del cliente", async () => {
    const res = await adminFetch("orders");
    expect(res.status).toBe(200);
    const { orders } = await res.json<{ orders: Array<{ id: string; customer_email: string }> }>();
    expect(orders).toHaveLength(1);
    expect(orders[0]).toMatchObject({
      id: "ord1",
      customer_email: "cliente@mail.com",
      has_reading: false,
    });
  });

  it("devuelve detalle completo", async () => {
    const res = await adminFetch("orders/ord1");
    expect(res.status).toBe(200);
    const data = await res.json<{
      order: { answers: Record<string, string> };
      customer: { email: string };
      reading: null;
    }>();
    expect(data.customer.email).toBe("cliente@mail.com");
    expect(data.order.answers.f1).toBe("Ana");
    expect(data.reading).toBeNull();
  });

  it("edita respuestas y lectura sin reabrir la compra", async () => {
    const content = {
      titulo: "Camino",
      intro: "Hoy miramos adentro.",
      cierre: "Confiá en tu paso.",
      cartas: [
        {
          posicion: "Presente",
          carta: "Estrella",
          orientacion: "derecha",
          interpretacion: "Claridad suave.",
        },
      ],
    };
    await env.DB.batch([
      env.DB.prepare("UPDATE orders SET status='completed', paid_at=datetime('now') WHERE id='ord1'"),
      env.DB.prepare(
        `INSERT INTO readings(id,order_id,user_id,reading_type_id,cards_json,content_json)
         VALUES ('r1','ord1','cliente','t','[{"name":"Estrella","orientation":"derecha"}]',?)`,
      ).bind(JSON.stringify(content)),
    ]);

    const patch = await adminFetch("orders/ord1", {
      method: "PATCH",
      body: JSON.stringify({
        status: "completed",
        answers: { f1: "María" },
        reading: {
          content: {
            ...content,
            titulo: "Nuevo camino",
          },
        },
      }),
    });
    expect(patch.status).toBe(200);

    const detail = await (await adminFetch("orders/ord1")).json<{
      order: { status: string; answers: Record<string, string> };
      reading: { content: { titulo: string } };
    }>();
    expect(detail.order.status).toBe("completed");
    expect(detail.order.answers.f1).toBe("María");
    expect(detail.reading.content.titulo).toBe("Nuevo camino");
  });

  it("editar un formulario abierto antes del pago conserva la confirmación", async () => {
    await env.DB.prepare("UPDATE orders SET status='paid', paid_at=datetime('now') WHERE id='ord1'").run();
    const res = await adminFetch("orders/ord1", {
      method: "PATCH", body: JSON.stringify({ answers: { f1: "María" } }),
    });
    expect(res.status).toBe(200);
    expect(await env.DB.prepare("SELECT status FROM orders WHERE id='ord1'").first("status")).toBe("paid");
  });

  it("impide simular una lectura en curso o terminada sin generarla", async () => {
    for (const status of ["generating", "completed"]) {
      const res = await adminFetch("orders/ord1", { method: "PATCH", body: JSON.stringify({ status }) });
      expect(res.status).toBe(422);
    }
  });

  it("conserva el intento activo al editar respuestas", async () => {
    await env.DB.prepare("UPDATE orders SET status='generating', generation_id='live', paid_at=datetime('now') WHERE id='ord1'").run();
    const res = await adminFetch("orders/ord1", {
      method: "PATCH", body: JSON.stringify({ answers: { f1: "Otro" } }),
    });
    expect(res.status).toBe(409);
    expect(await env.DB.prepare("SELECT generation_id FROM orders WHERE id='ord1'").first("generation_id")).toBe("live");
  });

  it("rechaza estados inválidos", async () => {
    const res = await adminFetch("orders/ord1", {
      method: "PATCH",
      body: JSON.stringify({ status: "cancelado" }),
    });
    expect(res.status).toBe(422);
  });
});