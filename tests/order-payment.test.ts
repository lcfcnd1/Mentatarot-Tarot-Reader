import { env } from "cloudflare:test";
import { describe, expect, it, beforeAll } from "vitest";
import { markOrderPaid } from "../worker/order-payment";
import { resetTestSchema } from "./d1-setup";

describe("markOrderPaid idempotencia", () => {
  beforeAll(async () => {
    await resetTestSchema(env.DB);
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO users (id, email, password_hash) VALUES ('u1', 'u@test.com', 'x')",
      ),
      env.DB.prepare(
        `INSERT INTO reading_types (id, slug, name, description, price_ars, card_count, prompt_template)
         VALUES ('rt1', 't', 'T', 'D', 1000, 3, 'guia')`,
      ),
      env.DB.prepare(
        `INSERT INTO orders (id, user_id, reading_type_id, status, price_ars, answers_json)
         VALUES ('ord1', 'u1', 'rt1', 'pending', 1000, '{}')`,
      ),
    ]);
  });

  it("un rechazo admite una confirmacion posterior sin duplicar pagos", async () => {
    await env.DB.prepare("UPDATE orders SET rejected=1").run();
    expect(await markOrderPaid(env, "ord1", "p", 1)).toBe("invalid");
    const results = await Promise.all(["a","b"].map(id => markOrderPaid(env,"ord1",id,1000)));
    expect(results.sort()).toEqual(["duplicate","ok"]);
    expect(await env.DB.prepare("SELECT status,rejected FROM orders").first()).toEqual({status:"paid",rejected:0});
  });

  it("paga una vez y duplica no cambia estado", async () => {
    const first = await markOrderPaid(env as never, "ord1", "pay-1", 1000);
    expect(first).toBe("ok");
    const second = await markOrderPaid(env as never, "ord1", "pay-1", 1000);
    expect(second).toBe("duplicate");
    const order = await env.DB.prepare(
      "SELECT status, mp_payment_id FROM orders WHERE id = 'ord1'",
    ).first<{ status: string; mp_payment_id: string }>();
    expect(order?.status).toBe("paid");
    expect(order?.mp_payment_id).toBe("pay-1");
  });
});