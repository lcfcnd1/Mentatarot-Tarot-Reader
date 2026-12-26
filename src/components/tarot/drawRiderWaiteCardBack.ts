/** Dibuja el dorso Rider-Waite procedural (512×768 o cualquier 2:3). */
export function drawRiderWaiteCardBack(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  const w = width;
  const h = height;
  ctx.clearRect(0, 0, w, h);

  const gold = "#e6c77e";
  const goldLight = "#ffe7b0";
  const mint = "#8fd8be";
  const bodyA = "#1f5344";
  const bodyB = "#161d1b";
  const bodyC = "#0e1513";
  const borderBrown = "#544419";

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, bodyA);
  bg.addColorStop(0.45, bodyB);
  bg.addColorStop(1, bodyC);
  ctx.fillStyle = bg;
  roundRect(ctx, w * 0.02, h * 0.013, w * 0.96, h * 0.974, w * 0.07);
  ctx.fill();

  strokeRoundRect(ctx, w * 0.02, h * 0.013, w * 0.96, h * 0.974, w * 0.07, gold, w * 0.012);
  strokeRoundRect(
    ctx,
    w * 0.07,
    h * 0.047,
    w * 0.86,
    h * 0.906,
    w * 0.05,
    borderBrown,
    w * 0.007,
  );
  strokeRoundRect(ctx, w * 0.11, h * 0.073, w * 0.78, h * 0.854, w * 0.04, mint, w * 0.003);

  const glow = ctx.createRadialGradient(w * 0.5, h * 0.42, 0, w * 0.5, h * 0.42, w * 0.38);
  glow.addColorStop(0, "rgba(143, 216, 190, 0.28)");
  glow.addColorStop(1, "rgba(143, 216, 190, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const corners: [number, number][] = [
    [w * 0.19, h * 0.13],
    [w * 0.81, h * 0.13],
    [w * 0.19, h * 0.87],
    [w * 0.81, h * 0.87],
  ];
  for (const [cx, cy] of corners) {
    drawCornerFlourish(ctx, cx, cy, w * 0.055, gold);
  }

  const cx = w * 0.5;
  const cy = h * 0.43;
  ctx.strokeStyle = borderBrown;
  ctx.lineWidth = w * 0.005;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.arc(cx, cy, w * 0.26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = gold;
  ctx.lineWidth = w * 0.006;
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  ctx.arc(cx, cy, w * 0.19, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  for (let deg = 0; deg < 360; deg += 45) {
    const rad = (deg * Math.PI) / 180;
    const r0 = w * 0.19;
    const r1 = w * 0.24;
    ctx.strokeStyle = mint;
    ctx.lineWidth = w * 0.003;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(rad) * r0, cy - Math.cos(rad) * r0);
    ctx.lineTo(cx + Math.sin(rad) * r1, cy - Math.cos(rad) * r1);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  drawSun(ctx, cx, cy - h * 0.07, w * 0.045, gold);
  drawCrescent(ctx, cx - w * 0.06, cy + h * 0.1, w * 0.05, goldLight);
  drawStar(ctx, cx, cy, w * 0.09, gold, goldLight);

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const rr = w * 0.11 + (i % 3) * w * 0.012;
    ctx.fillStyle = i % 2 === 0 ? gold : mint;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, w * 0.004, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = bodyA;
  ctx.globalAlpha = 0.88;
  roundRect(ctx, w * 0.25, h * 0.83, w * 0.5, h * 0.065, w * 0.02);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = gold;
  ctx.font = `600 ${w * 0.05}px "Cormorant Garamond", Georgia, serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("✦  ✦  ✦", w * 0.5, h * 0.862);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function strokeRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: string,
  lineWidth: number,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  roundRect(ctx, x, y, w, h, r);
  ctx.stroke();
}

function drawCornerFlourish(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  ctx.strokeStyle = color;
  ctx.lineWidth = size * 0.12;
  ctx.beginPath();
  ctx.moveTo(x - size, y - size * 0.5);
  ctx.lineTo(x, y - size);
  ctx.lineTo(x + size, y - size * 0.5);
  ctx.moveTo(x - size, y + size * 0.5);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x + size, y + size * 0.5);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, size * 0.18, 0, Math.PI * 2);
  ctx.fill();
}

function drawSun(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = r * 0.22;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2);
    ctx.lineTo(x + Math.cos(a) * r * 1.9, y + Math.sin(a) * r * 1.9);
    ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrescent(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.arc(x, y, r, 0.4, Math.PI * 2 - 0.4);
  ctx.arc(x + r * 0.45, y, r * 0.78, Math.PI * 2 - 0.5, 0.5, true);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outer: number,
  color: string,
  innerColor: string,
) {
  const inner = outer * 0.42;
  const grad = ctx.createRadialGradient(x, y, 0, x, y, outer);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(1, color);
  ctx.fillStyle = grad;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? outer : inner;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

export function canUseWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}