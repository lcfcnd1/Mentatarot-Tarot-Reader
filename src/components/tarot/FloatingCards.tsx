import type { CSSProperties } from "react";
import "./floating-cards.css";
import { RiderWaiteCardBack } from "./RiderWaiteCardBack";

/** 7 cartas en abanico simétrico detrás del hero */
const FAN_CARDS = [
  { id: 0, rotate: -32, z: 1, scale: 0.82, dur: 9.2, delay: 0 },
  { id: 1, rotate: -20, z: 2, scale: 0.9, dur: 8.6, delay: 0.6 },
  { id: 2, rotate: -10, z: 3, scale: 0.95, dur: 8.2, delay: 1.1 },
  { id: 3, rotate: 0, z: 5, scale: 1, dur: 7.8, delay: 0.3 },
  { id: 4, rotate: 10, z: 4, scale: 0.95, dur: 8.4, delay: 0.9 },
  { id: 5, rotate: 20, z: 3, scale: 0.9, dur: 9, delay: 1.4 },
  { id: 6, rotate: 32, z: 2, scale: 0.82, dur: 9.4, delay: 0.2 },
] as const;

export function FloatingCards() {
  return (
    <div className="card-fan-scene" aria-hidden>
      <div className="card-fan">
        {FAN_CARDS.map((c) => (
          <div
            key={c.id}
            className="card-fan__card"
            style={
              {
                "--fan-rotate": `${c.rotate}deg`,
                "--fan-scale": c.scale,
                "--fan-z": c.z,
                "--fan-dur": `${c.dur}s`,
                "--fan-delay": `${c.delay}s`,
              } as CSSProperties
            }
          >
            <RiderWaiteCardBack className="card-fan__art" />
          </div>
        ))}
      </div>
    </div>
  );
}