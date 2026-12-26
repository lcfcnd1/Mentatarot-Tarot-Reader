import { FormEvent, useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../lib/api";
import { ClientReadingView } from "../components/reading/ClientReadingView";
import type { ReadingCardView, ReadingContentView } from "../lib/reading-display";
import {
  M3DateField,
  M3FormError,
  M3Select,
  M3TextField,
  MdFilledButtonEl,
  MdFilledTonalButtonEl,
  MdCircularProgressEl,
  MdOutlinedButtonEl,
  MdOutlinedCardEl,
  MdSelectOptionEl,
} from "../material/mwc";

type ReadingTypeOption = {
  id: string;
  name: string;
  active: number;
};

type FieldRow = {
  id: string;
  field_type: string;
  label: string;
  placeholder: string | null;
  required: boolean;
};

type HistoryRow = {
  id: string;
  reading_type_id: string;
  reading_type_name: string;
  created_at: string;
};

type ResultView = {
  id: string;
  cards: ReadingCardView[];
  content: ReadingContentView;
  readingTypeName: string;
  readingTypeId: string;
  activeInCatalog?: boolean;
  generatedAt: string;
  promptSnapshot?: string;
  answers?: Record<string, string>;
};

export function AdminTestReading() {
  const [types, setTypes] = useState<ReadingTypeOption[]>([]);
  const [typeId, setTypeId] = useState("");
  const [fields, setFields] = useState<FieldRow[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<ResultView | null>(null);
  const [step, setStep] = useState<"form" | "result">("form");
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [historyFilter, setHistoryFilter] = useState("");
  const [showPrompt, setShowPrompt] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  const refreshHistory = useCallback(async (filterTypeId?: string) => {
    setHistoryLoading(true);
    try {
      const res = await api.admin.listTestReadings(filterTypeId || undefined);
      setHistory(res.tests);
    } catch {
      setLoadError("No pudimos cargar el historial de pruebas.");
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    api.admin
      .listTypes()
      .then((r) => {
        const list = r.types as ReadingTypeOption[];
        setTypes(list);
        if (list[0]) setTypeId(list[0].id);
      })
      .catch(() => setLoadError("No pudimos cargar el catálogo."));
    void refreshHistory();
  }, [refreshHistory]);

  useEffect(() => {
    if (!typeId) return;
    setFormError("");
    api.admin
      .fields(typeId)
      .then((r) => {
        const rows = (r.fields as Array<Omit<FieldRow, "required"> & { required: number }>).map(
          (f) => ({
            id: f.id,
            field_type: f.field_type,
            label: f.label,
            placeholder: f.placeholder,
            required: Boolean(f.required),
          }),
        );
        setFields(rows);
      })
      .catch(() => setLoadError("No pudimos cargar los campos del formulario."));
  }, [typeId]);

  useEffect(() => {
    void refreshHistory(historyFilter || undefined);
  }, [historyFilter, refreshHistory]);

  const selectedType = types.find((t) => t.id === typeId);

  const runTest = async (targetTypeId: string, targetAnswers: Record<string, string>) => {
    setRunning(true);
    setFormError("");
    try {
      const res = await api.admin.testReading(targetTypeId, targetAnswers);
      setResult({
        id: res.reading.id,
        cards: res.reading.cards as ReadingCardView[],
        content: res.reading.content as ReadingContentView,
        readingTypeName: res.reading.readingType.name,
        readingTypeId: res.reading.readingType.id,
        activeInCatalog: res.reading.readingType.active,
        generatedAt: res.reading.generatedAt,
        promptSnapshot: res.reading.promptSnapshot,
        answers: res.reading.answers,
      });
      setStep("result");
      setShowPrompt(false);
      await refreshHistory(historyFilter || undefined);
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        setFormError(err.message || "Revisá el formulario.");
      } else {
        setFormError(
          err instanceof Error ? err.message : "No pudimos generar la lectura de prueba.",
        );
      }
    } finally {
      setRunning(false);
    }
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!typeId) return;
    await runTest(typeId, answers);
  };

  const onTypeChange = (id: string) => {
    setTypeId(id);
    setAnswers({});
  };

  const backToForm = (keepAnswers = false) => {
    setStep("form");
    setResult(null);
    setShowPrompt(false);
    if (!keepAnswers) setAnswers({});
  };

  const openSaved = async (id: string) => {
    setFormError("");
    try {
      const { test } = await api.admin.getTestReading(id);
      setResult({
        id: test.id,
        cards: test.cards as ReadingCardView[],
        content: test.content as ReadingContentView,
        readingTypeName: test.readingTypeName,
        readingTypeId: test.readingTypeId,
        generatedAt: test.createdAt,
        promptSnapshot: test.promptSnapshot,
        answers: test.answers,
      });
      setStep("result");
      setShowPrompt(false);
    } catch {
      setFormError("No pudimos abrir esa prueba guardada.");
    }
  };

  const repeatWithAnswers = (readingTypeId: string, savedAnswers: Record<string, string>) => {
    setTypeId(readingTypeId);
    setAnswers(savedAnswers);
    setStep("form");
    setResult(null);
    setShowPrompt(false);
  };

  const repeatNow = async (readingTypeId: string, savedAnswers: Record<string, string>) => {
    setTypeId(readingTypeId);
    setAnswers(savedAnswers);
    await runTest(readingTypeId, savedAnswers);
  };

  const removeSaved = async (id: string) => {
    try {
      await api.admin.deleteTestReading(id);
      if (result?.id === id) backToForm();
      await refreshHistory(historyFilter || undefined);
    } catch {
      setFormError("No pudimos borrar la prueba.");
    }
  };

  if (loadError && !types.length) {
    return <p role="alert" className="m3-body-large m3-text-error">{loadError}</p>;
  }

  if (step === "result" && result) {
    const when = new Date(result.generatedAt.replace(" ", "T") + "Z").toLocaleString("es-AR");
    return (
      <div className="space-y-6">
        <MdOutlinedCardEl>
          <p className="m3-title-medium text-primary">Vista de prueba</p>
          <p className="m3-body-medium mt-1 text-onSurfaceVariant">
            {result.readingTypeName}
            {result.activeInCatalog === false ? " · inactiva en catálogo" : ""}
          </p>
          <p className="m3-body-small text-onSurfaceVariant">Generada el {when}</p>
          {result.promptSnapshot && (
            <div className="mt-4">
              <MdOutlinedButtonEl type="button" onClick={() => setShowPrompt((v) => !v)}>
                {showPrompt ? "Ocultar guía usada" : "Ver guía de interpretación usada"}
              </MdOutlinedButtonEl>
              {showPrompt && (
                <pre className="m3-body-small mt-3 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-surfaceContainerLow p-3 text-onSurfaceVariant">
                  {result.promptSnapshot}
                </pre>
              )}
            </div>
          )}
        </MdOutlinedCardEl>
        <ClientReadingView
          cards={result.cards}
          content={result.content}
          secondaryAction={{
            label: "Ajustar datos",
            onClick: () => {
              if (result.answers) repeatWithAnswers(result.readingTypeId, result.answers);
              else backToForm(true);
            },
          }}
          primaryAction={
            result.answers
              ? {
                  label: "Repetir con estos datos",
                  onClick: () => void repeatNow(result.readingTypeId, result.answers!),
                }
              : { label: "Nueva prueba", onClick: () => backToForm() }
          }
        />
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,28rem)_1fr]">
      <div>
        <p className="m3-body-large text-onSurfaceVariant">
          Cada prueba usa la guía y los campos actuales del catálogo. Se guarda en un historial
          aparte, sin afectar pedidos ni estadísticas de ventas.
        </p>

        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-5">
          <M3Select label="Tipo de lectura" value={typeId} onValueChange={onTypeChange}>
            {types.map((t) => (
              <MdSelectOptionEl key={t.id} value={t.id}>
                <span slot="headline">
                  {t.name}
                  {t.active ? "" : " (inactiva)"}
                </span>
              </MdSelectOptionEl>
            ))}
          </M3Select>

          {selectedType && (
            <p className="m3-body-small text-onSurfaceVariant">
              {fields.length
                ? "Completá los campos obligatorios marcados con *."
                : "Esta lectura no tiene campos en el formulario."}
            </p>
          )}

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

          <M3FormError message={formError} />

          <MdFilledButtonEl className="w-full" type="submit" disabled={running || !typeId}>
            {running ? "Generando lectura…" : "Probar lectura"}
          </MdFilledButtonEl>
          {running && (
            <div className="flex items-center justify-center gap-3 text-onSurfaceVariant">
              <MdCircularProgressEl indeterminate />
              <span className="m3-body-medium">Barajando y escribiendo tu tirada…</span>
            </div>
          )}
        </form>
      </div>

      <section className="min-w-0">
        <h3 className="m3-title-large text-tertiary">Historial de pruebas</h3>
        <p className="m3-body-small mt-1 text-onSurfaceVariant">
          Reabrí una tirada anterior o borrá las que ya no necesités.
        </p>
        <HistoryTypeFilter
          types={types}
          filter={historyFilter}
          onFilterChange={setHistoryFilter}
        />
        {historyLoading && (
          <p className="m3-body-medium mt-4 text-onSurfaceVariant" role="status">
            Cargando…
          </p>
        )}
        {!historyLoading && history.length === 0 && (
          <p className="m3-body-medium mt-4 text-onSurfaceVariant">Todavía no hay pruebas guardadas.</p>
        )}
        <ul className="mt-4 space-y-2">
          {history.map((row) => (
            <li key={row.id}>
              <MdOutlinedCardEl className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="m3-title-medium truncate">{row.reading_type_name}</p>
                  <p className="m3-body-small text-onSurfaceVariant">
                    {new Date(row.created_at.replace(" ", "T") + "Z").toLocaleString("es-AR")}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <MdFilledTonalButtonEl type="button" onClick={() => void openSaved(row.id)}>
                    Ver
                  </MdFilledTonalButtonEl>
                  <MdOutlinedButtonEl
                    type="button"
                    onClick={() =>
                      void api.admin.getTestReading(row.id).then(({ test }) =>
                        repeatNow(test.readingTypeId, test.answers),
                      )
                    }
                  >
                    Repetir
                  </MdOutlinedButtonEl>
                  <MdOutlinedButtonEl type="button" onClick={() => void removeSaved(row.id)}>
                    Borrar
                  </MdOutlinedButtonEl>
                </div>
              </MdOutlinedCardEl>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function HistoryTypeFilter({
  types,
  filter,
  onFilterChange,
}: {
  types: ReadingTypeOption[];
  filter: string;
  onFilterChange: (id: string) => void;
}) {
  return (
    <div className="mt-4 max-w-xs">
      <M3Select label="Filtrar por lectura" value={filter || "__all__"} onValueChange={(v) => onFilterChange(v === "__all__" ? "" : v)}>
        <MdSelectOptionEl value="__all__">
          <span slot="headline">Todas</span>
        </MdSelectOptionEl>
        {types.map((t) => (
          <MdSelectOptionEl key={t.id} value={t.id}>
            <span slot="headline">{t.name}</span>
          </MdSelectOptionEl>
        ))}
      </M3Select>
    </div>
  );
}