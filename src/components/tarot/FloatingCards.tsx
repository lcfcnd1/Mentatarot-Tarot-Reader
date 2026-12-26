import type { CSSProperties } from "react";
import { RiderWaiteCardBack } from "./RiderWaiteCardBack";

export function FloatingCards() {
  return (
    <div className="fan-sky" aria-hidden>
      <div className="fan-deck">
        <RiderWaiteCardBack className="fan-master" />
        {[-4, 4, -3, 3, -2, 2, -1, 1, 0].map(i => (
          <div key={i} className="fan-card" style={{
            "--angle": `${i * 16}deg`,
            "--phase": `${(i - 4) * .52}s`,
          } as CSSProperties}>
            <svg viewBox="0 0 200 300"><use href="#rider-back" /></svg>
          </div>
        ))}
      </div>
    </div>
  );
}
