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

type CardBase = {
  mesh: Mesh;
  oy: number;
  ox: number;
  oz: number;
  ry: number;
  rx: number;
  phase: number;
};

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

function layoutCards(
  group: Group,
  geometry: PlaneGeometry,
  material: MeshLambertMaterial,
): CardBase[] {
  const bases: CardBase[] = [];
  const spread = 1.22;
  const cardW = 1.58;
  const cardH = cardW * 1.5;

  for (let i = 0; i < CARD_COUNT; i++) {
    const u = i / (CARD_COUNT - 1);
    const angle = (u - 0.5) * spread;
    const depth = Math.cos(angle * 0.9);

    const mesh = new Mesh(geometry, material);
    mesh.scale.set(cardW, cardH, 1);

    const ox = Math.sin(angle) * 2.95;
    const oy = -0.48 + depth * 0.38 + (1 - Math.abs(u - 0.5) * 2) * 0.22;
    const oz = -depth * 0.88 - Math.abs(angle) * 0.32;
    const ry = -angle * 1.05;
    const rx = 0.14 - Math.abs(angle) * 0.06;

    mesh.position.set(ox, oy, oz);
    mesh.rotation.set(rx, ry, 0);

    group.add(mesh);
    bases.push({ mesh, oy, ox, oz, ry, rx, phase: i * 0.9 });
  }
  return bases;
}

export function TarotFanScene3D() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isWide = window.innerWidth >= 768;

    const scene = new Scene();
    const camera = new PerspectiveCamera(isWide ? 40 : 46, 1, 0.1, 40);
    camera.position.set(0, 0.22, isWide ? 5.15 : 4.75);
    camera.lookAt(0, 0.05, 0);

    const renderer = new WebGLRenderer({
      alpha: true,
      antialias: isWide,
      powerPreference: "low-power",
      stencil: false,
      depth: true,
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    host.appendChild(renderer.domElement);

    const geometry = new PlaneGeometry(1, 1);
    const texture = createSharedTexture();
    const material = new MeshLambertMaterial({
      map: texture,
      transparent: false,
    });

    const fanGroup = new Group();
    fanGroup.position.y = isWide ? 0.15 : 0.05;
    fanGroup.scale.setScalar(isWide ? 1.22 : 1.1);
    scene.add(fanGroup);

    const cardBases = layoutCards(fanGroup, geometry, material);

    const ambient = new AmbientLight(0xbfc9c3, 0.55);
    scene.add(ambient);
    const key = new DirectionalLight(0xe6c77e, 0.95);
    key.position.set(2.5, 4, 3);
    scene.add(key);
    const fill = new PointLight(0x8fd8be, 0.45, 18);
    fill.position.set(-2, 1.5, 2.5);
    scene.add(fill);

    const clock = new Clock();
    let frame = 0;
    let running = true;
    let visible = document.visibilityState === "visible";

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();

    const renderOnce = () => {
      renderer.render(scene, camera);
    };

    const tick = () => {
      if (!running || !visible) return;
      const t = clock.getElapsedTime();
      for (const b of cardBases) {
        const bob = Math.sin(t * 0.55 + b.phase) * 0.055;
        const sway = Math.sin(t * 0.38 + b.phase * 1.1) * 0.025;
        b.mesh.position.y = b.oy + bob;
        b.mesh.position.x = b.ox + sway * 0.35;
        b.mesh.rotation.y = b.ry + Math.sin(t * 0.32 + b.phase) * 0.04;
        b.mesh.rotation.x = b.rx + Math.cos(t * 0.28 + b.phase) * 0.022;
        b.mesh.rotation.z = Math.sin(t * 0.22 + b.phase) * 0.018;
      }
      fanGroup.rotation.y = Math.sin(t * 0.14) * 0.08;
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