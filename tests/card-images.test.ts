/**
 * @vitest-environment node
 */
import { describe, expect, it } from "vitest";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CARD_CATALOG } from "../shared/rider-waite";
import {
  cardIdFromName,
  cardImagePath,
  resolveCardImage,
  cardDefinitionByName,
} from "../shared/card-images";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cardsDir = path.join(root, "public", "cards");

function isWebp(buf: Buffer): boolean {
  return buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP";
}

describe("imágenes Rider-Waite locales", () => {
  it("tiene 78 cartas en el catálogo", () => {
    expect(CARD_CATALOG.length).toBe(78);
  });

  it("cada carta del catálogo tiene un webp válido en public/cards/", () => {
    for (const card of CARD_CATALOG) {
      const publicPath = cardImagePath(card.id);
      expect(publicPath).toBe(`/cards/${card.id}.webp`);

      const diskPath = path.join(cardsDir, `${card.id}.webp`);
      const buf = readFileSync(diskPath);
      expect(buf.length, card.id).toBeGreaterThan(100);
      expect(isWebp(buf), card.id).toBe(true);
      expect(statSync(diskPath).size, card.id).toBeGreaterThan(0);
    }
  });

  it("resuelve imágenes por id y por nombre en español", () => {
    for (const card of CARD_CATALOG) {
      expect(cardIdFromName(card.name)).toBe(card.id);
      expect(cardDefinitionByName(card.name)?.id).toBe(card.id);
      expect(resolveCardImage({ id: card.id })).toBe(`/cards/${card.id}.webp`);
      expect(resolveCardImage({ name: card.name })).toBe(`/cards/${card.id}.webp`);
    }
  });
});