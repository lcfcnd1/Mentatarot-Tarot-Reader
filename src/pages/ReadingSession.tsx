import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, ApiError } from "../lib/api";
import { TarotCard } from "../components/tarot/TarotCard";
import {
  MdFilledCardEl,
  MdFilledTonalButtonEl,
  MdOutlinedButtonEl,
  MdCircularProgressEl,
} from "../material/mwc";

type Card = { name: string; orientation: string };
type Content = {
  titulo: string;
  intro: string;
  cartas: Array<{ posicion: string; carta: string; orientacion: string; interpretacion: string }>;
  cierre: string;
};

export function ReadingSession() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const [cards, setCards] = useState<Card[]>([]);
  const [content, setContent] = useState<Content | null>(null);
  const [error, setError] = useState("");
  const [phase, setPhase] = useState<"draw" | "reading">("draw");
  const [revealed, setRevealed] = useState(0);

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;
    setCards([]);
    setContent(null);
    setRevealed(0);
    setPhase("draw");
    setError("");
    const timer = window.setTimeout(async () => {
      try {
        const { reading } = await api.generate(orderId);
        if (cancelled) return;
        setCards(reading.cards as Card[]);
        setContent(reading.content as Content);
      } catch (e) {
        if (cancelled) return;
        if (e instanceof ApiError && e.status === 409) {
          navigate(`/pago/estado?order=${orderId}`, {replace:true});
          return;
        }
        setError(e instanceof Error ? e.message : "No pudimos generar la lectura.");
      }
    }, 0);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [orderId, navigate]);

  useEffect(() => {
    if (revealed >= cards.length && cards.length > 0) {
      const t = setTimeout(() => setPhase("reading"), 600);
      return () => clearTimeout(t);
    }
  }, [revealed, cards.length]);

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
    <div className="mx-auto max-w-3xl">
      {phase === "draw" && (
        <>
          <h1 className="m3-headline-medium text-center text-primary">Tus cartas</h1>
          <p className="m3-body-medium mt-2 text-center text-onSurfaceVariant">
            Tocá cada carta para revelarla.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            {cards.map((c, i) => (
              <TarotCard
                key={`${c.name}-${i}`}
                name={c.name}
                reversed={c.orientation === "invertida"}
                onRevealed={() => setRevealed((n) => n + 1)}
              />
            ))}
          </div>
        </>
      )}

      {phase === "reading" && (
        <article className="space-y-6">
          <header className="text-center">
            <h1 className="m3-display-small text-primary">{content.titulo}</h1>
            <p className="m3-body-large mt-4 text-onSurfaceVariant">{content.intro}</p>
          </header>
          {content.cartas.map((block) => (
            <MdFilledCardEl key={block.posicion}>
              <h2 className="m3-title-large text-tertiary">
                {block.posicion} — {block.carta}{" "}
                <span className="m3-body-small text-onSurfaceVariant">({block.orientacion})</span>
              </h2>
              <p className="m3-body-large mt-3 leading-relaxed text-onSurface">
                {block.interpretacion}
              </p>
            </MdFilledCardEl>
          ))}
          <p className="m3-body-large text-center text-onSurfaceVariant">{content.cierre}</p>
          <div className="flex justify-center pt-4">
            <MdOutlinedButtonEl onClick={() => navigate("/historial")}>
              Ir al historial
            </MdOutlinedButtonEl>
          </div>
        </article>
      )}
    </div>
  );
}