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
    throw new Error(`Cantidad de cartas inválida: ${count}`);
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

  const shuffled = shuffleDeck([...FULL_DECK], random);
  const picked = shuffled.slice(0, count);

  return picked.map((name, index) => {
    const orientationBit = randomBytes[byteIdx % randomBytes.length]! & 1;
    byteIdx++;
    const orientation: CardOrientation = orientationBit ? "invertida" : "derecha";
    return {
      name,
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