import { Hono } from "hono";
import type { Env } from "./env";
import {
  authMiddleware,
  requireAdmin,
  requireUser,
  type AppVariables,
} from "./middleware";
import { hashPassword, verifyPassword } from "./auth/password";
import {
  buildSessionCookie,
  clearSessionCookie,
  createSessionToken,
  sessionExpiresAt,
} from "./auth/session";
import { isProduction, googleAuthEnabled, corsOrigins, mercadoPagoMockEnabled } from "./env";
import type {
  FormFieldRow,
  OrderRow,
  ReadingTypeRow,
  UserRow,
} from "./db/types";
import {
  validateAnswers,
  type FormFieldConfig,
} from "@shared/form-validation";
import {
  createCheckoutPreference,
  fetchMercadoPagoPayment,
  verifyMpWebhookSignatureAsync,
} from "./mercadopago";
import {
  cryptoRandomBytes,
  drawSpread,

} from "@shared/rider-waite";
import { generateReading } from "./xai";
import { isAdminUser } from "./auth/admin";
import { markOrderPaid } from "./order-payment";
import { publicUser, resolveOrderStatusPatch } from "./admin-orders";
import { parseReadingContent } from "@shared/reading-content";

const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();

function jsonErr(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

function mapFields(rows: FormFieldRow[]): FormFieldConfig[] {
  return rows.map((r) => ({
    id: r.id,
    field_type: r.field_type,
    label: r.label,
    placeholder: r.placeholder,
    required: Boolean(r.required),
    options: r.options_json ? (JSON.parse(r.options_json) as string[]) : null,
    sort_order: r.sort_order,
  }));
}

async function createUserSession(
  env: Env,
  userId: string,
): Promise<string> {
  const sessionId = crypto.randomUUID();
  await env.DB.prepare(
    "INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)",
  )
    .bind(sessionId, userId, sessionExpiresAt())
    .run();
  return createSessionToken(sessionId, env.SESSION_SECRET);
}

app.use("/api/*", authMiddleware);

app.get("/api/health", (c) => c.json({ ok: true }));

app.get("/api/config/public", (c) =>
  c.json({
    googleAuth: googleAuthEnabled(c.env),
    appUrl: c.env.APP_URL,
  }),
);

app.get("/api/auth/me", (c) => {
  const user = c.get("user");
  if (!user) return c.json({ user: null });
  return c.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      isAdmin: isAdminUser(user, c.env),
    },
  });
});

app.post("/api/auth/register", async (c) => {
  const body = (await c.req.json()) as {
    email?: string;
    password?: string;
    name?: string;
  };
  const email = body.email?.trim().toLowerCase();
  const password = body.password ?? "";
  const name = body.name?.trim() || null;

  if (!email || !email.includes("@")) {
    return jsonErr("Ingresá un email válido.");
  }
  if (password.length < 8) {
    return jsonErr("La contraseña tiene que tener al menos 8 caracteres.");
  }

  const existing = await c.env.DB.prepare(
    "SELECT id FROM users WHERE email = ?",
  )
    .bind(email)
    .first();
  if (existing) return jsonErr("Ese email ya está registrado.", 409);

  const id = crypto.randomUUID();
  const password_hash = await hashPassword(password);
  await c.env.DB.prepare(
    "INSERT INTO users (id, email, password_hash, name) VALUES (?, ?, ?, ?)",
  )
    .bind(id, email, password_hash, name)
    .run();

  const token = await createUserSession(c.env, id);
  const secure = isProduction(c.env);
  return new Response(JSON.stringify({ ok: true }), {
    status: 201,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": buildSessionCookie(token, secure),
    },
  });
});

app.post("/api/auth/login", async (c) => {
  const body = (await c.req.json()) as { email?: string; password?: string };
  const email = body.email?.trim().toLowerCase();
  const password = body.password ?? "";
  if (!email || !password) return jsonErr("Completá email y contraseña.");

  const user = await c.env.DB.prepare("SELECT * FROM users WHERE email = ?")
    .bind(email)
    .first<UserRow>();
  if (!user?.password_hash) return jsonErr("Credenciales incorrectas.", 401);

  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) return jsonErr("Credenciales incorrectas.", 401);

  const token = await createUserSession(c.env, user.id);
  const secure = isProduction(c.env);
  return new Response(JSON.stringify({ ok: true }), {
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": buildSessionCookie(token, secure),
    },
  });
});

app.post("/api/auth/logout", async (c) => {
  const sessionId = c.get("sessionId");
  if (sessionId) {
    await c.env.DB.prepare("DELETE FROM sessions WHERE id = ?")
      .bind(sessionId)
      .run();
  }
  const secure = isProduction(c.env);
  return new Response(JSON.stringify({ ok: true }), {
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": clearSessionCookie(secure),
    },
  });
});

