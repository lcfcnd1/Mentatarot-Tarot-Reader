import { CARD_CATALOG, type CardDefinition } from "./rider-waite";

const nameToId = new Map<string, string>(
  CARD_CATALOG.map((card) => [card.name, card.id]),
);

export function cardIdFromName(name: string): string | undefined {
  return nameToId.get(name.trim());
}

export function cardDefinitionByName(name: string): CardDefinition | undefined {
  const id = cardIdFromName(name);
  if (!id) return undefined;
  return CARD_CATALOG.find((c) => c.id === id);
}

export function cardDefinitionById(id: string): CardDefinition | undefined {
  return CARD_CATALOG.find((c) => c.id === id);
}

/** Ruta pública del arte Rider-Waite en `public/cards/`. */
export function cardImagePath(id: string): string {
  return `/cards/${id}.webp`;
}

export function resolveCardImage(input: { id?: string; name?: string }): string | undefined {
  const id =
    (input.id && cardDefinitionById(input.id) ? input.id : undefined) ??
  cardIdFromName(input.name ?? "");
  if (!id) return undefined;
  return cardImagePath(id);
}