import { assertNoBannedMention } from "./no-ai-guard";

export type ReadingContent = {
  titulo: string;
  intro: string;
  cartas: Array<{
    posicion: string;
    carta: string;
    orientacion: string;
    interpretacion: string;
  }>;
  cierre: string;
};

export function parseReadingContent(raw: unknown, cardCount: number): ReadingContent {
  const parsed = raw as ReadingContent;
  const validText = (v: unknown) => typeof v === "string" && v.trim().length > 0;
  if (
    !parsed ||
    ![parsed.titulo, parsed.intro, parsed.cierre].every(validText) ||
    !Array.isArray(parsed.cartas) ||
    parsed.cartas.length !== cardCount ||
    !parsed.cartas.every(
      (card) =>
        card &&
        [card.posicion, card.carta, card.orientacion, card.interpretacion].every(validText),
    )
  ) {
    throw new Error("La lectura está incompleta.");
  }
  assertNoBannedMention(JSON.stringify(parsed), "lectura");
  return parsed;
}