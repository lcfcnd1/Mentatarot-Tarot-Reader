import { resolveCardImage, cardIdFromName } from "@shared/card-images";

export type SpreadCard = {
  name: string;
  orientation: string;
  positionLabel?: string;
  id?: string;
  /** Ancla en la lectura (p. ej. título de posición del contenido). */
  scrollTargetId?: string;
};

function orientationLabel(orientation: string): string {
  if (orientation === "invertida") return "Invertida";
  if (orientation === "derecha") return "Derecha";
  return orientation;
}

export function ReadingCardSpread({ cards }: { cards: SpreadCard[] }) {
  if (!cards.length) return null;

  const scrollTo = (targetId?: string) => {
    if (!targetId) return;
    const el = document.getElementById(targetId);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section
      className="reading-card-spread"
      aria-label="Cartas de la tirada"
    >
      <ul
        className={`mx-auto grid max-w-4xl list-none gap-4 p-0 ${
          cards.length >= 5
            ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-5"
            : "grid-cols-2 min-[390px]:grid-cols-3 sm:flex sm:flex-wrap sm:justify-center"
        }`}
      >
        {cards.map((card, index) => {
          const src = resolveCardImage({ id: card.id, name: card.name });
          const reversed = card.orientation === "invertida";
          const key = `${card.id ?? card.name}-${index}`;
          const interactive = Boolean(card.scrollTargetId);

          return (
            <li key={key} className="flex min-w-0 flex-col items-center">
              <button
                type="button"
                className={`reading-spread-card ${interactive ? "cursor-pointer" : "cursor-default"}`}
                onClick={() => scrollTo(card.scrollTargetId)}
                disabled={!interactive}
                aria-label={
                  interactive
                    ? `Ir a la interpretación de ${card.name}`
                    : `${card.name}, ${orientationLabel(card.orientation)}`
                }
              >
                <div className="reading-spread-art-frame">
                  {src ? (
                    <img
                      src={src}
                      alt=""
                      width={400}
                      height={690}
                      loading="eager"
                      decoding="async"
                      className={`reading-spread-art ${reversed ? "is-inverted" : ""}`}
                    />
                  ) : (
                    <span className="m3-label-medium text-onSurfaceVariant">{card.name}</span>
                  )}
                </div>
              </button>
              {card.positionLabel && (
                <p className="m3-label-large mt-2 text-center text-tertiary">{card.positionLabel}</p>
              )}
              <p className="m3-title-small mt-1 text-center text-primary">{card.name}</p>
              <span
                className={`m3-label-small mt-1 rounded-full px-2 py-0.5 ${
                  reversed
                    ? "bg-tertiaryContainer text-onTertiaryContainer"
                    : "bg-surfaceContainerHigh text-onSurfaceVariant"
                }`}
              >
                {orientationLabel(card.orientation)}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function spreadCardsFromReading(
  drawn: Array<{ name: string; orientation: string; positionLabel?: string; id?: string }>,
  contentCartas: Array<{ posicion: string; carta: string; orientacion: string }>,
): SpreadCard[] {
  return drawn.map((card, index) => {
    const block = contentCartas[index];
    const scrollTargetId = block
      ? `lectura-carta-${slugAnchor(block.posicion)}`
      : undefined;
    const name = card.name || block?.carta || "";
    return {
      name,
      orientation: card.orientation || block?.orientacion || "derecha",
      positionLabel: card.positionLabel ?? block?.posicion,
      id: card.id ?? cardIdFromName(name),
      scrollTargetId,
    };
  });
}

function slugAnchor(posicion: string): string {
  return posicion
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9áéíóúñü-]/gi, "");
}