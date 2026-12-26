import { useEffect, useRef } from "react";
import { drawRiderWaiteCardBack } from "./drawRiderWaiteCardBack";
import "./tarot-fan-3d.css";

const CARD_COUNT = 8;

/** Fallback sin WebGL: abanico 2D estático/delicado en canvas. */
export function TarotFanFallback2D() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const off = document.createElement("canvas");
    off.width = 256;
    off.height = 384;
    const octx = off.getContext("2d")!;
    drawRiderWaiteCardBack(octx, 256, 384);

    const cx = w * 0.5;
    const cy = h * 0.48;
    const cardW = Math.min(w * 0.22, h * 0.28);
    const cardH = cardW * 1.5;
    const spread = (84 * Math.PI) / 180;

    for (let i = 0; i < CARD_COUNT; i++) {
      const u = i / (CARD_COUNT - 1);
      const angle = (u - 0.5) * spread;
      const depth = 1 - Math.abs(u - 0.5) * 0.2;

      ctx.save();
      ctx.translate(cx, cy + depth * 8);
      ctx.rotate(angle);
      ctx.translate(0, -cardH * 0.88);
      ctx.globalAlpha = 0.55 + depth * 0.25;
      ctx.drawImage(off, -cardW / 2, -cardH * 0.92, cardW, cardH);
      ctx.restore();
    }
  }, []);

  return <canvas className="tarot-fan-3d__canvas" ref={ref} aria-hidden />;
}