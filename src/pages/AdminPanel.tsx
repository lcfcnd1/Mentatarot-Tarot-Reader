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
  const [creating, setCreating] = useState(false);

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
          <button
            type="button"
            className="m3-tonal-button w-full"
            onClick={() => setCreating((v) => !v)}
          >
            {creating ? "Cancelar" : "Nueva lectura"}
          </button>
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

        {creating ? (
          <NewReadingTypeForm
            onCreated={async (id) => {
              await load();
              setCreating(false);
              setSelected(id);
              setTab("edit");
            }}
          />
        ) : selectedType ? (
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
                          onClick={() =>
                            api.admin.moveField(f.id, "up").then(() =>
                              api.admin.fields(selected!).then((r) =>
                                setFields(r.fields as FieldRow[]),
                              ),
                            )
                          }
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

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function NewReadingTypeForm({ onCreated }: { onCreated: (id: string) => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [cardCount, setCardCount] = useState("3");
  const [guide, setGuide] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const priceNum = Number(price);
    const cardsNum = Number(cardCount);
    if (!name.trim() || !description.trim() || !guide.trim()) {
      setError("Completá nombre, descripción y guía de interpretación.");
      return;
    }
    if (!Number.isInteger(priceNum) || priceNum <= 0) {
      setError("El precio tiene que ser un número entero mayor a 0.");
      return;
    }
    if (!Number.isInteger(cardsNum) || cardsNum < 1 || cardsNum > 78) {
      setError("La cantidad de cartas tiene que estar entre 1 y 78.");
      return;
    }
    setSaving(true);
    try {
      const { id } = await api.admin.createType({
        slug: `${slugify(name) || "lectura"}-${Date.now().toString(36)}`,
        name: name.trim(),
        description: description.trim(),
        price_ars: priceNum,
        card_count: cardsNum,
        prompt_template: guide.trim(),
        active: 1,
        sort_order: 99,
      });
      onCreated(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos crear la lectura.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <h2 className="font-display text-2xl text-primary">Nueva lectura</h2>
      <input
        className="m3-outlined-field"
        placeholder="Nombre de la lectura"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <textarea
        className="m3-outlined-field min-h-[80px]"
        placeholder="Descripción para el catálogo"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <input
          type="number"
          className="m3-outlined-field"
          placeholder="Precio en ARS"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
        <input
          type="number"
          className="m3-outlined-field"
          placeholder="Cantidad de cartas"
          value={cardCount}
          onChange={(e) => setCardCount(e.target.value)}
        />
      </div>
      <label className="block">
        <span className="text-sm text-onSurfaceVariant">Guía de interpretación</span>
        <textarea
          className="m3-outlined-field mt-2 min-h-[160px] font-mono text-sm"
          value={guide}
          onChange={(e) => setGuide(e.target.value)}
        />
      </label>
      {error && <p className="text-sm text-red-300">{error}</p>}
      <button type="submit" className="m3-filled-button" disabled={saving}>
        {saving ? "Creando…" : "Crear lectura"}
      </button>
    </form>
  );
}

function AddFieldForm({ typeId, onAdded }: { typeId: string; onAdded: () => void }) {
  const [label, setLabel] = useState("");
  const [field_type, setFieldType] = useState("text");

  const submit = async (e: { preventDefault: () => void }) => {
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
    // <div> en vez de <form>: está dentro del <form> de edición y los formularios
    // anidados son HTML inválido (el navegador descarta el interno y el botón
    // terminaba enviando el formulario externo, recargando la página).
    <div
      className="mt-4 flex flex-wrap gap-2"
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") {
          e.preventDefault();
          if (label.trim()) void submit(e);
        }
      }}
    >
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
      <button
        type="button"
        className="m3-tonal-button"
        onClick={(e) => {
          if (label.trim()) void submit(e);
        }}
      >
        Agregar campo
      </button>
    </div>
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