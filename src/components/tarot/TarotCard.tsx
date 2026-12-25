import { useState } from "react";

export function TarotCard({
  name,
  reversed,
  revealed,
  onRevealed,
}: {
  name: string;
  reversed?: boolean;
  revealed?: boolean;
  onRevealed?: () => void;
}) {
  const [flipped, setFlipped] = useState(Boolean(revealed));

  const handleFlip = () => {
    if (flipped) return;
    setFlipped(true);
    onRevealed?.();
  };

  return (
    <button
      type="button"
      className="tarot-card-scene h-[180px] w-[120px] shrink-0"
      onClick={handleFlip}
      aria-label={flipped ? `Carta ${name}` : "Revelar carta"}
    >
      <div
        className={`tarot-card-inner ${flipped ? "is-flipped" : ""} ${reversed ? "is-reversed" : ""}`}
      >
        <div className="tarot-card-face tarot-card-back">
          <span className="text-2xl text-tertiary">✦</span>
        </div>
        <div className="tarot-card-face tarot-card-front">
          <p className="font-display text-sm font-semibold leading-tight text-onPrimaryContainer">
            {name}
          </p>
          {reversed && (
            <p className="mt-2 text-[10px] uppercase tracking-wide text-tertiary">
              Invertida
            </p>
          )}
        </div>
      </div>
    </button>
  );
}