import type { OrderRow } from "./db/types";

export const ORDER_STATUSES = [
  "pending",
  "paid",
  "generating",
  "completed",
  "failed",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

/** Aplica cambios de estado/rechazo manteniendo coherencia con paid_at y rejected. */
export function resolveOrderStatusPatch(
  order: Pick<OrderRow, "status" | "rejected" | "paid_at">,
  patch: { status?: string; rejected?: boolean },
): { status: OrderStatus; rejected: number; paid_at: string | null; generation_id: string | null } | { error: string } {
  if (patch.status !== undefined && !isOrderStatus(patch.status)) {
    return { error: "Estado inválido." };
  }

  let status: OrderStatus = (patch.status ?? order.status) as OrderStatus;
  let rejected =
    patch.rejected !== undefined ? (patch.rejected ? 1 : 0) : order.rejected;
  let paid_at = order.paid_at;
  let generation_id: string | null = null;

  if (rejected) {
    if (status !== "pending") {
      return { error: "Un pedido rechazado tiene que estar pendiente de pago." };
    }
    return { status: "pending", rejected: 1, paid_at: null, generation_id: null };
  }

  if (status === "pending") {
    return { status, rejected: 0, paid_at: null, generation_id: null };
  }

  rejected = 0;
  if (status !== "generating") {
    generation_id = null;
  }

  return { status, rejected, paid_at, generation_id };
}

export function publicUser(user: { id: string; email: string; name: string | null }) {
  return { id: user.id, email: user.email, name: user.name };
}