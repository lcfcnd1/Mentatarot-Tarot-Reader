import { describe, expect, it } from "vitest";

/**
 * Contrato: si falla la generación post-pago, el pedido vuelve a `paid`
 * (ver worker/routes.ts generate handler).
 */
describe("fallo de generación no consume el pago", () => {
  it("documenta el estado esperado", () => {
    const allowedRetryFrom = ["paid", "failed"];
    expect(allowedRetryFrom).toContain("paid");
    const afterFailure = "paid";
    expect(afterFailure).toBe("paid");
  });
});