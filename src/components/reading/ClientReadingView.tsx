import { useEffect, useMemo, useState } from "react";
import { TarotCard } from "../tarot/TarotCard";
import {
  MdFilledCardEl,
  MdFilledTonalButtonEl,
  MdOutlinedButtonEl,
} from "../../material/mwc";
import type { ReadingCardView, ReadingContentView } from "../../lib/reading-display";
import { ReadingCardSpread, spreadCardsFromReading } from "./ReadingCardSpread";

type Props = {
  cards: ReadingCardView[];
  content: ReadingContentView;
  /** Si es true, saltea el ritual de revelar cartas (historial). */
  skipDraw?: boolean;
  /** Acción principal al finalizar (p. ej. ir al historial). */
  primaryAction?: { label: string; onClick: () => void };
  /** Acción secundaria opcional (p. ej. ajustar datos en pruebas). */
  secondaryAction?: { label: string; onClick: () => void };
};

export function ClientReadingView({
  cards,
  content,
  skipDraw = false,
  primaryAction,
  secondaryAction,
}: Props) {
  const [phase, setPhase] = useState<"draw" | "reading">(skipDraw ? "reading" : "draw");
  const [revealed, setRevealed] = useState(skipDraw ? cards.length : 0);

  const spreadCards = useMemo(
    () => spreadCardsFromReading(cards, content.cartas),
    [cards, content.cartas],
  );

  useEffect(() => {
    setPhase(skipDraw ? "reading" : "draw");
    setRevealed(skipDraw ? cards.length : 0);
  }, [cards, content, skipDraw]);

  useEffect(() => {
    if (skipDraw) return;
    if (revealed >= cards.length && cards.length > 0) {
      const t = setTimeout(() => setPhase("reading"), 600);
      return () => clearTimeout(t);
    }
  }, [revealed, cards.length, skipDraw]);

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
                cardId={c.id}
                reversed={c.orientation === "invertida"}
                onRevealed={() => setRevealed((n) => n + 1)}
              />
            ))}
          </div>
        </>
      )}

      {phase === "reading" && (
        <article className="space-y-6">
          <ReadingCardSpread cards={spreadCards} />
          <header className="text-center">
            <h1 className="m3-display-small text-primary">{content.titulo}</h1>
            <p className="m3-body-large mt-4 text-onSurfaceVariant">{content.intro}</p>
          </header>
          {content.cartas.map((block) => (
            <MdFilledCardEl
              key={block.posicion}
              id={`lectura-carta-${slugAnchor(block.posicion)}`}
            >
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
          {(primaryAction || secondaryAction) && (
            <div className="flex flex-wrap justify-center gap-3 pt-4">
              {secondaryAction && (
                <MdOutlinedButtonEl onClick={secondaryAction.onClick}>
                  {secondaryAction.label}
                </MdOutlinedButtonEl>
              )}
              {primaryAction && (
                <MdFilledTonalButtonEl onClick={primaryAction.onClick}>
                  {primaryAction.label}
                </MdFilledTonalButtonEl>
              )}
            </div>
          )}
        </article>
      )}
    </div>
  );
}

function slugAnchor(posicion: string): string {
  return posicion
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9áéíóúñü-]/gi, "");
}