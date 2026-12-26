export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new ApiError(data.error || "Algo salió mal.", res.status);
  }
  return data;
}

export const api = {
  me: () =>
    request<{ user: { id: string; email: string; name: string | null; isAdmin: boolean } | null }>(
      "/api/auth/me",
    ),
  publicConfig: () =>
    request<{ googleAuth: boolean; appUrl: string }>("/api/config/public"),
  login: (email: string, password: string) =>
    request<{ ok: boolean }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (email: string, password: string, name?: string) =>
    request<{ ok: boolean }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, name }),
    }),
  logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
  readingTypes: () =>
    request<{
      types: Array<{
        id: string;
        slug: string;
        name: string;
        description: string;
        price_ars: number;
        card_count: number;
      }>;
    }>("/api/reading-types"),
  readingType: (id: string) =>
    request<{
      type: { id: string; name: string; price_ars: number; card_count: number };
      fields: Array<{
        id: string;
        field_type: string;
        label: string;
        placeholder: string | null;
        required: boolean;
        options: string[] | null;
      }>;
    }>(`/api/reading-types/${id}`),
  createOrder: (readingTypeId: string, answers: Record<string, string>) =>
    request<{ orderId: string; checkoutUrl: string }>("/api/orders", {
      method: "POST",
      body: JSON.stringify({ readingTypeId, answers }),
    }),
  orders: () => request<{ orders: Array<{ id: string; name: string; status: string; price_ars: number; created_at: string }> }>("/api/orders"),
  favorite: (id: string, favorite: boolean) => request(`/api/readings/${id}/favorite`, {
    method: "PUT", body: JSON.stringify({ favorite }),
  }),
  order: (id: string) =>
    request<{ order: { id: string; status: string; reading_id: string | null } }>(
      `/api/orders/${encodeURIComponent(id)}`, { signal: AbortSignal.timeout(10000) },
    ),
  mockPay: (id: string) =>
    request<{ ok: boolean }>(`/api/orders/${id}/mock-pay`, { method: "POST" }),
  generate: (orderId: string) =>
    request<{ reading: { id?: string; cards: unknown[]; content: unknown } }>(
      `/api/orders/${orderId}/generate`,
      { method: "POST" },
    ),
  readings: () =>
    request<{ readings: Array<{ id: string; favorite: number; reading_name: string; created_at: string }> }>(
      "/api/readings",
    ),
  reading: (id: string) =>
    request<{ reading: { cards: unknown[]; content: unknown; reading_name: string } }>(
      `/api/readings/${id}`,
    ),
  admin: {
    stats: () => request<{ sales: number; revenue: number; pending: number; failed: number }>("/api/admin/stats"),
    listTypes: () => request<{ types: unknown[] }>("/api/admin/reading-types"),
    patchType: (id: string, body: Record<string, unknown>) =>
      request<{ ok: boolean }>(`/api/admin/reading-types/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    createType: (body: Record<string, unknown>) =>
      request<{ id: string }>("/api/admin/reading-types", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    fields: (typeId: string) =>
      request<{ fields: unknown[] }>(`/api/admin/reading-types/${typeId}/fields`),
    createField: (typeId: string, body: Record<string, unknown>) =>
      request<{ id: string }>(`/api/admin/reading-types/${typeId}/fields`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    patchField: (fieldId: string, body: Record<string, unknown>) =>
      request<{ ok: boolean }>(`/api/admin/fields/${fieldId}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    moveField: (fieldId: string, direction: "up" | "down") =>
      request<{ ok: boolean }>(`/api/admin/fields/${fieldId}/move`, {
        method: "POST",
        body: JSON.stringify({ direction }),
      }),
    deleteField: (fieldId: string) =>
      request<{ ok: boolean }>(`/api/admin/fields/${fieldId}`, { method: "DELETE" }),
    listOrders: (params?: { status?: string; readingTypeId?: string; q?: string }) => {
      const qs = new URLSearchParams();
      if (params?.status) qs.set("status", params.status);
      if (params?.readingTypeId) qs.set("readingTypeId", params.readingTypeId);
      if (params?.q) qs.set("q", params.q);
      const query = qs.toString();
      return request<{ orders: unknown[] }>(
        `/api/admin/orders${query ? `?${query}` : ""}`,
      );
    },
    orderDetail: (id: string) =>
      request<{
        order: {
          id: string;
          status: string;
          raw_status: string;
          rejected: boolean;
          price_ars: number;
          mp_payment_id: string | null;
          paid_at: string | null;
          created_at: string;
          reading_type_id: string;
          snapshot: unknown;
          answers: Record<string, string>;
        };
        customer: { id: string; email: string; name: string | null };
        fields: Array<{
          id: string;
          field_type: string;
          label: string;
          required: boolean;
        }>;
        reading: {
          id: string;
          content: unknown;
          cards: unknown[];
        } | null;
      }>(`/api/admin/orders/${encodeURIComponent(id)}`),
    patchOrder: (id: string, body: Record<string, unknown>) =>
      request<{ ok: boolean }>(`/api/admin/orders/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    testReading: (readingTypeId: string, answers: Record<string, string>) =>
      request<{
        reading: {
          id: string;
          cards: unknown[];
          content: unknown;
          answers: Record<string, string>;
          promptSnapshot: string;
          readingType: {
            id: string;
            name: string;
            description: string;
            card_count: number;
            active: boolean;
          };
          generatedAt: string;
        };
      }>("/api/admin/test-reading", {
        method: "POST",
        body: JSON.stringify({ readingTypeId, answers }),
      }),
    listTestReadings: (readingTypeId?: string) => {
      const q = readingTypeId
        ? `?readingTypeId=${encodeURIComponent(readingTypeId)}`
        : "";
      return request<{
        tests: Array<{
          id: string;
          reading_type_id: string;
          reading_type_name: string;
          created_at: string;
        }>;
      }>(`/api/admin/test-readings${q}`);
    },
    getTestReading: (id: string) =>
      request<{
        test: {
          id: string;
          adminEmail: string;
          readingTypeId: string;
          readingTypeName: string;
          promptSnapshot: string;
          answers: Record<string, string>;
          cards: unknown[];
          content: unknown;
          createdAt: string;
        };
      }>(`/api/admin/test-readings/${encodeURIComponent(id)}`),
    deleteTestReading: (id: string) =>
      request<{ ok: boolean }>(`/api/admin/test-readings/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  },
};