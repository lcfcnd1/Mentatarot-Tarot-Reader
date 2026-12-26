import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import {
  M3DateField,
  M3FormError,
  M3Select,
  M3TextField,
  MdFilterChipEl,
  MdChipSetEl,
  MdFilledButtonEl,
  MdCircularProgressEl,
  MdSelectOptionEl,
  MdTextButtonEl,
} from "../material/mwc";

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
      <MdTextButtonEl onClick={() => navigate("/lecturas")}>← Volver al catálogo</MdTextButtonEl>
      <h1 className="m3-headline-medium mt-4 text-primary">{name}</h1>
      <p className="m3-body-medium mt-2 text-onSurfaceVariant">
        Contanos un poco para enfocar la tirada.
      </p>

      <MdChipSetEl className="mt-4">
        {types.map((t) => (
          <MdFilterChipEl
            key={t.id}
            label={t.name}
            selected={t.id === typeId}
            onClick={() => navigate(`/lecturas/${t.id}`)}
          />
        ))}
      </MdChipSetEl>

      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5">
        {fields.map((f) => {
          if (f.field_type === "textarea") {
            return (
              <M3TextField
                key={f.id}
                label={f.label + (f.required ? " *" : "")}
                type="textarea"
                rows={4}
                required={f.required}
                value={answers[f.id] ?? ""}
                onValueChange={(v) => setAnswers((a) => ({ ...a, [f.id]: v }))}
                supportingText={f.placeholder ?? undefined}
              />
            );
          }
          if (f.field_type === "select") {
            return (
              <M3Select
                key={f.id}
                label={f.label + (f.required ? " *" : "")}
                required={f.required}
                value={answers[f.id] ?? ""}
                onValueChange={(v) => setAnswers((a) => ({ ...a, [f.id]: v }))}
              >
                <MdSelectOptionEl value="">
                  <span slot="headline">Elegí una opción</span>
                </MdSelectOptionEl>
                {f.options?.map((o) => (
                  <MdSelectOptionEl key={o} value={o}>
                    <span slot="headline">{o}</span>
                  </MdSelectOptionEl>
                ))}
              </M3Select>
            );
          }
          if (f.field_type === "date") {
            return (
              <M3DateField
                key={f.id}
                label={f.label + (f.required ? " *" : "")}
                required={f.required}
                value={answers[f.id] ?? ""}
                onValueChange={(v) => setAnswers((a) => ({ ...a, [f.id]: v }))}
              />
            );
          }
          return (
            <M3TextField
              key={f.id}
              label={f.label + (f.required ? " *" : "")}
              type="text"
              required={f.required}
              value={answers[f.id] ?? ""}
              onValueChange={(v) => setAnswers((a) => ({ ...a, [f.id]: v }))}
              supportingText={f.placeholder ?? undefined}
            />
          );
        })}
        <M3FormError message={error} />
        <MdFilledButtonEl className="w-full" disabled={loading} type="submit">
          {loading ? (
            <span className="inline-flex items-center gap-2">
              <MdCircularProgressEl indeterminate />
              Preparando pago…
            </span>
          ) : (
            "Ir al pago"
          )}
        </MdFilledButtonEl>
      </form>
    </div>
  );
}