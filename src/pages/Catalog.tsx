import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";

type ReadingType = {
  id: string;
  name: string;
  description: string;
  price_ars: number;
  card_count: number;
};

function formatArs(n: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(n);
}

export function Catalog() {
  const [types, setTypes] = useState<ReadingType[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .readingTypes()
      .then((r) => setTypes(r.types))
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div>
      <h1 className="font-display text-3xl text-primary">Elegí tu lectura</h1>
      <p className="mt-2 text-onSurfaceVariant">
        Todas las tiradas son personalizadas según lo que nos contés.
      </p>
      {error && <p className="mt-4 text-red-300">{error}</p>}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {types.map((t) => (
          <article key={t.id} className="m3-outlined-card flex flex-col">
            <h2 className="font-display text-xl text-onSurface">{t.name}</h2>
            <p className="mt-2 flex-1 text-sm text-onSurfaceVariant">{t.description}</p>
            <p className="mt-4 text-sm text-tertiary">
              {t.card_count} cartas · {formatArs(t.price_ars)}
            </p>
            <Link to={`/lecturas/${t.id}`} className="m3-filled-button mt-4 text-center">
              Comenzar
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
