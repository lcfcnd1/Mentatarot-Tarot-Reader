/** Rider-Waite deck (78 cartas) — nombres en español */

export const MAJOR_ARCANA = [
  "El Loco",
  "El Mago",
  "La Sacerdotisa",
  "La Emperatriz",
  "El Emperador",
  "El Hierofante",
  "Los Enamorados",
  "El Carro",
  "La Fuerza",
  "El Ermitaño",
  "La Rueda de la Fortuna",
  "La Justicia",
  "El Colgado",
  "La Muerte",
  "La Templanza",
  "El Diablo",
  "La Torre",
  "La Estrella",
  "La Luna",
  "El Sol",
  "El Juicio",
  "El Mundo",
] as const;

const MAJOR_WIKI_SUFFIXES = [
  "00 The Fool",
  "01 The Magician",
  "02 The High Priestess",
  "03 The Empress",
  "04 The Emperor",
  "05 The Hierophant",
  "06 The Lovers",
  "07 The Chariot",
  "08 Strength",
  "09 The Hermit",
  "10 Wheel of Fortune",
  "11 Justice",
  "12 The Hanged Man",
  "13 Death",
  "14 Temperance",
  "15 The Devil",
  "16 The Tower",
  "17 The Star",
  "18 The Moon",
  "19 The Sun",
  "20 Judgement",
  "21 The World",
] as const;

const RANKS = [
  "As",
  "Dos",
  "Tres",
  "Cuatro",
  "Cinco",
  "Seis",
  "Siete",
  "Ocho",
  "Nueve",
  "Diez",
  "Sota",
  "Caballero",
  "Reina",
  "Rey",
] as const;

const SUITS = ["Copas", "Oros", "Espadas", "Bastos"] as const;

export type Suit = (typeof SUITS)[number];

const SUIT_ID_SLUG: Record<Suit, string> = {
  Copas: "copas",
  Oros: "oros",
  Espadas: "espadas",
  Bastos: "bastos",
};

const SUIT_WIKI_EN: Record<Suit, string> = {
  Copas: "Cups",
  Oros: "Pentacles",
  Espadas: "Swords",
  Bastos: "Wands",
};

export interface CardDefinition {
  id: string;
  name: string;
  /** Nombre de archivo en Wikimedia Commons (sin prefijo File:). */
  wikiFile: string;
}

function minorWikiFile(suit: Suit, rankIndex: number): string {
  const rankNum = rankIndex + 1;
  const rankStr = String(rankNum).padStart(2, "0");
  const en = SUIT_WIKI_EN[suit];
  let suffix = "";
  if (rankNum === 1) suffix = " (Ace)";
  else if (rankNum === 11) suffix = " (Page)";
  else if (rankNum === 12) suffix = " (Knight)";
  else if (rankNum === 13) suffix = " (Queen)";
  else if (rankNum === 14) suffix = " (King)";
  return `RWS Tarot 1910 - ${en} ${rankStr}${suffix}.png`;
}

function buildCatalog(): CardDefinition[] {
  const majors: CardDefinition[] = MAJOR_ARCANA.map((name, index) => ({
    id: `major-${String(index).padStart(2, "0")}`,
    name,
    wikiFile: `RWS Tarot 1910 - ${MAJOR_WIKI_SUFFIXES[index]}.png`,
  }));

  const minors: CardDefinition[] = [];
  for (const suit of SUITS) {
    const slug = SUIT_ID_SLUG[suit];
    RANKS.forEach((rank, rankIndex) => {
      const rankNum = rankIndex + 1;
      minors.push({
        id: `${slug}-${String(rankNum).padStart(2, "0")}`,
        name: `${rank} de ${suit}`,
        wikiFile: minorWikiFile(suit, rankIndex),
      });
    });
  }

  return [...majors, ...minors];
}

export const CARD_CATALOG: readonly CardDefinition[] = buildCatalog();

function minorArcana(): string[] {
  const cards: string[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      cards.push(`${rank} de ${suit}`);
    }
  }
  return cards;
}

export const FULL_DECK: readonly string[] = [...MAJOR_ARCANA, ...minorArcana()];

export type CardOrientation = "derecha" | "invertida";

export interface DrawnCard {
  name: string;
  orientation: CardOrientation;
  position: number;
  positionLabel?: string;
  id?: string;
}

/** Fisher–Yates shuffle with crypto RNG */
export function shuffleDeck<T>(items: T[], random: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

export function drawSpread(
  count: number,
  randomBytes: Uint8Array,
  positionLabels?: string[],
): DrawnCard[] {
  if (count < 1 || count > FULL_DECK.length) {
    throw new Error(`Cantidad de cartas inválidas: ${count}`);
  }
  let byteIdx = 0;
  const random = () => {
    if (byteIdx + 4 > randomBytes.length) {
      throw new Error("randomBytes insuficientes");
    }
    const view = new DataView(randomBytes.buffer, randomBytes.byteOffset + byteIdx, 4);
    byteIdx += 4;
    return view.getUint32(0, true) / 0x100000000;
  };

  const shuffled = shuffleDeck([...CARD_CATALOG], random);
  const picked = shuffled.slice(0, count);

  return picked.map((card, index) => {
    const orientationBit = randomBytes[byteIdx % randomBytes.length]! & 1;
    byteIdx++;
    const orientation: CardOrientation = orientationBit ? "invertida" : "derecha";
    return {
      id: card.id,
      name: card.name,
      orientation,
      position: index + 1,
      positionLabel: positionLabels?.[index],
    };
  });
}

export function cryptoRandomBytes(length: number): Uint8Array {
  const buf = new Uint8Array(length);
  crypto.getRandomValues(buf);
  return buf;
}