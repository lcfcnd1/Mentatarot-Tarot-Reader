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
  if (order.status !== "pending") return "duplicate";
  if (order.price_ars !== amount) return "invalid";

  const [result] = await env.DB.batch([
    env.DB.prepare(
      `UPDATE orders SET status = 'paid', mp_payment_id = ?, paid_at = datetime('now'),
       updated_at = datetime('now'), rejected = 0
       WHERE id = ? AND status = 'pending' AND NOT EXISTS
       (SELECT 1 FROM webhook_events WHERE mp_payment_id = ?)`,
    ).bind(paymentId, orderId, paymentId),
    env.DB.prepare(
      `INSERT OR IGNORE INTO webhook_events (mp_payment_id, order_id)
       SELECT mp_payment_id, id FROM orders WHERE id = ? AND mp_payment_id = ?`,
    ).bind(orderId, paymentId),
  ]);
  return result.meta.changes ? "ok" : "duplicate";
}
