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
    throw new Error((data as { error?: string }).error || "Algo salió mal.");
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
  order: (id: string) =>
    request<{ order: { id: string; status: string; reading_id: string | null } }>(
      `/api/orders/${id}`,
    ),
  mockPay: (id: string) =>
    request<{ ok: boolean }>(`/api/orders/${id}/mock-pay`, { method: "POST" }),
  generate: (orderId: string) =>
    request<{ reading: { id?: string; cards: unknown[]; content: unknown } }>(
      `/api/orders/${orderId}/generate`,
      { method: "POST" },
    ),
  readings: () =>
    request<{ readings: Array<{ id: string; reading_name: string; created_at: string }> }>(
      "/api/readings",
    ),
  reading: (id: string) =>
    request<{ reading: { cards: unknown[]; content: unknown; reading_name: string } }>(
      `/api/readings/${id}`,
    ),
  admin: {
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
  },
};