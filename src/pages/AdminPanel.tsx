import { FormEvent, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { AdminTestReading } from "./AdminTestReading";
import {
  M3FormError,
  M3Select,
  M3TextField,
  MdDividerEl,
  MdFilledButtonEl,
  MdFilledCardEl,
  MdFilledTonalButtonEl,
  MdIconButtonEl,
  MdOutlinedButtonEl,
  MdOutlinedCardEl,
  MdPrimaryTabEl,
  MdSelectOptionEl,
  MdSwitchEl,
  MdSymbol,
  MdTabsEl,
} from "../material/mwc";
import { AdminOrders } from "./AdminOrders";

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
  const [section, setSection] = useState(0);
  const [tab, setTab] = useState(0);
  const [creating, setCreating] = useState(false);

  const [stats, setStats] = useState<Awaited<ReturnType<typeof api.admin.stats>>>();
  const [error, setError] = useState("");

  const load = async () => {
    const res = await api.admin.listTypes();
    setTypes(res.types as ReadingType[]);
  };

  useEffect(() => {
    if (!user?.isAdmin) return;
    load().catch(() => setError("No pudimos cargar las lecturas."));
    api.admin.stats().then(setStats).catch(() => setError("No pudimos cargar las estadísticas."));
  }, [user?.isAdmin]);

  useEffect(() => {
    if (!selected) return;
    api.admin.fields(selected).then((r) => setFields(r.fields as FieldRow[]));
  }, [selected]);

  if (!user?.isAdmin) return <Navigate to="/lecturas" replace />;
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
      <h1 className="m3-headline-medium text-primary">Administración</h1>
      {error && <p role="alert">{error}</p>}
      {stats && <dl className="grid grid-cols-2 gap-5 mt-6 md:grid-cols-4">
        {Object.entries({
          Ventas: stats.sales,
          "Ingresos brutos": stats.revenue.toLocaleString("es-AR", {style:"currency",currency:"ARS"}),
          "Pagos pendientes": stats.pending,
          "Lecturas fallidas": stats.failed,
        }).map(([label,value]) => <div key={label}><dt>{label}</dt><dd className="m3-title-large text-primary">{value}</dd></div>)}
      </dl>}
      <MdTabsEl
        className="mt-8"
        activeTabIndex={section}
        onChange={(e: Event) => {
          const target = e.target as HTMLElement & { activeTabIndex: number };
          setSection(target.activeTabIndex);
        }}
      >
        <MdPrimaryTabEl>Catálogo</MdPrimaryTabEl>
        <MdPrimaryTabEl>Pedidos</MdPrimaryTabEl>
        <MdPrimaryTabEl>Pruebas</MdPrimaryTabEl>
      </MdTabsEl>
      <MdDividerEl className="my-4" />

      {section === 1 ? (
        <AdminOrders />
      ) : section === 2 ? (
        <div className="mt-2">
          <h2 className="m3-headline-small text-tertiary">Probar lectura</h2>
          <AdminTestReading />
        </div>
      ) : (
      <div className="mt-2 grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="space-y-2">
          <MdFilledTonalButtonEl className="w-full" onClick={() => setCreating((v) => !v)}>
            {creating ? "Cancelar" : "Nueva lectura"}
          </MdFilledTonalButtonEl>
          {types.map((t) => (
            <MdOutlinedButtonEl
              key={t.id}
              className={`h-auto w-full flex-col items-start gap-1 rounded-xl py-3 text-left ${
                selected === t.id ? "ring-2 ring-primary" : ""
              }`}
              onClick={() => setSelected(t.id)}
            >
              <span className="m3-title-medium">{t.name}</span>
              <span className="m3-body-small font-normal text-onSurfaceVariant">
                {t.active ? "Activa" : "Inactiva"}
              </span>
            </MdOutlinedButtonEl>
          ))}
        </aside>

        {creating ? (
          <NewReadingTypeForm
            onCreated={async (id) => {
              await load();
              setCreating(false);
              setSelected(id);
              setTab(0);
            }}
          />
        ) : selectedType ? (
          <div>
            <MdTabsEl
              activeTabIndex={tab}
              onChange={(e: Event) => {
                const target = e.target as HTMLElement & { activeTabIndex: number };
                setTab(target.activeTabIndex);
              }}
            >
              <MdPrimaryTabEl>Editor</MdPrimaryTabEl>
              <MdPrimaryTabEl>Vista previa</MdPrimaryTabEl>
            </MdTabsEl>
            <MdDividerEl className="my-2" />

            {tab === 0 ? (
              <form onSubmit={saveType} className="mt-4 flex flex-col gap-4">
                <M3TextField
                  label="Nombre"
                  value={selectedType.name}
                  onValueChange={(name) =>
                    setTypes((ts) =>
                      ts.map((x) => (x.id === selectedType.id ? { ...x, name } : x)),
                    )
                  }
                />
                <M3TextField
                  label="Descripción"
                  type="textarea"
                  rows={3}
                  value={selectedType.description}
                  onValueChange={(description) =>
                    setTypes((ts) =>
                      ts.map((x) =>
                        x.id === selectedType.id ? { ...x, description } : x,
                      ),
                    )
                  }
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <M3TextField
                    label="Precio (ARS)"
                    type="number"
                    value={String(selectedType.price_ars)}
                    onValueChange={(v) =>
                      setTypes((ts) =>
                        ts.map((x) =>
                          x.id === selectedType.id
                            ? { ...x, price_ars: Number(v) || 0 }
                            : x,
                        ),
                      )
                    }
                  />
                  <M3TextField
                    label="Cantidad de cartas"
                    type="number"
                    value={String(selectedType.card_count)}
                    onValueChange={(v) =>
                      setTypes((ts) =>
                        ts.map((x) =>
                          x.id === selectedType.id
                            ? { ...x, card_count: Number(v) || 0 }
                            : x,
                        ),
                      )
                    }
                  />
                </div>
                <label className="flex items-center gap-3 m3-body-medium">
                  <MdSwitchEl
                    selected={Boolean(selectedType.active)}
                    onInput={(e: Event) => {
                      const el = e.target as HTMLInputElement & { selected: boolean };
                      const checked = el.selected;
                      setTypes((ts) =>
                        ts.map((x) =>
                          x.id === selectedType.id
                            ? { ...x, active: checked ? 1 : 0 }
                            : x,
                        ),
                      );
                    }}
                  />
                  Activa en catálogo
                </label>
                <M3TextField
                  label="Guía de interpretación"
                  type="textarea"
                  rows={8}
                  value={selectedType.prompt_template}
                  onValueChange={(prompt_template) =>
                    setTypes((ts) =>
                      ts.map((x) =>
                        x.id === selectedType.id ? { ...x, prompt_template } : x,
                      ),
                    )
                  }
                />
                <MdFilledButtonEl type="submit">Guardar lectura</MdFilledButtonEl>

                <h2 className="m3-headline-small pt-6 text-tertiary">Campos del formulario</h2>
                <ul className="space-y-3">
                  {fields.map((f) => (
                    <li key={f.id}>
                      <MdOutlinedCardEl>
                        <p className="m3-title-medium">{f.label}</p>
                        <p className="m3-body-small text-onSurfaceVariant">
                          {f.field_type} {f.required ? "· obligatorio" : ""}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <MdIconButtonEl
                            aria-label="Subir campo"
                            onClick={() =>
                              api.admin.moveField(f.id, "up").then(() =>
                                api.admin.fields(selected!).then((r) =>
                                  setFields(r.fields as FieldRow[]),
                                ),
                              )
                            }
                          >
                            <MdSymbol name="arrow_upward" />
                          </MdIconButtonEl>
                          <MdIconButtonEl
                            aria-label="Bajar campo"
                            onClick={() =>
                              api.admin.moveField(f.id, "down").then(() =>
                                api.admin.fields(selected!).then((r) =>
                                  setFields(r.fields as FieldRow[]),
                                ),
                              )
                            }
                          >
                            <MdSymbol name="arrow_downward" />
                          </MdIconButtonEl>
                          <MdOutlinedButtonEl
                            onClick={() =>
                              api.admin
                                .patchField(f.id, { required: f.required ? 0 : 1 })
                                .then(() =>
                                  api.admin.fields(selected!).then((r) =>
                                    setFields(r.fields as FieldRow[]),
                                  ),
                                )
                            }
                          >
                            {f.required ? "Opcional" : "Obligatorio"}
                          </MdOutlinedButtonEl>
                          <MdOutlinedButtonEl
                            onClick={() =>
                              api.admin.deleteField(f.id).then(() =>
                                api.admin.fields(selected!).then((r) =>
                                  setFields(r.fields as FieldRow[]),
                                ),
                              )
                            }
                          >
                            Eliminar
                          </MdOutlinedButtonEl>
                        </div>
                      </MdOutlinedCardEl>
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
          <p className="m3-body-large text-onSurfaceVariant">
            Elegí un tipo de lectura para editar.
          </p>
        )}
      </div>
      )}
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
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <h2 className="m3-headline-small text-primary">Nueva lectura</h2>
      <M3TextField label="Nombre de la lectura" value={name} onValueChange={setName} />
      <M3TextField
        label="Descripción para el catálogo"
        type="textarea"
        rows={3}
        value={description}
        onValueChange={setDescription}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <M3TextField label="Precio en ARS" type="number" value={price} onValueChange={setPrice} />
        <M3TextField
          label="Cantidad de cartas"
          type="number"
          value={cardCount}
          onValueChange={setCardCount}
        />
      </div>
      <M3TextField
        label="Guía de interpretación"
        type="textarea"
        rows={8}
        value={guide}
        onValueChange={setGuide}
      />
      <M3FormError message={error} />
      <MdFilledButtonEl type="submit" disabled={saving}>
        {saving ? "Creando…" : "Crear lectura"}
      </MdFilledButtonEl>
    </form>
  );
}

function AddFieldForm({ typeId, onAdded }: { typeId: string; onAdded: () => void }) {
  const [label, setLabel] = useState("");
  const [field_type, setFieldType] = useState("text");

  const submit = async () => {
    await api.admin.createField(typeId, {
      label,
      field_type,
      required: 1,
    });
    setLabel("");
    onAdded();
  };

  return (
    <div className="mt-4 flex flex-wrap items-end gap-2">
      <div className="min-w-[200px] flex-1">
        <M3TextField
          label="Etiqueta del campo"
          value={label}
          onValueChange={setLabel}
        />
      </div>
      <div className="w-full sm:w-48">
        <M3Select label="Tipo" value={field_type} onValueChange={setFieldType}>
          <MdSelectOptionEl value="text">
            <span slot="headline">Texto</span>
          </MdSelectOptionEl>
          <MdSelectOptionEl value="textarea">
            <span slot="headline">Párrafo</span>
          </MdSelectOptionEl>
          <MdSelectOptionEl value="date">
            <span slot="headline">Fecha</span>
          </MdSelectOptionEl>
        </M3Select>
      </div>
      <MdFilledTonalButtonEl
        type="button"
        onClick={() => {
          if (label.trim()) void submit();
        }}
      >
        Agregar campo
      </MdFilledTonalButtonEl>
    </div>
  );
}

function PreviewForm({ fields, name }: { fields: FieldRow[]; name: string }) {
  return (
    <MdFilledCardEl className="mt-6">
      <h2 className="m3-headline-small text-primary">{name}</h2>
      <div className="mt-6 flex flex-col gap-4">
        {fields.map((f) => (
          <M3TextField
            key={f.id}
            label={f.label + (f.required ? " *" : "")}
            disabled
            value=""
            supportingText={f.placeholder ?? undefined}
            onValueChange={() => {}}
          />
        ))}
      </div>
    </MdFilledCardEl>
  );
}