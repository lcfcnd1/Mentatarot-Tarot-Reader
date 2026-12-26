import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import {
  MdElevatedCardEl,
  MdFilledButtonEl,
  MdCircularProgressEl,
  M3FormError,
} from "../material/mwc";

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
  const navigate = useNavigate();
  const [types, setTypes] = useState<ReadingType[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .readingTypes()
      .then((r) => setTypes(r.types))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="m3-headline-medium text-primary">Elegí tu lectura</h1>
      <p className="m3-body-large mt-2 text-onSurfaceVariant">
        Todas las tiradas son personalizadas según lo que nos contés.
      </p>
      {loading && (
        <div className="mt-8 flex justify-center">
          <MdCircularProgressEl indeterminate />
        </div>
      )}
      <M3FormError message={error} />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {types.map((t) => (
          <MdElevatedCardEl key={t.id} className="flex flex-col">
            <h2 className="m3-headline-small text-onSurface">{t.name}</h2>
            <p className="m3-body-medium mt-2 flex-1 text-onSurfaceVariant">{t.description}</p>
            <p className="m3-label-large mt-4 text-tertiary">
              {t.card_count} cartas · {formatArs(t.price_ars)}
            </p>
            <MdFilledButtonEl className="mt-4" onClick={() => navigate(`/lecturas/${t.id}`)}>
              Comenzar
            </MdFilledButtonEl>
          </MdElevatedCardEl>
        ))}
      </div>
    </div>
  );
}