app.get("/api/auth/google", (c) => {
  if (!googleAuthEnabled(c.env)) {
    return jsonErr("Google no está disponible.", 503);
  }
  const base = c.env.APP_URL.replace(/\/$/, "");
  const redirectUri = `${base}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: c.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "online",
    prompt: "select_account",
  });
  return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});

app.get("/api/auth/google/callback", async (c) => {
  if (!googleAuthEnabled(c.env)) {
    return c.redirect("/login?error=google");
  }
  const code = c.req.query("code");
  if (!code) return c.redirect("/login?error=google");

  const base = c.env.APP_URL.replace(/\/$/, "");
  const redirectUri = `${base}/api/auth/google/callback`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: c.env.GOOGLE_CLIENT_ID!,
      client_secret: c.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) return c.redirect("/login?error=google");
  const tokens = (await tokenRes.json()) as { access_token?: string };
  if (!tokens.access_token) return c.redirect("/login?error=google");

  const profileRes = await fetch(
    "https://www.googleapis.com/oauth2/v2/userinfo",
    {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    },
  );
  if (!profileRes.ok) return c.redirect("/login?error=google");
  const profile = (await profileRes.json()) as {
    id?: string;
    email?: string;
    name?: string;
  };
  if (!profile.id || !profile.email) return c.redirect("/login?error=google");

  const email = profile.email.toLowerCase();
  let user = await c.env.DB.prepare(
    "SELECT * FROM users WHERE google_sub = ? OR email = ?",
  )
    .bind(profile.id, email)
    .first<UserRow>();

  if (!user) {
    const id = crypto.randomUUID();
    await c.env.DB.prepare(
      "INSERT INTO users (id, email, name, google_sub) VALUES (?, ?, ?, ?)",
    )
      .bind(id, email, profile.name ?? null, profile.id)
      .run();
    user = await c.env.DB.prepare("SELECT * FROM users WHERE id = ?")
      .bind(id)
      .first<UserRow>();
  } else if (!user.google_sub) {
    await c.env.DB.prepare("UPDATE users SET google_sub = ? WHERE id = ?")
      .bind(profile.id, user.id)
      .run();
  }

  const token = await createUserSession(c.env, user!.id);
  const secure = isProduction(c.env);
  return new Response(null, {
    status: 302,
    headers: {
      Location: "/lecturas",
      "Set-Cookie": buildSessionCookie(token, secure),
    },
  });
});

app.get("/api/reading-types", async (c) => {
  const rows = await c.env.DB.prepare(
    "SELECT id, slug, name, description, price_ars, card_count FROM reading_types WHERE archived = 0 AND active = 1 ORDER BY sort_order",
  ).all<Pick<ReadingTypeRow, "id" | "slug" | "name" | "description" | "price_ars" | "card_count">>();
  return c.json({ types: rows.results ?? [] });
});

app.get("/api/reading-types/:id", async (c) => {
  const id = c.req.param("id");
  const rt = await c.env.DB.prepare(
    "SELECT id, slug, name, description, price_ars, card_count FROM reading_types WHERE id = ? AND archived = 0 AND active = 1",
  )
    .bind(id)
    .first();
  if (!rt) return jsonErr("Lectura no encontrada.", 404);

  const fields = await c.env.DB.prepare(
    "SELECT * FROM form_fields WHERE reading_type_id = ? ORDER BY sort_order",
  )
    .bind(id)
    .all<FormFieldRow>();

  return c.json({
    type: rt,
    fields: (fields.results ?? []).map((f) => ({
      id: f.id,
      field_type: f.field_type,
      label: f.label,
      placeholder: f.placeholder,
      required: Boolean(f.required),
      options: f.options_json ? JSON.parse(f.options_json) : null,
      sort_order: f.sort_order,
    })),
  });
});

app.post("/api/orders", async (c) => {
  const userOrRes = requireUser(c);
  if (userOrRes instanceof Response) return userOrRes;
  const user = userOrRes;

  const body = (await c.req.json()) as {
    readingTypeId?: string;
    answers?: Record<string, string>;
  };
  if (!body.readingTypeId) return jsonErr("Elegí un tipo de lectura.");

  const rt = await c.env.DB.prepare(
    "SELECT * FROM reading_types WHERE id = ? AND archived = 0 AND active = 1",
  )
    .bind(body.readingTypeId)
    .first<ReadingTypeRow>();
  if (!rt) return jsonErr("Lectura no disponible.", 404);

  const fieldRows = await c.env.DB.prepare(
    "SELECT * FROM form_fields WHERE reading_type_id = ? ORDER BY sort_order",
  )
    .bind(rt.id)
    .all<FormFieldRow>();

  const fields = mapFields(fieldRows.results ?? []);
  const answers = body.answers ?? {};
  const errors = validateAnswers(fields, answers);
  if (errors.length) {
    return c.json({ error: "Revisá el formulario.", fields: errors }, 422);
  }

  const orderId = crypto.randomUUID();
  const answersJson = JSON.stringify(answers);

  const { preferenceId, initPoint } = await createCheckoutPreference(c.env, {
    orderId,
    title: rt.name,
    priceArs: rt.price_ars,
    payerEmail: user.email,
  });

  await c.env.DB.prepare(
    `INSERT INTO orders (id, user_id, reading_type_id, status, price_ars, answers_json, mp_preference_id, snapshot)
     VALUES (?, ?, ?, 'pending', ?, ?, ?, ?)`,
  )
    .bind(orderId, user.id, rt.id, rt.price_ars, answersJson, preferenceId, JSON.stringify({
      id: rt.id, name: rt.name, card_count: rt.card_count, prompt_template: rt.prompt_template,
    }))
    .run();

  return c.json({ orderId, checkoutUrl: initPoint });
});

function visibleStatus(order: OrderRow) {
  if (order.status === "pending" && order.rejected) return "rejected";
  if (order.status === "generating" && Date.parse(order.updated_at.replace(" ", "T") + "Z") <= Date.now() - 120000) return "failed";
  return order.status;
}

app.get("/api/orders", async (c) => {
  const user = requireUser(c);
  if (user instanceof Response) return user;
  const rows = await c.env.DB.prepare(
    `SELECT id, created_at, updated_at, status, rejected, price_ars,
     json_extract(snapshot, '$.name') AS name FROM orders
     WHERE user_id = ? AND status != 'completed' ORDER BY created_at DESC`
  ).bind(user.id).all<OrderRow>();
  return c.json({ orders: rows.results.map(o => ({ ...o, status: visibleStatus(o) })) });
});

app.get("/api/orders/:id", async (c) => {
  const userOrRes = requireUser(c);
  if (userOrRes instanceof Response) return userOrRes;
  const user = userOrRes;

  const order = await c.env.DB.prepare("SELECT * FROM orders WHERE id = ?")
    .bind(c.req.param("id"))
    .first<OrderRow>();
  if (!order || order.user_id !== user.id) {
    return jsonErr("Pedido no encontrado.", 404);
  }

  const reading = await c.env.DB.prepare(
    "SELECT id FROM readings WHERE order_id = ?",
  )
    .bind(order.id)
    .first();

  return c.json({
    order: {
      id: order.id,
      status: visibleStatus(order),
      price_ars: order.price_ars,
      reading_id: reading?.id ?? null,
    },
  });
});

app.post("/api/orders/:id/mock-pay", async (c) => {
  if (!mercadoPagoMockEnabled(c.env)) {
    return jsonErr("No disponible.", 404);
  }
  const userOrRes = requireUser(c);
  if (userOrRes instanceof Response) return userOrRes;
  const user = userOrRes;

  const orderId = c.req.param("id");
  const order = await c.env.DB.prepare("SELECT * FROM orders WHERE id = ?")
    .bind(orderId)
    .first<OrderRow>();
  if (!order || order.user_id !== user.id) {
    return jsonErr("Pedido no encontrado.", 404);
  }

  const paymentId = `mock-pay-${orderId}`;
  await markOrderPaid(c.env, orderId, paymentId, order.price_ars);
  return c.json({ ok: true, status: "paid" });
});

app.post("/api/webhooks/mercadopago", async (c) => {
  const body = (await c.req.json()) as {
    type?: string;
    data?: { id?: string };
    action?: string;
  };

  const dataId = String(body.data?.id ?? "");
  if (!dataId) return c.json({ ok: true });

  // En modo mock no hay API de Mercado Pago que consultar: el pago simulado
  // usa el id `mock-pay-<orderId>`. Se procesa localmente y de forma idempotente.
  if (mercadoPagoMockEnabled(c.env)) {
    if (body.type !== "payment" && body.action !== "payment.updated") {
      return c.json({ ok: true });
    }
    if (!dataId.startsWith("mock-pay-")) return c.json({ ok: true });
    const mockOrderId = dataId.slice("mock-pay-".length);
    const mockOrder = await c.env.DB.prepare(
      "SELECT id, price_ars FROM orders WHERE id = ?",
    )
      .bind(mockOrderId)
      .first<{ id: string; price_ars: number }>();
    if (!mockOrder) return c.json({ ok: true });
    const result = await markOrderPaid(
      c.env,
      mockOrder.id,
      dataId,
      mockOrder.price_ars,
    );
    return c.json({ ok: true, result });
  }

  const valid = await verifyMpWebhookSignatureAsync(c.env, c.req.raw.headers, dataId);
  if (!valid) return jsonErr("Firma inválida.", 401);

  if (body.type !== "payment" && body.action !== "payment.updated") {
    return c.json({ ok: true });
  }

  const payment = await fetchMercadoPagoPayment(c.env, dataId);
  if (payment.status === "rejected" || payment.status === "cancelled") {
    await c.env.DB.prepare("UPDATE orders SET rejected = 1 WHERE id = ? AND status = 'pending'")
      .bind(payment.external_reference).run();
  }
  if (payment.status !== "approved") return c.json({ ok: true });

  const orderId = payment.external_reference;
  await markOrderPaid(
    c.env,
    orderId,
    String(payment.id),
    payment.transaction_amount,
  );
  return c.json({ ok: true });
});

app.post("/api/orders/:id/generate", async (c) => {
  const userOrRes = requireUser(c);
  if (userOrRes instanceof Response) return userOrRes;
  const user = userOrRes;

  const orderId = c.req.param("id");
  const order = await c.env.DB.prepare("SELECT * FROM orders WHERE id = ?")
    .bind(orderId)
    .first<OrderRow>();
  if (!order || order.user_id !== user.id) {
    return jsonErr("Pedido no encontrado.", 404);
  }

  if (visibleStatus(order) === "generating") return jsonErr("Tu lectura está en proceso.", 409);
  if (order.status !== "paid" && visibleStatus(order) !== "failed") {
    if (order.status === "completed") {
      const existing = await c.env.DB.prepare(
        "SELECT id, cards_json, content_json FROM readings WHERE order_id = ?",
      )
        .bind(orderId)
        .first<{ id: string; cards_json: string; content_json: string }>();
      if (existing) {
        return c.json({
          reading: {
            id: existing.id,
            cards: JSON.parse(existing.cards_json) as unknown,
            content: JSON.parse(existing.content_json) as unknown,
          },
        });
      }
    }
    return jsonErr("El pago todavía no se confirmó.", 402);
  }

  const attempt = crypto.randomUUID();
  const claim = await c.env.DB.prepare(
    `UPDATE orders SET status = 'generating', generation_id = ?, updated_at = datetime('now')
     WHERE id = ? AND answers_json = ? AND paid_at IS NOT NULL AND (status IN ('paid','failed')
       OR (status = 'generating' AND updated_at <= datetime('now','-2 minutes')))`,
  ).bind(attempt, orderId, order.answers_json).run();
  if (!claim.meta.changes) return jsonErr("Consultá el estado de tu lectura.", 409);

  try {
    const rt: ReadingTypeRow = JSON.parse(order.snapshot ?? "null");
    const answers = JSON.parse(order.answers_json) as Record<string, string>;
    const cards = drawSpread(rt.card_count, cryptoRandomBytes(512));
    const content = await generateReading(c.env, {
      promptTemplate: rt.prompt_template,
      answers,
      cards,
      readingName: rt.name,
    });

    const readingId = crypto.randomUUID();
    const [saved] = await c.env.DB.batch([
      c.env.DB.prepare(
        `INSERT INTO readings (id, order_id, user_id, reading_type_id, cards_json, content_json)
         SELECT ?, ?, ?, ?, ?, ? FROM orders WHERE id = ? AND generation_id = ?`,
      ).bind(
        readingId,
        orderId,
        user.id,
        rt.id,
        JSON.stringify(cards),
        JSON.stringify(content), orderId, attempt,
      ),
      c.env.DB.prepare(
        "UPDATE orders SET status = 'completed', generation_id = NULL, updated_at = datetime('now') WHERE id = ? AND generation_id = ?",
      ).bind(orderId, attempt),
    ]);

    if (!saved.meta.changes) return jsonErr("Consultá el estado de tu lectura.", 409);
    return c.json({ reading: { id: readingId, cards, content } });
  } catch {
    await c.env.DB.prepare(
      "UPDATE orders SET status = 'failed', generation_id = NULL, updated_at = datetime('now') WHERE id = ? AND generation_id = ?",
    )
      .bind(orderId, attempt)
      .run();
    return jsonErr(
      "No pudimos completar tu lectura. Podés intentar de nuevo sin volver a pagar.",
      503,
    );
  }
});

app.get("/api/readings", async (c) => {
  const userOrRes = requireUser(c);
  if (userOrRes instanceof Response) return userOrRes;
  const user = userOrRes;

  const rows = await c.env.DB.prepare(
    `SELECT r.id, r.favorite, r.created_at, r.order_id, json_extract(o.snapshot, '$.name') as reading_name
     FROM readings r
     JOIN orders o ON o.id = r.order_id
     WHERE r.user_id = ?
     ORDER BY r.favorite DESC, r.created_at DESC`,
  )
    .bind(user.id)
    .all();

  return c.json({ readings: rows.results ?? [] });
});

app.put("/api/readings/:id/favorite", async (c) => {
  const user = requireUser(c);
  if (user instanceof Response) return user;
  const { favorite } = await c.req.json();
  if (typeof favorite !== "boolean") return jsonErr("Valor inválido.");
  const result = await c.env.DB.prepare("UPDATE readings SET favorite = ? WHERE id = ? AND user_id = ?")
    .bind(Number(favorite), c.req.param("id"), user.id).run();
  return result.meta.changes ? c.json({ ok: true }) : jsonErr("Lectura no encontrada.", 404);
});

app.get("/api/readings/:id", async (c) => {
  const userOrRes = requireUser(c);
  if (userOrRes instanceof Response) return userOrRes;
  const user = userOrRes;

  const row = await c.env.DB.prepare(
    `SELECT r.*, json_extract(o.snapshot, '$.name') as reading_name FROM readings r
     JOIN orders o ON o.id = r.order_id
     WHERE r.id = ? AND r.user_id = ?`,
  )
    .bind(c.req.param("id"), user.id)
    .first<{ cards_json: string; content_json: string; reading_name: string }>();

  if (!row) return jsonErr("Lectura no encontrada.", 404);

  return c.json({
    reading: {
      id: c.req.param("id"),
      reading_name: row.reading_name,
      cards: JSON.parse(row.cards_json),
      content: JSON.parse(row.content_json),
    },
  });
});

/* ——— Admin ——— */

const admin = new Hono<{ Bindings: Env; Variables: AppVariables }>();
admin.use("*", authMiddleware);

admin.get("/stats", async (c) => {
  const user = requireAdmin(c);
  if (user instanceof Response) return user;
  const stats = await c.env.DB.prepare(`SELECT count(paid_at) sales,
    coalesce(sum(price_ars) FILTER (WHERE paid_at IS NOT NULL),0) revenue,
    count(*) FILTER (WHERE status = 'pending' AND rejected = 0) pending,
    count(*) FILTER (WHERE status = 'failed' OR (status = 'generating' AND updated_at <= datetime('now','-2 minutes'))) failed
    FROM orders`).first();
  return c.json(stats);
});

admin.get("/reading-types", async (c) => {
  const u = requireAdmin(c);
  if (u instanceof Response) return u;
  const rows = await c.env.DB.prepare(
    "SELECT * FROM reading_types WHERE archived = 0 ORDER BY sort_order",
  ).all<ReadingTypeRow>();
  return c.json({ types: rows.results ?? [] });
});

admin.post("/reading-types", async (c) => {
  const u = requireAdmin(c);
  if (u instanceof Response) return u;
  const body = (await c.req.json()) as Partial<ReadingTypeRow> & { slug?: string };
  const id = crypto.randomUUID();
  await c.env.DB.prepare(
    `INSERT INTO reading_types (id, slug, name, description, price_ars, card_count, prompt_template, active, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      body.slug || id,
      body.name,
      body.description,
      body.price_ars,
      body.card_count,
      body.prompt_template,
      body.active ?? 1,
      body.sort_order ?? 0,
    )
    .run();
  return c.json({ id }, 201);
});

