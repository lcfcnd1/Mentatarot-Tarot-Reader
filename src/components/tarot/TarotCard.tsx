import { useState } from "react";
import { resolveCardImage } from "@shared/card-images";

export function TarotCard({
  name,
  reversed,
  revealed,
  onRevealed,
  cardId,
}: {
  name: string;
  reversed?: boolean;
  revealed?: boolean;
  onRevealed?: () => void;
  cardId?: string;
}) {
  const [flipped, setFlipped] = useState(Boolean(revealed));
  const imageSrc = resolveCardImage({ id: cardId, name });

  const handleFlip = () => {
    if (flipped) return;
    setFlipped(true);
    onRevealed?.();
  };

  return (
    <button
      type="button"
      className="tarot-card-scene h-[210px] w-[130px] shrink-0"
      onClick={handleFlip}
      aria-label={flipped ? `Carta ${name}` : "Revelar carta"}
    >
      <div
        className={`tarot-card-inner ${flipped ? "is-flipped" : ""} ${reversed ? "is-reversed" : ""}`}
      >
        <div className="tarot-card-face tarot-card-back">
          <span className="text-2xl text-tertiary">✦</span>
        </div>
        <div className="tarot-card-face tarot-card-front tarot-card-front--art">
          {imageSrc && flipped ? (
            <img
              src={imageSrc}
              alt=""
              width={400}
              height={690}
              loading="eager"
              decoding="async"
              className="tarot-card-art"
            />
          ) : (
            <p className="font-display text-sm font-semibold leading-tight text-onPrimaryContainer">
              {name}
            </p>
          )}
          {reversed && flipped && (
            <p className="tarot-card-orientation-badge m3-label-small">Invertida</p>
          )}
        </div>
      </div>
    </button>
  );
}