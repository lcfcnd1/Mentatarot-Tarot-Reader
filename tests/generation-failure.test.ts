import { env, fetchMock, SELF } from "cloudflare:test";
import { beforeAll, describe, expect, it } from "vitest";
import { createSessionToken, sessionExpiresAt } from "../worker/auth/session";
import { resetTestSchema } from "./d1-setup";

describe("Recuperar compras", () => {
  let cookie: string;
  const request = async (path: string, method = "GET", body?: unknown) =>
  {
    const response = await SELF.fetch("http://localhost/api/" + path, {
      headers: { Cookie: cookie, "Content-Type": "application/json" },
      method, body: JSON.stringify(body),
    });
    const payload = await response.json();
    return {status: response.status, json: <T = unknown>() => payload as T};
  };

  beforeAll(async () => {
    fetchMock.activate();
    fetchMock.disableNetConnect();
    await resetTestSchema(env.DB);
    await env.DB.batch([
      env.DB.prepare("INSERT INTO users(id,email) VALUES ('u','admin@test.com')"),
      env.DB.prepare("INSERT INTO sessions(id,user_id,expires_at) VALUES ('s','u',?)").bind(sessionExpiresAt()),
      env.DB.prepare(`INSERT INTO reading_types(id,slug,name,description,price_ars,card_count,prompt_template)
        VALUES ('t','t','Original','Detalle',500,1,'Guia')`),
    ]);
    cookie = "mentatarot_session=" + encodeURIComponent(await createSessionToken("s",env.SESSION_SECRET));
  });

  async function purchase() {
    const res = await request("orders","POST",{ readingTypeId:"t", answers:{} });
    const { orderId } = await res.json<{orderId:string}>();
    expect((await request("orders/"+orderId+"/mock-pay","POST")).status).toBe(200);
    return orderId;
  }

  it("permite reintentar un pago tras un fallo del servicio", async () => {
    const id = await purchase();
    fetchMock.get("https://api.x.ai").intercept({ path:"/v1/chat/completions", method:"POST" }).reply(503,"error");
    expect((await request("orders/"+id+"/generate","POST")).status).toBe(503);
    expect(await (await request("orders")).json()).toMatchObject({ orders:[{id,status:"failed"}] });
    expect(await (await request("admin/stats")).json()).toMatchObject({sales:1,revenue:500,failed:1});
  });

  it("recupera un intento vencido y conserva la compra ante solicitudes simultaneas", async () => {
    const id = await purchase();
    await env.DB.prepare("UPDATE reading_types SET name='Cambio', card_count=2").run();
    await env.DB.prepare("UPDATE orders SET status='generating', updated_at=datetime('now','-3 minutes')").run();
    const content = {titulo:"Sol", intro:"Inicio", cierre:"Fin", cartas:[
      {posicion:"Hoy", carta:"Sol", orientacion:"derecha", interpretacion:"Luz"},
    ]};
    fetchMock.get("https://api.x.ai").intercept({ path:"/v1/chat/completions", method:"POST" })
      .reply(200,{choices:[{message:{content:JSON.stringify(content)}}]}).delay(100);
    const generate = () => request("orders/"+id+"/generate","POST");
    const results = await Promise.all([generate(),generate()]);
    expect(results.map(r=>r.status).sort()).toEqual([200,409]);
    const { reading } = await (await generate()).json<{reading:{id:string}}>();
    expect((await request("readings/"+reading.id+"/favorite","PUT",{favorite:true})).status).toBe(200);
    expect(await (await request("readings")).json()).toMatchObject({readings:[{reading_name:"Original",favorite:1}]});
    expect(await (await request("orders")).json()).toEqual({orders:[]});
  });
});
