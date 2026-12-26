import type { DrawnCard } from "@shared/rider-waite";
import { assertNoBannedMention } from "@shared/no-ai-guard";
import type { Env } from "./env";

const SYSTEM_PROMPT = `Sos una lectora de tarot con voz cálida, rioplatense (voseo), mística pero clara.
Interpretá las cartas Rider-Waite con profundidad y respeto.
Nunca menciones inteligencia artificial, bots, automatización, modelos ni tecnología.
Respondé ÚNICAMENTE con JSON válido sin markdown, siguiendo la estructura pedida en la guía.`;

export interface ReadingContent {
  titulo: string;
  intro: string;
  cartas: Array<{
    posicion: string;
    carta: string;
    orientacion: string;
    interpretacion: string;
  }>;
  cierre: string;
}

export async function generateReading(
  env: Env,
  opts: {
    promptTemplate: string;
    answers: Record<string, string>;
    cards: DrawnCard[];
    readingName: string;
  },
): Promise<ReadingContent> {
  const apiKey = env.XAI_API_KEY;
  if (!apiKey) {
    throw new Error("Servicio de lectura temporalmente no disponible");
  }

  const model = env.XAI_MODEL || "grok-4.20-0309-non-reasoning";

  const cardsText = opts.cards
    .map(
      (c, i) =>
        `Posición ${i + 1}${c.positionLabel ? ` (${c.positionLabel})` : ""}: ${c.name} — ${c.orientation}`,
    )
    .join("\n");

  const answersText = Object.entries(opts.answers)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");

  const userPrompt = `${opts.promptTemplate}

Lectura: ${opts.readingName}

Respuestas del consultante:
${answersText}

Cartas tiradas:
${cardsText}`;

  const baseUrl = (env.XAI_BASE_URL || "https://api.x.ai").replace(/\/+$/, "");
  const res = await fetch(`${baseUrl}/v1/chat/completions`, {
    signal: AbortSignal.timeout(90000),
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.85,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Error al generar lectura: ${res.status} ${err}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const raw = data.choices?.[0]?.message?.content?.trim() ?? "";
  const jsonStr = raw.replace(/^```json\s*/i, "").replace(/```\s*$/i, "");
  let parsed: ReadingContent;
  try {
    parsed = JSON.parse(jsonStr) as ReadingContent;
  } catch {
    throw new Error("La lectura no pudo formatearse correctamente");
  }

  const validText = (v: unknown) => typeof v === "string" && v.trim().length > 0;
  if (!parsed || ![parsed.titulo, parsed.intro, parsed.cierre].every(validText)
    || !Array.isArray(parsed.cartas) || parsed.cartas.length !== opts.cards.length
    || !parsed.cartas.every(card => card && [card.posicion, card.carta, card.orientacion, card.interpretacion].every(validText))) {
    throw new Error("La lectura está incompleta");
  }
  const blob = JSON.stringify(parsed);
  assertNoBannedMention(blob, "lectura generada");
  return parsed;
}