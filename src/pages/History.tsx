import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../lib/api";

export function HistoryList() {
  const [items, setItems] = useState<
    Array<{ id: string; reading_name: string; created_at: string }>
  >([]);

  useEffect(() => {
    api.readings().then((r) => setItems(r.readings));
  }, []);

  return (
    <div>
      <h1 className="font-display text-3xl text-primary">Tu historial</h1>
      <p className="mt-2 text-onSurfaceVariant">Todas las lecturas que ya recibiste.</p>
      <ul className="mt-8 space-y-3">
        {items.map((r) => (
          <li key={r.id}>
            <Link
              to={`/historial/${r.id}`}
              className="m3-outlined-card flex min-h-12 items-center justify-between"
            >
              <span className="font-medium text-onSurface">{r.reading_name}</span>
              <span className="text-sm text-onSurfaceVariant">
                {new Date(r.created_at).toLocaleDateString("es-AR")}
              </span>
            </Link>
          </li>
        ))}
        {!items.length && (
          <p className="text-onSurfaceVariant">Todavía no tenés lecturas guardadas.</p>
        )}
      </ul>
    </div>
  );
}

export function HistoryDetail() {
  const { readingId } = useParams<{ readingId: string }>();
  const [data, setData] = useState<{
    reading_name: string;
    content: {
      titulo: string;
      intro: string;
      cartas: Array<{ posicion: string; carta: string; orientacion: string; interpretacion: string }>;
      cierre: string;
    };
  } | null>(null);

  useEffect(() => {
    if (!readingId) return;
    api.reading(readingId).then((r) => setData(r.reading as typeof data));
  }, [readingId]);

  if (!data) {
    return <p className="text-onSurfaceVariant">Cargando lectura…</p>;
  }

  const { content } = data;
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Link to="/historial" className="text-sm text-primary">
        ← Historial
      </Link>
      <h1 className="font-display text-4xl text-primary">{content.titulo}</h1>
      <p className="text-sm text-onSurfaceVariant">{data.reading_name}</p>
      <p className="text-onSurfaceVariant">{content.intro}</p>
      {content.cartas.map((block) => (
        <section key={block.posicion} className="m3-filled-card rounded-m3-lg">
          <h2 className="font-display text-xl text-tertiary">
            {block.posicion} — {block.carta}
          </h2>
          <p className="mt-3 text-onSurface">{block.interpretacion}</p>
        </section>
      ))}
      <p className="text-center text-onSurfaceVariant">{content.cierre}</p>
    </article>
  );
}