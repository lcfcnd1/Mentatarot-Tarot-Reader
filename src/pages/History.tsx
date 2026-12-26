import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../lib/api";
import {
  MdFilledCardEl,
  MdListEl,
  MdListItemEl,
  MdTextButtonEl,
} from "../material/mwc";

export function HistoryList() {
  const navigate = useNavigate();
  const [items, setItems] = useState<
    Array<{ id: string; reading_name: string; created_at: string }>
  >([]);

  useEffect(() => {
    api.readings().then((r) => setItems(r.readings));
  }, []);

  return (
    <div>
      <h1 className="m3-headline-medium text-primary">Tu historial</h1>
      <p className="m3-body-large mt-2 text-onSurfaceVariant">
        Todas las lecturas que ya recibiste.
      </p>
      <MdListEl className="mt-8">
        {items.map((r) => (
          <MdListItemEl
            key={r.id}
            type="button"
            onClick={() => navigate(`/historial/${r.id}`)}
          >
            <div slot="headline" className="m3-title-medium text-onSurface">
              {r.reading_name}
            </div>
            <div slot="supporting-text" className="m3-body-small text-onSurfaceVariant">
              {new Date(r.created_at).toLocaleDateString("es-AR")}
            </div>
          </MdListItemEl>
        ))}
      </MdListEl>
      {!items.length && (
        <p className="m3-body-large mt-4 text-onSurfaceVariant">
          Todavía no tenés lecturas guardadas.
        </p>
      )}
    </div>
  );
}

export function HistoryDetail() {
  const { readingId } = useParams<{ readingId: string }>();
  const navigate = useNavigate();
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
    return <p className="m3-body-large text-onSurfaceVariant">Cargando lectura…</p>;
  }

  const { content } = data;
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <MdTextButtonEl onClick={() => navigate("/historial")}>← Historial</MdTextButtonEl>
      <h1 className="m3-display-small text-primary">{content.titulo}</h1>
      <p className="m3-body-medium text-onSurfaceVariant">{data.reading_name}</p>
      <p className="m3-body-large text-onSurfaceVariant">{content.intro}</p>
      {content.cartas.map((block) => (
        <MdFilledCardEl key={block.posicion}>
          <h2 className="m3-title-large text-tertiary">
            {block.posicion} — {block.carta}
          </h2>
          <p className="m3-body-large mt-3 text-onSurface">{block.interpretacion}</p>
        </MdFilledCardEl>
      ))}
      <p className="m3-body-large text-center text-onSurfaceVariant">{content.cierre}</p>
    </article>
  );
}