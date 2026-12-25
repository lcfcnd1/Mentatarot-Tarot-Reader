import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";

type Field = {
  id: string;
  field_type: string;
  label: string;
  placeholder: string | null;
  required: boolean;
  options: string[] | null;
};

export function ReadingForm() {
  const { typeId } = useParams<{ typeId: string }>();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [fields, setFields] = useState<Field[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [types, setTypes] = useState<Array<{ id: string; name: string }>>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!typeId) return;
    api.readingType(typeId).then((r) => {
      setName(r.type.name);
      setFields(r.fields);
    });
    api.readingTypes().then((r) => setTypes(r.types.map((t) => ({ id: t.id, name: t.name }))));
  }, [typeId]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!typeId) return;
    setLoading(true);
    setError("");
    try {
      const { orderId, checkoutUrl } = await api.createOrder(typeId, answers);
      if (checkoutUrl.includes("/pago/mock")) {
        navigate(`/pago/mock?order=${orderId}`);
      } else {
        window.location.href = checkoutUrl;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos continuar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl">
      <Link to="/lecturas" className="text-sm text-primary">
        ← Volver al catálogo
      </Link>
      <h1 className="mt-4 font-display text-3xl text-primary">{name}</h1>
      <p className="mt-2 text-sm text-onSurfaceVariant">Contanos un poco para enfocar la tirada.</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {types.map((t) => (
          <Link
            key={t.id}
            to={`/lecturas/${t.id}`}
            data-active={t.id === typeId}
            className="m3-filter-chip"
          >
            {t.name}
          </Link>
        ))}
      </div>

      <form onSubmit={onSubmit} className="mt-8 space-y-5">
        {fields.map((f) => (
          <label key={f.id} className="block">
            <span className="mb-2 block text-sm text-onSurface">
              {f.label}
              {f.required && " *"}
            </span>
            {f.field_type === "textarea" ? (
              <textarea
                className="m3-outlined-field min-h-[120px]"
                required={f.required}
                placeholder={f.placeholder ?? undefined}
                value={answers[f.id] ?? ""}
                onChange={(e) => setAnswers((a) => ({ ...a, [f.id]: e.target.value }))}
              />
            ) : f.field_type === "select" ? (
              <select
                className="m3-outlined-field"
                required={f.required}
                value={answers[f.id] ?? ""}
                onChange={(e) => setAnswers((a) => ({ ...a, [f.id]: e.target.value }))}
              >
                <option value="">Elegí una opción</option>
                {f.options?.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            ) : (
              <input
                className="m3-outlined-field"
                type={f.field_type === "date" ? "date" : "text"}
                required={f.required}
                placeholder={f.placeholder ?? undefined}
                value={answers[f.id] ?? ""}
                onChange={(e) => setAnswers((a) => ({ ...a, [f.id]: e.target.value }))}
              />
            )}
          </label>
        ))}
        {error && <p className="text-sm text-red-300">{error}</p>}
        <button type="submit" className="m3-filled-button w-full" disabled={loading}>
          {loading ? "Preparando pago…" : "Ir al pago"}
        </button>
      </form>
    </div>
  );
}