admin.patch("/reading-types/:id", async (c) => {
  const u = requireAdmin(c);
  if (u instanceof Response) return u;
  const body = (await c.req.json()) as Record<string, unknown>;
  const id = c.req.param("id");
  const fields = [
    "slug",
    "name",
    "description",
    "price_ars",
    "card_count",
    "prompt_template",
    "active",
    "sort_order",
  ] as const;
  const sets: string[] = [];
  const vals: unknown[] = [];
  for (const f of fields) {
    if (body[f] !== undefined) {
      sets.push(`${f} = ?`);
      vals.push(body[f]);
    }
  }
  if (!sets.length) return jsonErr("Sin cambios.");
  sets.push("updated_at = datetime('now')");
  vals.push(id);
  await c.env.DB.prepare(
    `UPDATE reading_types SET ${sets.join(", ")} WHERE id = ?`,
  )
    .bind(...vals)
    .run();
  return c.json({ ok: true });
});

admin.delete("/reading-types/:id", async (c) => {
  const u = requireAdmin(c);
  if (u instanceof Response) return u;
  await c.env.DB.prepare("UPDATE reading_types SET active = 0 WHERE id = ?")
    .bind(c.req.param("id"))
    .run();
  return c.json({ ok: true });
});

admin.get("/reading-types/:id/fields", async (c) => {
  const u = requireAdmin(c);
  if (u instanceof Response) return u;
  const rows = await c.env.DB.prepare(
    "SELECT * FROM form_fields WHERE reading_type_id = ? ORDER BY sort_order",
  )
    .bind(c.req.param("id"))
    .all<FormFieldRow>();
  return c.json({ fields: rows.results ?? [] });
});

