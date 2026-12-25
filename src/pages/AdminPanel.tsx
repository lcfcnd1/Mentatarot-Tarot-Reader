import { FormEvent, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

type ReadingType = {
  id: string;
  name: string;
  description: string;
  price_ars: number;
  card_count: number;
  prompt_template: string;
  active: number;
};

type FieldRow = {
  id: string;
  field_type: string;
  label: string;
  placeholder: string | null;
  required: number;
  options_json: string | null;
  sort_order: number;
};

export function AdminPanel() {
  const { user } = useAuth();
  const [types, setTypes] = useState<ReadingType[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [fields, setFields] = useState<FieldRow[]>([]);
  const [tab, setTab] = useState<"edit" | "preview">("edit");

  if (!user?.isAdmin) return <Navigate to="/lecturas" replace />;

  const load = async () => {
    const res = await api.admin.listTypes();
    setTypes(res.types as ReadingType[]);
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!selected) return;
    api.admin.fields(selected).then((r) => setFields(r.fields as FieldRow[]));
  }, [selected]);

  const selectedType = types.find((t) => t.id === selected);

  const saveType = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedType) return;
    await api.admin.patchType(selectedType.id, {
      name: selectedType.name,
      description: selectedType.description,
      price_ars: selectedType.price_ars,
      card_count: selectedType.card_count,
      prompt_template: selectedType.prompt_template,
      active: selectedType.active,
    });
    await load();
  };

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-3xl text-primary">Administración</h1>
      <div className="mt-8 grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-2">
          {types.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`m3-outlined-card w-full text-left ${selected === t.id ? "border-primary" : ""}`}
              onClick={() => setSelected(t.id)}
            >
              <p className="font-medium">{t.name}</p>
              <p className="text-xs text-onSurfaceVariant">
                {t.active ? "Activa" : "Inactiva"}
              </p>
            </button>
          ))}
        </aside>

        {selectedType ? (
          <div>
            <div className="flex gap-2">
              {(["edit", "preview"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  data-active={tab === t}
                  className="m3-filter-chip"
                  onClick={() => setTab(t)}
                >
                  {t === "edit" ? "Editor" : "Vista previa"}
                </button>
              ))}
            </div>

            {tab === "edit" ? (
              <form onSubmit={saveType} className="mt-6 space-y-4">
                <input
                  className="m3-outlined-field"
                  value={selectedType.name}
                  onChange={(e) =>
                    setTypes((ts) =>
                      ts.map((x) =>
                        x.id === selectedType.id ? { ...x, name: e.target.value } : x,
                      ),
                    )
                  }
                />
                <textarea
                  className="m3-outlined-field min-h-[80px]"
                  value={selectedType.description}
                  onChange={(e) =>
                    setTypes((ts) =>
                      ts.map((x) =>
                        x.id === selectedType.id
                          ? { ...x, description: e.target.value }
                          : x,
                      ),
                    )
                  }
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <input
                    type="number"
                    className="m3-outlined-field"
                    value={selectedType.price_ars}
                    onChange={(e) =>
                      setTypes((ts) =>
                        ts.map((x) =>
                          x.id === selectedType.id
                            ? { ...x, price_ars: Number(e.target.value) }
                            : x,
                        ),
                      )
                    }
                  />
                  <input
                    type="number"
                    className="m3-outlined-field"
                    value={selectedType.card_count}
                    onChange={(e) =>
                      setTypes((ts) =>
                        ts.map((x) =>
                          x.id === selectedType.id
                            ? { ...x, card_count: Number(e.target.value) }
                            : x,
                        ),
                      )
                    }
                  />
                </div>
                <label className="flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={Boolean(selectedType.active)}
                    onChange={(e) =>
                      setTypes((ts) =>
                        ts.map((x) =>
                          x.id === selectedType.id
                            ? { ...x, active: e.target.checked ? 1 : 0 }
                            : x,
                        ),
                      )
                    }
                  />
                  Activa en catálogo
                </label>
                <label className="block">
                  <span className="text-sm text-onSurfaceVariant">Guía de interpretación</span>
                  <textarea
                    className="m3-outlined-field mt-2 min-h-[160px] font-mono text-sm"
                    value={selectedType.prompt_template}
                    onChange={(e) =>
                      setTypes((ts) =>
                        ts.map((x) =>
                          x.id === selectedType.id
                            ? { ...x, prompt_template: e.target.value }
                            : x,
                        ),
                      )
                    }
                  />
                </label>
                <button type="submit" className="m3-filled-button">
                  Guardar lectura
                </button>

                <h2 className="pt-8 font-display text-xl text-tertiary">Campos del formulario</h2>
                <ul className="space-y-3">
                  {fields.map((f) => (
                    <li key={f.id} className="m3-outlined-card">
                      <p className="font-medium">{f.label}</p>
                      <p className="text-xs text-onSurfaceVariant">
                        {f.field_type} {f.required ? "· obligatorio" : ""}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="m3-tonal-button min-h-10 px-3 text-xs"
                          onClick={() => api.admin.moveField(f.id, "up").then(() => api.admin.fields(selected!))}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="m3-tonal-button min-h-10 px-3 text-xs"
                          onClick={() =>
                            api.admin.moveField(f.id, "down").then(() =>
                              api.admin.fields(selected!).then((r) =>
                                setFields(r.fields as FieldRow[]),
                              ),
                            )
                          }
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="m3-outlined-button min-h-10 px-3 text-xs"
                          onClick={() =>
                            api.admin
                              .patchField(f.id, { required: f.required ? 0 : 1 })
                              .then(() => api.admin.fields(selected!).then((r) => setFields(r.fields as FieldRow[])))
                          }
                        >
                          {f.required ? "Opcional" : "Obligatorio"}
                        </button>
                        <button
                          type="button"
                          className="m3-outlined-button min-h-10 px-3 text-xs text-red-300"
                          onClick={() =>
                            api.admin.deleteField(f.id).then(() =>
                              api.admin.fields(selected!).then((r) => setFields(r.fields as FieldRow[])),
                            )
                          }
                        >
                          Eliminar
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
                <AddFieldForm
                  typeId={selectedType.id}
                  onAdded={() =>
                    api.admin.fields(selectedType.id).then((r) => setFields(r.fields as FieldRow[]))
                  }
                />
              </form>
            ) : (
              <PreviewForm fields={fields} name={selectedType.name} />
            )}
          </div>
        ) : (
          <p className="text-onSurfaceVariant">Elegí un tipo de lectura para editar.</p>
        )}
      </div>
    </div>
  );
}

function AddFieldForm({ typeId, onAdded }: { typeId: string; onAdded: () => void }) {
  const [label, setLabel] = useState("");
  const [field_type, setFieldType] = useState("text");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await api.admin.createField(typeId, {
      label,
      field_type,
      required: 1,
      options_json:
        field_type === "select" ? JSON.stringify(["Opción 1", "Opción 2"]) : null,
    });
    setLabel("");
    onAdded();
  };

  return (
    <form onSubmit={submit} className="mt-4 flex flex-wrap gap-2">
      <input
        className="m3-outlined-field min-w-[200px] flex-1"
        placeholder="Etiqueta del campo"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        required
      />
      <select
        className="m3-outlined-field w-auto"
        value={field_type}
        onChange={(e) => setFieldType(e.target.value)}
      >
        <option value="text">Texto</option>
        <option value="textarea">Párrafo</option>
        <option value="date">Fecha</option>
        <option value="select">Selección</option>
      </select>
      <button type="submit" className="m3-tonal-button">
        Agregar campo
      </button>
    </form>
  );
}

function PreviewForm({ fields, name }: { fields: FieldRow[]; name: string }) {
  return (
    <div className="mt-6 m3-filled-card rounded-m3-lg">
      <h2 className="font-display text-2xl text-primary">{name}</h2>
      <div className="mt-6 space-y-4">
        {fields.map((f) => (
          <label key={f.id} className="block text-sm">
            {f.label}
            {f.required ? " *" : ""}
            <input className="m3-outlined-field mt-1" disabled placeholder={f.placeholder ?? ""} />
          </label>
        ))}
      </div>
    </div>
  );
}