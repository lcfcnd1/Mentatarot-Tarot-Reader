import { describe, expect, it } from "vitest";
import { containsBannedMention, assertNoBannedMention } from "../shared/no-ai-guard";

describe("no-ai-guard", () => {
  it("detecta menciones prohibidas", () => {
    expect(containsBannedMention("Esto usa inteligencia artificial")).toBe(true);
    expect(containsBannedMention("Tu lectura de tarot")).toBe(false);
  });

  it("lanza en lecturas con términos prohibidos", () => {
    expect(() => assertNoBannedMention("Soy un bot", "test")).toThrow();
  });

});