import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, ApiError } from "../lib/api";
import { ClientReadingView } from "../components/reading/ClientReadingView";
import type { ReadingCardView, ReadingContentView } from "../lib/reading-display";
import {
  MdFilledTonalButtonEl,
  MdCircularProgressEl,
} from "../material/mwc";

export function ReadingSession() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const [cards, setCards] = useState<ReadingCardView[]>([]);
  const [content, setContent] = useState<ReadingContentView | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;
    setCards([]);
    setContent(null);
    setError("");
    const timer = window.setTimeout(async () => {
      try {
        const { reading } = await api.generate(orderId);
        if (cancelled) return;
        setCards(reading.cards as ReadingCardView[]);
        setContent(reading.content as ReadingContentView);
      } catch (e) {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 409) {
          navigate(`/pago/estado?order=${orderId}`, { replace: true });
          return;
        }
        setError(e instanceof Error ? e.message : "No pudimos generar la lectura.");
      }
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [orderId, navigate]);

  if (error) {
    return (
      <div className="mx-auto max-w-lg text-center">
        <p className="m3-body-large m3-text-error">{error}</p>
        <MdFilledTonalButtonEl className="mt-6" onClick={() => window.location.reload()}>
          Reintentar
        </MdFilledTonalButtonEl>
      </div>
    );
  }

  if (!cards.length || !content) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-onSurfaceVariant">
        <MdCircularProgressEl indeterminate />
        <p className="m3-body-large">Barajando el mazo…</p>
      </div>
    );
  }

  return (
    <ClientReadingView
      cards={cards}
      content={content}
      primaryAction={{ label: "Ir al historial", onClick: () => navigate("/historial") }}
    />
  );
}