import { useEffect, useRef } from "react";
import {
  AmbientLight,
  CanvasTexture,
  Clock,
  DirectionalLight,
  Group,
  LinearMipmapLinearFilter,
  Mesh,
  MeshLambertMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from "three";
import { drawRiderWaiteCardBack } from "./drawRiderWaiteCardBack";
import "./tarot-fan-3d.css";

const CARD_COUNT = 8;
const TEXTURE_W = 512;
const TEXTURE_H = 768;
const FAN_MIN_DEG = -42;
const FAN_MAX_DEG = 42;
const Z_STEP = 0.065;

type CardBase = {
  pivot: Group;
  mesh: Mesh;
  baseAngle: number;
  baseOz: number;
  cardH: number;
  phase: number;
};

function deg(v: number) {
  return (v * Math.PI) / 180;
}

function createSharedTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = TEXTURE_W;
  canvas.height = TEXTURE_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2d");
  drawRiderWaiteCardBack(ctx, TEXTURE_W, TEXTURE_H);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  return texture;
}

function fanMetrics(width: number, height: number) {
  const aspect = width / height;
  const portrait = aspect < 1;
  const narrow = portrait && aspect < 0.52;

  const cardW = narrow ? 0.56 : portrait ? 0.68 : 0.96;
  const cardH = cardW * 1.5;

  const fov = narrow ? 34 : portrait ? 36 : 40;
  let camZ = portrait ? 8.4 : 6.2;
  if (narrow) camZ = 9.6;
  camZ += (1 - Math.min(aspect, 1)) * 0.55;

  const groupScale = narrow ? 0.9 : portrait ? 0.98 : 1.14;
  const groupY = narrow ? -0.28 : portrait ? -0.18 : 0.02;
  const tiltX = portrait ? 0.1 : 0.085;
  const pivotArc = narrow ? 0.42 : portrait ? 0.32 : 0.22;

  return { aspect, portrait, narrow, cardW, cardH, fov, camZ, groupScale, groupY, tiltX, pivotArc };
}

function layoutCards(
  group: Group,
  geometry: PlaneGeometry,
  material: MeshLambertMaterial,
  cardW: number,
  cardH: number,
  pivotArc: number,
): CardBase[] {
  const bases: CardBase[] = [];

  for (let i = 0; i < CARD_COUNT; i++) {
    const t = i / (CARD_COUNT - 1);
    const angleDeg = FAN_MIN_DEG + t * (FAN_MAX_DEG - FAN_MIN_DEG);
    const baseAngle = deg(angleDeg);
    const baseOz = i * Z_STEP;

    const pivot = new Group();
    pivot.position.x = Math.sin(baseAngle) * pivotArc;
    pivot.position.z = -Math.cos(baseAngle) * pivotArc * 0.22;
    pivot.rotation.y = baseAngle;

    const mesh = new Mesh(geometry, material);
    mesh.scale.set(cardW, cardH, 1);
    mesh.position.set(0, cardH / 2, baseOz);
    mesh.renderOrder = i;

    pivot.add(mesh);
    group.add(pivot);

    bases.push({ pivot, mesh, baseAngle, baseOz, cardH, phase: i * 0.85 });
  }
  return bases;
}

function aimCamera(camera: PerspectiveCamera, metrics: ReturnType<typeof fanMetrics>) {
  camera.fov = metrics.fov;
  camera.position.set(0, 0.18, metrics.camZ);
  camera.lookAt(0, metrics.groupY + 0.55, 0.35);
  camera.updateProjectionMatrix();
}

export function TarotFanScene3D() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new Scene();
    const camera = new PerspectiveCamera(40, 1, 0.1, 50);

    const renderer = new WebGLRenderer({
      alpha: true,
      antialias: window.innerWidth >= 768,
      powerPreference: "low-power",
      stencil: false,
      depth: true,
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.sortObjects = true;
    host.appendChild(renderer.domElement);

    const geometry = new PlaneGeometry(1, 1);
    const texture = createSharedTexture();
    const material = new MeshLambertMaterial({
      map: texture,
      transparent: false,
    });

    const fanGroup = new Group();
    fanGroup.rotation.x = deg(8);
    scene.add(fanGroup);

    let metrics = fanMetrics(host.clientWidth || 390, host.clientHeight || 844);
    let cardBases = layoutCards(
      fanGroup,
      geometry,
      material,
      metrics.cardW,
      metrics.cardH,
      metrics.pivotArc,
    );

    const applyMetrics = (m: ReturnType<typeof fanMetrics>) => {
      fanGroup.position.y = m.groupY;
      fanGroup.scale.setScalar(m.groupScale);
      fanGroup.rotation.x = m.tiltX;
      aimCamera(camera, m);
    };
    applyMetrics(metrics);

    const ambient = new AmbientLight(0xbfc9c3, 0.58);
    scene.add(ambient);
    const key = new DirectionalLight(0xe6c77e, 1);
    key.position.set(2.5, 4, 3);
    scene.add(key);
    const fill = new PointLight(0x8fd8be, 0.48, 20);
    fill.position.set(-2, 1.5, 2.5);
    scene.add(fill);

    const clock = new Clock();
    let frame = 0;
    let running = true;
    let visible = document.visibilityState === "visible";
    const baseGroupY = () => metrics.groupY;

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      const next = fanMetrics(w, h);
      const cardSizeChanged =
        Math.abs(next.cardW - metrics.cardW) > 0.001 ||
        Math.abs(next.pivotArc - metrics.pivotArc) > 0.001;

      if (cardSizeChanged) {
        fanGroup.clear();
        cardBases = layoutCards(
          fanGroup,
          geometry,
          material,
          next.cardW,
          next.cardH,
          next.pivotArc,
        );
      }
      metrics = next;
      applyMetrics(metrics);
      renderer.setSize(w, h, false);
    };
    resize();

    const renderOnce = () => {
      renderer.render(scene, camera);
    };

    const tick = () => {
      if (!running || !visible) return;
      const t = clock.getElapsedTime();
      const breathe = Math.sin(t * 0.45) * 0.028;
      fanGroup.position.y = baseGroupY() + breathe;
      fanGroup.rotation.z = Math.sin(t * 0.18) * 0.012;

      for (const b of cardBases) {
        b.pivot.rotation.y = b.baseAngle + Math.sin(t * 0.28 + b.phase) * 0.012;
        b.mesh.position.z = b.baseOz;
        b.mesh.position.y = b.cardH / 2 + Math.sin(t * 0.5 + b.phase) * 0.012;
        b.mesh.rotation.z = Math.sin(t * 0.35 + b.phase) * 0.008;
        b.mesh.rotation.x = Math.sin(t * 0.3 + b.phase) * 0.006;
      }
      renderOnce();
      frame = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      visible = document.visibilityState === "visible";
      if (visible && running && !reducedMotion) {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(tick);
      }
    };

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);

    if (reducedMotion) {
      renderOnce();
    } else {
      frame = requestAnimationFrame(tick);
    }

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      fanGroup.clear();
      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="tarot-fan-3d" ref={hostRef} aria-hidden>
      {/* canvas inserted by Three.js */}
    </div>
  );
}