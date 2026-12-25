import { describe, expect, it } from "vitest";
import { verifyMpWebhookSignatureAsync } from "../worker/mercadopago";

describe("Mercado Pago webhook signature", () => {
  it("acepta cuando no hay secreto configurado", async () => {
    const ok = await verifyMpWebhookSignatureAsync(
      { MERCADOPAGO_WEBHOOK_SECRET: undefined } as never,
      new Headers(),
      "123",
    );
    expect(ok).toBe(true);
  });

  it("rechaza firma incorrecta", async () => {
    const headers = new Headers({
      "x-signature": "ts=1700000000,v1=deadbeef",
      "x-request-id": "req-1",
    });
    const ok = await verifyMpWebhookSignatureAsync(
      { MERCADOPAGO_WEBHOOK_SECRET: "test-secret" } as never,
      headers,
      "123",
    );
    expect(ok).toBe(false);
  });
});