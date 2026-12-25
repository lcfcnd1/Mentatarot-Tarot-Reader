import type { Env } from "./env";
import type { OrderRow } from "./db/types";

/** Marca un pedido como pagado de forma idempotente (webhook MP). */
export async function markOrderPaid(
  env: Env,
  orderId: string,
  paymentId: string,
  amount: number,
): Promise<"ok" | "duplicate" | "invalid"> {
  const order = await env.DB.prepare("SELECT * FROM orders WHERE id = ?")
    .bind(orderId)
    .first<OrderRow>();
  if (!order) return "invalid";
  if (order.status === "paid" || order.status === "completed" || order.status === "generating") {
    return "duplicate";
  }
  if (order.price_ars !== amount) return "invalid";

  const existing = await env.DB.prepare(
    "SELECT mp_payment_id FROM webhook_events WHERE mp_payment_id = ?",
  )
    .bind(paymentId)
    .first();
  if (existing) return "duplicate";

  await env.DB.batch([
    env.DB.prepare(
      `UPDATE orders SET status = 'paid', mp_payment_id = ?, paid_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`,
    ).bind(paymentId, orderId),
    env.DB.prepare(
      "INSERT INTO webhook_events (mp_payment_id, order_id) VALUES (?, ?)",
    ).bind(paymentId, orderId),
  ]);
  return "ok";
}