admin.post("/reading-types/:id/fields", async (c) => {
  const u = requireAdmin(c);
  if (u instanceof Response) return u;
  const body = (await c.req.json()) as Partial<FormFieldRow>;
  if (body.field_type === "select") return jsonErr("Usá texto, texto largo o fecha.");
  const id = crypto.randomUUID();
  const typeId = c.req.param("id");
  const max = await c.env.DB.prepare(
    "SELECT COALESCE(MAX(sort_order), -1) as m FROM form_fields WHERE reading_type_id = ?",
  )
    .bind(typeId)
    .first<{ m: number }>();
  await c.env.DB.prepare(
    `INSERT INTO form_fields (id, reading_type_id, field_type, label, placeholder, required, options_json, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      typeId,
      body.field_type,
      body.label,
      body.placeholder ?? null,
      body.required ?? 0,
      body.options_json ?? null,
      body.sort_order ?? (max?.m ?? 0) + 1,
    )
    .run();
  return c.json({ id }, 201);
});

admin.patch("/fields/:fieldId", async (c) => {
  const u = requireAdmin(c);
  if (u instanceof Response) return u;
  const body = (await c.req.json()) as Record<string, unknown>;
  if (body.field_type === "select") return jsonErr("Usá texto, texto largo o fecha.");
  const id = c.req.param("fieldId");
  const allowed = [
    "field_type",
    "label",
    "placeholder",
    "required",
    "options_json",
    "sort_order",
  ] as const;
  const sets: string[] = [];
  const vals: unknown[] = [];
  for (const f of allowed) {
    if (body[f] !== undefined) {
      sets.push(`${f} = ?`);
      vals.push(body[f]);
    }
  }
  if (!sets.length) return jsonErr("Sin cambios.");
  vals.push(id);
  await c.env.DB.prepare(`UPDATE form_fields SET ${sets.join(", ")} WHERE id = ?`)
    .bind(...vals)
    .run();
  return c.json({ ok: true });
});

admin.delete("/fields/:fieldId", async (c) => {
  const u = requireAdmin(c);
  if (u instanceof Response) return u;
  await c.env.DB.prepare("DELETE FROM form_fields WHERE id = ?")
    .bind(c.req.param("fieldId"))
    .run();
  return c.json({ ok: true });
});

admin.post("/fields/:fieldId/move", async (c) => {
  const u = requireAdmin(c);
  if (u instanceof Response) return u;
  const dir = ((await c.req.json()) as { direction?: string }).direction;
  const field = await c.env.DB.prepare("SELECT * FROM form_fields WHERE id = ?")
    .bind(c.req.param("fieldId"))
    .first<FormFieldRow>();
  if (!field) return jsonErr("Campo no encontrado.", 404);

  const swap = await c.env.DB.prepare(
    `SELECT * FROM form_fields WHERE reading_type_id = ? AND sort_order ${dir === "up" ? "<" : ">"} ?
     ORDER BY sort_order ${dir === "up" ? "DESC" : "ASC"} LIMIT 1`,
  )
    .bind(field.reading_type_id, field.sort_order)
    .first<FormFieldRow>();
  if (!swap) return c.json({ ok: true });

  await c.env.DB.batch([
    c.env.DB.prepare("UPDATE form_fields SET sort_order = ? WHERE id = ?").bind(
      swap.sort_order,
      field.id,
    ),
    c.env.DB.prepare("UPDATE form_fields SET sort_order = ? WHERE id = ?").bind(
      field.sort_order,
      swap.id,
    ),
  ]);
  return c.json({ ok: true });
});

admin.get("/orders", async (c) => {
  const u = requireAdmin(c);
  if (u instanceof Response) return u;

  const statusFilter = c.req.query("status")?.trim() ?? "";
  const readingTypeId = c.req.query("readingTypeId")?.trim() ?? "";
  const q = c.req.query("q")?.trim() ?? "";

  const conditions: string[] = ["1=1"];
  const binds: string[] = [];

  if (statusFilter === "rejected") {
    conditions.push("o.status = 'pending' AND o.rejected = 1");
  } else if (statusFilter) {
    conditions.push("o.status = ? AND o.rejected = 0");
    binds.push(statusFilter);
  }
  if (readingTypeId) {
    conditions.push("o.reading_type_id = ?");
    binds.push(readingTypeId);
  }
  if (q) {
    conditions.push("(o.id LIKE ? OR lower(u.email) LIKE ? OR lower(coalesce(u.name,'')) LIKE ?)");
    const like = `%${q.toLowerCase()}%`;
    binds.push(like, like, like);
  }

  const sql = `
    SELECT o.id, o.created_at, o.updated_at, o.status, o.rejected, o.price_ars,
      o.mp_payment_id, o.paid_at, o.reading_type_id,
      u.email AS customer_email, u.name AS customer_name,
      coalesce(json_extract(o.snapshot, '$.name'), rt.name) AS reading_type_name,
      r.id AS reading_id
    FROM orders o
    JOIN users u ON u.id = o.user_id
    LEFT JOIN reading_types rt ON rt.id = o.reading_type_id
    LEFT JOIN readings r ON r.order_id = o.id
    WHERE ${conditions.join(" AND ")}
    ORDER BY o.created_at DESC
    LIMIT 200`;

  const rows = await c.env.DB.prepare(sql)
    .bind(...binds)
    .all<OrderRow & {
      customer_email: string;
      customer_name: string | null;
      reading_type_name: string;
      reading_id: string | null;
    }>();

  const orders = (rows.results ?? []).map((o) => ({
    id: o.id,
    created_at: o.created_at,
    updated_at: o.updated_at,
    status: visibleStatus(o),
    price_ars: o.price_ars,
    mp_payment_id: o.mp_payment_id,
    paid_at: o.paid_at,
    reading_type_id: o.reading_type_id,
    reading_type_name: o.reading_type_name,
    customer_email: o.customer_email,
    customer_name: o.customer_name,
    has_reading: Boolean(o.reading_id),
    reading_id: o.reading_id,
  }));

  return c.json({ orders });
});

admin.get("/orders/:id", async (c) => {
  const u = requireAdmin(c);
  if (u instanceof Response) return u;
  const orderId = c.req.param("id");

  const order = await c.env.DB.prepare("SELECT * FROM orders WHERE id = ?")
    .bind(orderId)
    .first<OrderRow>();
  if (!order) return jsonErr("Pedido no encontrado.", 404);

  const customer = await c.env.DB.prepare(
    "SELECT id, email, name FROM users WHERE id = ?",
  )
    .bind(order.user_id)
    .first<{ id: string; email: string; name: string | null }>();
  if (!customer) return jsonErr("Cliente no encontrado.", 404);

  const fieldRows = await c.env.DB.prepare(
    "SELECT * FROM form_fields WHERE reading_type_id = ? ORDER BY sort_order",
  )
    .bind(order.reading_type_id)
    .all<FormFieldRow>();

  const reading = await c.env.DB.prepare("SELECT * FROM readings WHERE order_id = ?")
    .bind(orderId)
    .first<{ id: string; cards_json: string; content_json: string; created_at: string; favorite: number }>();

  const snapshot = order.snapshot ? JSON.parse(order.snapshot) : null;
  const answers = JSON.parse(order.answers_json) as Record<string, string>;

  return c.json({
    order: {
      id: order.id,
      status: visibleStatus(order),
      raw_status: order.status,
      rejected: Boolean(order.rejected),
      price_ars: order.price_ars,
      mp_preference_id: order.mp_preference_id,
      mp_payment_id: order.mp_payment_id,
      paid_at: order.paid_at,
      created_at: order.created_at,
      updated_at: order.updated_at,
      reading_type_id: order.reading_type_id,
      snapshot,
      answers,
    },
    customer: publicUser(customer),
    fields: mapFields(fieldRows.results ?? []),
    reading: reading
      ? {
          id: reading.id,
          created_at: reading.created_at,
          favorite: Boolean(reading.favorite),
          cards: JSON.parse(reading.cards_json),
          content: JSON.parse(reading.content_json),
        }
      : null,
  });
});

admin.patch("/orders/:id", async (c) => {
  const u = requireAdmin(c);
  if (u instanceof Response) return u;
  const orderId = c.req.param("id");
  const body = (await c.req.json()) as {
    status?: string;
    rejected?: boolean;
    answers?: Record<string, string>;
    reading?: { content?: unknown };
  };

  const order = await c.env.DB.prepare("SELECT * FROM orders WHERE id = ?")
    .bind(orderId)
    .first<OrderRow>();
  if (!order) return jsonErr("Pedido no encontrado.", 404);

  const existing = await c.env.DB.prepare("SELECT cards_json FROM readings WHERE order_id = ?")
    .bind(orderId)
    .first<{ cards_json: string }>();
  if (body.status === undefined && body.rejected === undefined &&
      body.answers === undefined && body.reading?.content === undefined) {
    return jsonErr("No hay cambios para guardar.");
  }
  if (visibleStatus(order) === "generating") {
    return jsonErr("Esperá a que termine la lectura antes de editar el pedido.", 409);
  }
  const resolved = resolveOrderStatusPatch(order, {
    status: body.status ?? visibleStatus(order),
    rejected: body.rejected,
  });
  if ("error" in resolved) return jsonErr(resolved.error, 422);
  if (resolved.status === "generating") return jsonErr("La generación se inicia desde la tirada.", 422);
  if ((resolved.status === "completed") !== Boolean(existing)) {
    return jsonErr(existing ? "Este pedido ya tiene una lectura." : "Falta generar la lectura para completar el pedido.", 422);
  }

  if (body.answers !== undefined) {
    const fieldRows = await c.env.DB.prepare(
      "SELECT * FROM form_fields WHERE reading_type_id = ? ORDER BY sort_order",
    )
      .bind(order.reading_type_id)
      .all<FormFieldRow>();
    const fields = mapFields(fieldRows.results ?? []);
    const errors = validateAnswers(fields, body.answers);
    if (errors.length) {
      return c.json({ error: "Revisá las respuestas del formulario.", fields: errors }, 422);
    }
  }

  const statements = [
    c.env.DB.prepare(
      `UPDATE orders SET status = ?, rejected = ?, updated_at = datetime('now'),
       paid_at = CASE WHEN ? = 'pending' THEN NULL ELSE COALESCE(paid_at, datetime('now')) END,
       generation_id = NULL, answers_json = ?
       WHERE id = ? AND status = ? AND rejected = ? AND generation_id IS ? AND answers_json = ?`,
    ).bind(resolved.status, resolved.rejected, resolved.status,
      body.answers === undefined ? order.answers_json : JSON.stringify(body.answers),
      orderId, order.status, order.rejected, order.generation_id, order.answers_json),
  ];

  if (body.reading?.content !== undefined) {
    if (!existing) return jsonErr("Todavía no hay lectura generada para este pedido.", 404);
    const cards = JSON.parse(existing.cards_json) as unknown[];
    let content;
    try {
      content = parseReadingContent(body.reading.content, cards.length);
    } catch (e) {
      return jsonErr(e instanceof Error ? e.message : "La lectura no es válida.", 422);
    }
    statements.push(
      c.env.DB.prepare("UPDATE readings SET content_json = ? WHERE order_id = ? AND changes() = 1")
        .bind(JSON.stringify(content), orderId),
    );
  }

  const [updated] = await c.env.DB.batch(statements);
  if (!updated.meta.changes) return jsonErr("El pedido cambió. Volvé a abrirlo.", 409);
  return c.json({ ok: true });
});

admin.post("/test-reading", async (c) => {
  const u = requireAdmin(c);
  if (u instanceof Response) return u;

  const body = (await c.req.json()) as {
    readingTypeId?: string;
    answers?: Record<string, string>;
  };
  if (!body.readingTypeId) return jsonErr("Elegí un tipo de lectura.");

  const rt = await c.env.DB.prepare("SELECT * FROM reading_types WHERE id = ?")
    .bind(body.readingTypeId)
    .first<ReadingTypeRow>();
  if (!rt) return jsonErr("Esa lectura no existe.", 404);

  const fieldRows = await c.env.DB.prepare(
    "SELECT * FROM form_fields WHERE reading_type_id = ? ORDER BY sort_order",
  )
    .bind(rt.id)
    .all<FormFieldRow>();

  const fields = mapFields(fieldRows.results ?? []);
  const answers = body.answers ?? {};
  const validationErrors = validateAnswers(fields, answers);
  if (validationErrors.length) {
    return c.json({ error: "Revisá el formulario.", fields: validationErrors }, 422);
  }

  try {
    const cards = drawSpread(rt.card_count, cryptoRandomBytes(512));
    const content = await generateReading(c.env, {
      promptTemplate: rt.prompt_template,
      answers,
      cards,
      readingName: rt.name,
    });

    const testId = crypto.randomUUID();
    const answersJson = JSON.stringify(answers);
    const createdAt = new Date().toISOString();
    await c.env.DB.prepare(
      `INSERT INTO admin_test_readings (
         id, admin_user_id, admin_email, reading_type_id, reading_type_name,
         prompt_snapshot, answers_json, cards_json, content_json, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        testId,
        u.id,
        u.email,
        rt.id,
        rt.name,
        rt.prompt_template,
        answersJson,
        JSON.stringify(cards),
        JSON.stringify(content),
        createdAt,
      )
      .run();

    return c.json({
      reading: {
        id: testId,
        cards,
        content,
        answers,
        promptSnapshot: rt.prompt_template,
        readingType: {
          id: rt.id,
          name: rt.name,
          description: rt.description,
          card_count: rt.card_count,
          active: Boolean(rt.active),
        },
        generatedAt: createdAt,
      },
    });
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "No pudimos generar la lectura de prueba.";
    return jsonErr(message, 503);
  }
});

