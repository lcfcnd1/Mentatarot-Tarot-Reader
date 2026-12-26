import type { Env } from "./env";
import { mercadoPagoMockEnabled } from "./env";

export interface MpPreferenceResult {
  preferenceId: string;
  initPoint: string;
}

export async function createCheckoutPreference(
  env: Env,
  opts: {
    orderId: string;
    title: string;
    priceArs: number;
    payerEmail: string;
  },
): Promise<MpPreferenceResult> {
  if (mercadoPagoMockEnabled(env)) {
    const base = env.APP_URL.replace(/\/$/, "");
    return {
      preferenceId: `mock-pref-${opts.orderId}`,
      initPoint: `${base}/pago/mock?order=${opts.orderId}`,
    };
  }

  const token = env.MERCADOPAGO_ACCESS_TOKEN;
  if (!token) throw new Error("Mercado Pago no configurado");

  const base = env.APP_URL.replace(/\/$/, "");
  const body = {
    items: [
      {
        title: opts.title,
        quantity: 1,
        currency_id: "ARS",
        unit_price: opts.priceArs,
      },
    ],
    payer: { email: opts.payerEmail },
    external_reference: opts.orderId,
    notification_url: `${base}/api/webhooks/mercadopago`,
    back_urls: {
      success: `${base}/pago/estado?order=${opts.orderId}`,
      failure: `${base}/pago/estado?order=${opts.orderId}&resultado=fallido`,
      pending: `${base}/pago/estado?order=${opts.orderId}`,
    },
    auto_return: "approved",
  };

  const res = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Error al crear preferencia MP: ${res.status} ${err}`);
  }

  const data = (await res.json()) as {
    id: string;
    init_point: string;
    sandbox_init_point?: string;
  };

  return {
    preferenceId: data.id,
    initPoint: data.init_point || data.sandbox_init_point || "",
  };
}

export async function fetchMercadoPagoPayment(
  env: Env,
  paymentId: string,
): Promise<{
  id: string;
  status: string;
  external_reference: string;
  transaction_amount: number;
}> {
  if (mercadoPagoMockEnabled(env)) {
    throw new Error("fetchMercadoPagoPayment no aplica en modo mock");
  }
  const token = env.MERCADOPAGO_ACCESS_TOKEN!;
  const res = await fetch(
    `https://api.mercadopago.com/v1/payments/${paymentId}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  if (!res.ok) throw new Error(`MP payment fetch failed: ${res.status}`);
  return res.json();
}

export async function verifyMpWebhookSignatureAsync(
  env: Env,
  headers: Headers,
  dataId: string,
): Promise<boolean> {
  const secret = env.MERCADOPAGO_WEBHOOK_SECRET;
  if (!secret) return true;

  const xSignature = headers.get("x-signature");
  const xRequestId = headers.get("x-request-id");
  if (!xSignature || !xRequestId) return false;

  const parts: Record<string, string> = {};
  for (const p of xSignature.split(",")) {
    const eq = p.indexOf("=");
    if (eq > 0) parts[p.slice(0, eq).trim()] = p.slice(eq + 1).trim();
  }

  const ts = parts.ts;
  const hash = parts.v1;
  if (!ts || !hash) return false;

  const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(manifest));
  const computed = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  if (computed.length !== hash.length) return false;
  let diff = 0;
  for (let i = 0; i < computed.length; i++) {
    diff |= computed.charCodeAt(i) ^ hash.charCodeAt(i);
  }
  return diff === 0;
}