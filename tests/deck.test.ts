import { describe, expect, it } from "vitest";
import {
  FULL_DECK,
  drawSpread,
  cryptoRandomBytes,
} from "../shared/rider-waite";

describe("Rider-Waite deck", () => {
  it("tiene 78 cartas únicas", () => {
    expect(FULL_DECK.length).toBe(78);
    expect(new Set(FULL_DECK).size).toBe(78);
  });

  it("no repite cartas en una tirada", () => {
    const bytes = cryptoRandomBytes(2048);
    const spread = drawSpread(5, bytes);
    const names = spread.map((c) => c.name);
    expect(new Set(names).size).toBe(5);
  });

  it("asigna orientación derecha o invertida", () => {
    const bytes = cryptoRandomBytes(2048);
    const spread = drawSpread(3, bytes);
    for (const card of spread) {
      expect(["derecha", "invertida"]).toContain(card.orientation);
    }
  });
});