admin.get("/test-readings", async (c) => {
  const u = requireAdmin(c);
  if (u instanceof Response) return u;

  const typeFilter = c.req.query("readingTypeId")?.trim();
  const sql = typeFilter
    ? `SELECT id, reading_type_id, reading_type_name, created_at
       FROM admin_test_readings WHERE reading_type_id = ?
       ORDER BY created_at DESC LIMIT 100`
    : `SELECT id, reading_type_id, reading_type_name, created_at
       FROM admin_test_readings ORDER BY created_at DESC LIMIT 100`;
  const rows = typeFilter
    ? await c.env.DB.prepare(sql).bind(typeFilter).all()
    : await c.env.DB.prepare(sql).all();

  return c.json({ tests: rows.results ?? [] });
});

admin.get("/test-readings/:id", async (c) => {
  const u = requireAdmin(c);
  if (u instanceof Response) return u;

  const row = await c.env.DB.prepare(
    `SELECT id, admin_email, reading_type_id, reading_type_name, prompt_snapshot,
            answers_json, cards_json, content_json, created_at
     FROM admin_test_readings WHERE id = ?`,
  )
    .bind(c.req.param("id"))
    .first<{
      id: string;
      admin_email: string;
      reading_type_id: string;
      reading_type_name: string;
      prompt_snapshot: string;
      answers_json: string;
      cards_json: string;
      content_json: string;
      created_at: string;
    }>();

  if (!row) return jsonErr("Prueba no encontrada.", 404);

  return c.json({
    test: {
      id: row.id,
      adminEmail: row.admin_email,
      readingTypeId: row.reading_type_id,
      readingTypeName: row.reading_type_name,
      promptSnapshot: row.prompt_snapshot,
      answers: JSON.parse(row.answers_json) as Record<string, string>,
      cards: JSON.parse(row.cards_json) as unknown,
      content: JSON.parse(row.content_json) as unknown,
      createdAt: row.created_at,
    },
  });
});

admin.delete("/test-readings/:id", async (c) => {
  const u = requireAdmin(c);
  if (u instanceof Response) return u;

  const result = await c.env.DB.prepare("DELETE FROM admin_test_readings WHERE id = ?")
    .bind(c.req.param("id"))
    .run();
  if (!result.meta.changes) return jsonErr("Prueba no encontrada.", 404);
  return c.json({ ok: true });
});

app.route("/api/admin", admin);

export { app as apiApp, corsOrigins };