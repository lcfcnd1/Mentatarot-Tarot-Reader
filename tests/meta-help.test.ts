import { describe, expect, it } from "vitest";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p: string) => readFileSync(path.join(root, p), "utf8");

describe("meta tags para compartir", () => {
  const html = read("index.html");

  it("incluye Open Graph y Twitter Card completos", () => {
    for (const needle of [
      '<link rel="canonical" href="https://tarot.mentatarot.top/" />',
      'name="theme-color"',
      'property="og:type" content="website"',
      'property="og:site_name" content="MentaTarot"',
      'property="og:locale" content="es_AR"',
      'property="og:url" content="https://tarot.mentatarot.top/"',
      'property="og:image" content="https://tarot.mentatarot.top/og-image.png"',
      'property="og:image:width" content="1200"',
      'property="og:image:height" content="630"',
      'property="og:image:alt"',
      'name="twitter:card" content="summary_large_image"',
      'name="twitter:image" content="https://tarot.mentatarot.top/og-image.png"',
    ]) {
      expect(html, needle).toContain(needle);
    }
  });

  it("no menciona rioplatense en el HTML", () => {
    expect(html.toLowerCase()).not.toContain("rioplatense");
  });

  it("tiene la imagen social PNG de 1200x630", () => {
    const png = readFileSync(path.join(root, "public/og-image.png"));
    expect(png.subarray(1, 4).toString("ascii")).toBe("PNG");
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
    expect(statSync(path.join(root, "public/og-image.png")).size).toBeLessThan(500 * 1024);
  });
});

describe("sección Ayuda", () => {
  it("está dentro de las rutas protegidas y en la navegación autenticada", () => {
    const routes = read("src/InnerRoutes.tsx");
    const guarded = routes.slice(routes.indexOf("<ProtectedRoute>"), routes.lastIndexOf("</Route>"));
    expect(guarded).toContain('path="/ayuda"');
    expect(routes.split('path="/ayuda"').length - 1).toBe(1);
    expect(read("src/components/layout/AppShell.tsx")).toContain('path: "/ayuda"');
  });

  it("explica los pasos y enlaza a WhatsApp en una pestaña nueva", () => {
    const help = read("src/pages/Help.tsx");
    for (const step of [
      "Elegí tu lectura",
      "Completá tus datos y tu consulta",
      "Confirmá tu pago con Mercado Pago",
      "Recibí tu lectura Rider-Waite",
      "Consultá tus lecturas cuando quieras",
    ]) {
      expect(help).toContain(step);
    }
    expect(help).toContain("https://wa.me/543426397163");
    expect(help).toContain('target="_blank"');
    expect(help).toContain('rel="noopener noreferrer"');
    expect(help.toLowerCase()).not.toContain("rioplatense");
  });
});
