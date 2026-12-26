import { FormEvent, useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../lib/api";
import { ReadingContentView, type ReadingContentData } from "../components/tarot/ReadingContentView";
import {
  M3Select,
  M3TextField,
  MdChipSetEl,
  MdFilterChipEl,
  MdFilledButtonEl,
  MdFilledTonalButtonEl,
  MdOutlinedCardEl,
  MdSelectOptionEl,
  MdAssistChipEl,
} from "../material/mwc";

type OrderRow = {
  id: string;
  created_at: string;
  status: string;
  price_ars: number;
  reading_type_name: string;
  customer_email: string;
  customer_name: string | null;
  has_reading: boolean;
};

type OrderDetail = Awaited<ReturnType<typeof api.admin.orderDetail>>;

const STATUS_LABELS: Record<string, string> = {
  pending: "Pendiente de pago",
  rejected: "Pago rechazado",
  paid: "Pagado",
  generating: "En elaboración",
  completed: "Completada",
  failed: "Fallida",
};

function statusChipClass(status: string): string {
  if (status === "completed") return "bg-primaryContainer text-onPrimaryContainer";
  if (status === "paid") return "bg-tertiaryContainer text-onTertiaryContainer";
  if (status === "failed" || status === "rejected") return "bg-errorContainer text-onErrorContainer";
  return "bg-surfaceVariant text-onSurfaceVariant";
}

export function AdminOrders() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<OrderDetail | null>(null);
  const [error, setError] = useState("");
  const [saveMsg, setSaveMsg] = useState("");
  const [loading, setLoading] = useState(true);

  const [editStatus, setEditStatus] = useState("");
  const [editRejected, setEditRejected] = useState(false);
  const [editAnswers, setEditAnswers] = useState<Record<string, string>>({});
  const [editContent, setEditContent] = useState<ReadingContentData | null>(null);
  const [saving, setSaving] = useState(false);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.admin.listOrders({
        status: filterStatus || undefined,
        q: search.trim() || undefined,
      });
      setOrders(res.orders as OrderRow[]);
    } catch {
      setError("No pudimos cargar los pedidos.");
    } finally {
      setLoading(false);
    }
  }, [filterStatus, search]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const openDetail = async (id: string) => {
    setSelectedId(id);
    setSaveMsg("");
    setDetail(null);
    try {
      const data = await api.admin.orderDetail(id);
      setDetail(data);
      setEditStatus(data.order.status === "rejected" ? "pending" : data.order.status);
      setEditRejected(data.order.rejected);
      setEditAnswers({ ...data.order.answers });
      setEditContent(data.reading ? (data.reading.content as ReadingContentData) : null);
    } catch {
      setError("No pudimos cargar el pedido.");
      setSelectedId(null);
    }
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedId || !detail) return;
    setSaving(true);
    setSaveMsg("");
    setError("");
    try {
      const body: {
        status?: string;
        rejected?: boolean;
        answers?: Record<string, string>;
        reading?: { content: ReadingContentData };
      } = {};
      if (editStatus !== detail.order.raw_status) body.status = editStatus;
      if (editRejected !== detail.order.rejected) body.rejected = editRejected;
      if (JSON.stringify(editAnswers) !== JSON.stringify(detail.order.answers)) body.answers = editAnswers;
      if (editContent && detail.reading && JSON.stringify(editContent) !== JSON.stringify(detail.reading.content)) {
        body.reading = { content: editContent };
      }
      if (!Object.keys(body).length) {
        setSaveMsg("No hay cambios para guardar.");
        return;
      }
      await api.admin.patchOrder(selectedId, body);
      setSaveMsg("Cambios guardados.");
      await openDetail(selectedId);
      await loadList();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No pudimos guardar los cambios.");
    } finally {
      setSaving(false);
    }
  };

  if (selectedId && detail) {
    const visible = detail.order.status;
    return (
      <div className="space-y-6">
        <MdFilledTonalButtonEl type="button" onClick={() => { setSelectedId(null); setDetail(null); }}>
          ← Volver al listado
        </MdFilledTonalButtonEl>
        {error && <p role="alert">{error}</p>}
        {saveMsg && <p role="status">{saveMsg}</p>}

        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="m3-headline-small text-primary">Pedido {detail.order.id.slice(0, 8)}…</h2>
            <p className="m3-body-medium text-onSurfaceVariant">
              {detail.customer.email}
              {detail.customer.name ? ` · ${detail.customer.name}` : ""}
            </p>
          </div>
          <span className={`rounded-full px-3 py-1 m3-label-large ${statusChipClass(visible)}`}>
            {STATUS_LABELS[visible] ?? visible}
          </span>
        </header>

        <MdOutlinedCardEl>
          <dl className="grid gap-3 sm:grid-cols-2 m3-body-medium">
            <div><dt className="text-onSurfaceVariant">Monto</dt><dd>${detail.order.price_ars.toLocaleString("es-AR")}</dd></div>
            <div><dt className="text-onSurfaceVariant">Creado</dt><dd>{detail.order.created_at}</dd></div>
            <div><dt className="text-onSurfaceVariant">Pago</dt><dd>{detail.order.paid_at ?? "—"}</dd></div>
            <div><dt className="text-onSurfaceVariant">ID de pago</dt><dd className="break-all">{detail.order.mp_payment_id ?? "—"}</dd></div>
          </dl>
        </MdOutlinedCardEl>

        <form onSubmit={save} className="flex flex-col gap-6">
          {detail.reading || visible === "generating" ? (
            <p>{visible === "generating" ? "Esperá a que termine la lectura para guardar cambios." : "Esta lectura ya está completada."}</p>
          ) : (
            <section>
              <h3 className="m3-title-large text-tertiary">Estado del pedido</h3>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <M3Select label="Estado" value={editStatus} onValueChange={(value) => {
                  setEditStatus(value);
                  if (value !== "pending") setEditRejected(false);
                }}>
                  {["pending", "paid", "failed"].map((s) => (
                    <MdSelectOptionEl key={s} value={s}>
                      <span slot="headline">{STATUS_LABELS[s] ?? s}</span>
                    </MdSelectOptionEl>
                  ))}
                </M3Select>
                <label className="flex items-center gap-2 m3-body-medium pt-2">
                  <input
                    type="checkbox"
                    disabled={editStatus !== "pending"}
                    checked={editRejected}
                    onChange={(e) => setEditRejected(e.target.checked)}
                  />
                  Marcar pago rechazado (solo pendiente)
                </label>
              </div>
            </section>
          )}

          <section>
            <h3 className="m3-title-large text-tertiary">Respuestas del formulario</h3>
            <div className="mt-3 flex flex-col gap-4">
              {detail.fields.map((f) => (
                <M3TextField
                  key={f.id}
                  label={f.label + (f.required ? " *" : "")}
                  type={f.field_type === "textarea" ? "textarea" : f.field_type === "date" ? "date" : "text"}
                  rows={f.field_type === "textarea" ? 3 : undefined}
                  value={editAnswers[f.id] ?? ""}
                  onValueChange={(v) => setEditAnswers((a) => ({ ...a, [f.id]: v }))}
                />
              ))}
            </div>
          </section>

          {editContent && (
            <section>
              <h3 className="m3-title-large text-tertiary">Contenido de la lectura</h3>
              <div className="mt-4">
                <ReadingContentView
                  readingName={
                    (detail.order.snapshot as { name?: string } | null)?.name ??
                    detail.order.reading_type_id
                  }
                  content={editContent}
                  editable
                  onChange={setEditContent}
                />
              </div>
            </section>
          )}

          {!detail.reading && (
            <p className="m3-body-medium text-onSurfaceVariant">
              Este pedido todavía no tiene lectura generada.
            </p>
          )}

          <MdFilledButtonEl type="submit" disabled={saving || visible === "generating"}>
            {saving ? "Guardando…" : "Guardar cambios"}
          </MdFilledButtonEl>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="m3-headline-small text-primary">Pedidos y lecturas</h2>
      {error && !loading && <p role="alert">{error}</p>}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <M3TextField
            label="Buscar por mail o ID"
            value={search}
            onValueChange={setSearch}
          />
        </div>
        <MdFilledTonalButtonEl type="button" onClick={() => void loadList()}>
          Buscar
        </MdFilledTonalButtonEl>
      </div>

      <MdChipSetEl>
        {[
          { id: "", label: "Todos" },
          { id: "pending", label: "Pendientes" },
          { id: "rejected", label: "Rechazados" },
          { id: "paid", label: "Pagados" },
          { id: "completed", label: "Completadas" },
          { id: "failed", label: "Fallidas" },
        ].map((chip) => (
          <MdFilterChipEl
            key={chip.id}
            label={chip.label}
            selected={filterStatus === chip.id}
            onClick={() => setFilterStatus(chip.id)}
          />
        ))}
      </MdChipSetEl>

      {loading ? (
        <p role="status">Cargando pedidos…</p>
      ) : (
        <ul className="space-y-3">
          {orders.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                className="w-full text-left"
                onClick={() => void openDetail(o.id)}
              >
                <MdOutlinedCardEl className="transition hover:ring-2 hover:ring-primary">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="m3-title-medium">{o.reading_type_name}</p>
                      <p className="m3-body-small text-onSurfaceVariant">
                        {o.customer_email}
                        {o.customer_name ? ` · ${o.customer_name}` : ""}
                      </p>
                      <p className="m3-body-small text-onSurfaceVariant">
                        {o.created_at.slice(0, 16)} · ${o.price_ars.toLocaleString("es-AR")}
                        {o.has_reading ? " · con lectura" : ""}
                      </p>
                    </div>
                    <MdAssistChipEl label={STATUS_LABELS[o.status] ?? o.status} />
                  </div>
                </MdOutlinedCardEl>
              </button>
            </li>
          ))}
          {!orders.length && (
            <p className="m3-body-large text-onSurfaceVariant">No hay pedidos con ese filtro.</p>
          )}
        </ul>
      )}
    </div>
  );
}