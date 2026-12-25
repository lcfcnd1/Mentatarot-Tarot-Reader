import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { TarotCard } from "../components/tarot/TarotCard";

type Card = { name: string; orientation: string };
type Content = {
  titulo: string;
  intro: string;
  cartas: Array<{ posicion: string; carta: string; orientacion: string; interpretacion: string }>;
  cierre: string;
};

export function ReadingSession() {
  const { orderId } = useParams<{ orderId: string }>();
  const [cards, setCards] = useState<Card[]>([]);
  const [content, setContent] = useState<Content | null>(null);
  const [error, setError] = useState("");
  const [phase, setPhase] = useState<"draw" | "reading">("draw");
  const [revealed, setRevealed] = useState(0);

  useEffect(() => {
    if (!orderId) return;
    (async () => {
      try {
        const { reading } = await api.generate(orderId);
        setCards(reading.cards as Card[]);
        setContent(reading.content as Content);
      } catch (e) {
        setError(e instanceof Error ? e.message : "No pudimos generar la lectura.");
      }
    })();
  }, [orderId]);

  useEffect(() => {
    if (revealed >= cards.length && cards.length > 0) {
      const t = setTimeout(() => setPhase("reading"), 600);
      return () => clearTimeout(t);
    }
  }, [revealed, cards.length]);

  if (error) {
    return (
      <div className="mx-auto max-w-lg text-center">
        <p className="text-red-300">{error}</p>
        <button
          type="button"
          className="m3-tonal-button mt-6"
          onClick={() => window.location.reload()}
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (!cards.length || !content) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-onSurfaceVariant">
        Barajando el mazo…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      {phase === "draw" && (
        <>
          <h1 className="font-display text-center text-3xl text-primary">Tus cartas</h1>
          <p className="mt-2 text-center text-sm text-onSurfaceVariant">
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
            <h1 className="font-display text-4xl text-primary">{content.titulo}</h1>
            <p className="mt-4 text-onSurfaceVariant">{content.intro}</p>
          </header>
          {content.cartas.map((block) => (
            <section key={block.posicion} className="m3-filled-card rounded-m3-lg">
              <h2 className="font-display text-xl text-tertiary">
                {block.posicion} — {block.carta}{" "}
                <span className="text-sm text-onSurfaceVariant">({block.orientacion})</span>
              </h2>
              <p className="mt-3 leading-relaxed text-onSurface">{block.interpretacion}</p>
            </section>
          ))}
          <p className="text-center text-onSurfaceVariant">{content.cierre}</p>
          <div className="flex justify-center pt-4">
            <Link to="/historial" className="m3-outlined-button">
              Ir al historial
            </Link>
          </div>
        </article>
      )}
    </div>
  );
}