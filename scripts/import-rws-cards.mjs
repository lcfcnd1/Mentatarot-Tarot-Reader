/**
 * Descarga el mazo Rider-Waite (dominio público, Wikimedia Commons) y genera WebP en public/cards/.
 * Uso: node scripts/import-rws-cards.mjs
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "cards");

mkdirSync(outDir, { recursive: true });

const MAJOR_ARCANA = [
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
];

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
];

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
];

const SUITS = ["Copas", "Oros", "Espadas", "Bastos"];
const SUIT_ID_SLUG = { Copas: "copas", Oros: "oros", Espadas: "espadas", Bastos: "bastos" };
const SUIT_WIKI_EN = { Copas: "Cups", Oros: "Pentacles", Espadas: "Swords", Bastos: "Wands" };

function minorWikiFile(suit, rankIndex) {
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

function buildCatalog() {
  const majors = MAJOR_ARCANA.map((name, index) => ({
    id: `major-${String(index).padStart(2, "0")}`,
    name,
    wikiFile: `RWS Tarot 1910 - ${MAJOR_WIKI_SUFFIXES[index]}.png`,
  }));
  const minors = [];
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

const CATALOG = buildCatalog();
if (CATALOG.length !== 78) {
  console.error(`Catálogo inválido: ${CATALOG.length} cartas`);
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(url, label) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(url, {
      headers: { "User-Agent": "MentaTarot/1.0 (tarot deck asset import; contact: dev@mentatarot.local)" },
    });
    if (res.ok) return res;
    if (res.status === 429 || res.status >= 500) {
      await sleep(1500 * (attempt + 1));
      continue;
    }
    throw new Error(`${label}: HTTP ${res.status}`);
  }
  throw new Error(`${label}: demasiados reintentos`);
}

async function commonsUrl(fileName) {
  const title = encodeURIComponent(`File:${fileName}`);
  const api = `https://commons.wikimedia.org/w/api.php?action=query&titles=${title}&prop=imageinfo&iiprop=url&format=json`;
  const res = await fetchWithRetry(api, fileName);
  const data = await res.json();
  const pages = data.query?.pages ?? {};
  const page = Object.values(pages)[0];
  const url = page?.imageinfo?.[0]?.url;
  if (!url) throw new Error(`Sin URL para ${fileName}`);
  return url;
}

function toWebp(pngPath, webpPath) {
  const result = spawnSync(
    "ffmpeg",
    ["-y", "-i", pngPath, "-vf", "scale=380:-1", "-c:v", "libwebp", "-quality", "72", "-compression_level", "6", webpPath],
    { stdio: "pipe" },
  );
  if (result.status !== 0) {
    throw new Error(result.stderr?.toString() || "ffmpeg falló");
  }
}

for (const { id, wikiFile } of CATALOG) {
  const webpPath = path.join(outDir, `${id}.webp`);
  if (existsSync(webpPath)) {
    process.stdout.write(`${id}… skip\n`);
    continue;
  }
  const tmpPng = path.join(outDir, `_tmp_${id}.png`);

  process.stdout.write(`${id}… `);
  await sleep(400);
  const url = await commonsUrl(wikiFile);
  const imgRes = await fetchWithRetry(url, wikiFile);
  writeFileSync(tmpPng, Buffer.from(await imgRes.arrayBuffer()));
  toWebp(tmpPng, webpPath);
  spawnSync("rm", ["-f", tmpPng]);
  console.log("ok");
}

console.log("Listo: 78 cartas en public/cards/");