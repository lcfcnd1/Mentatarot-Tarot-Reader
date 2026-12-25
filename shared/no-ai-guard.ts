/** Términos prohibidos en copy visible al usuario y lecturas generadas */

const BANNED_PATTERN =
  /\b(inteligencia\s+artificial|i\.?a\.?|artificial\s+intelligence|ai\b|bot\b|grok|xai|llm|modelo\s+de\s+lenguaje|automatizaci[oó]n|chatgpt|openai)\b/i;

export function containsBannedMention(text: string): boolean {
  return BANNED_PATTERN.test(text);
}

export function assertNoBannedMention(text: string, context: string): void {
  if (containsBannedMention(text)) {
    throw new Error(`Texto prohibido en ${context}`);
  }
}

export function scrubMetaDescription(desc: string): string {
  return desc.replace(BANNED_PATTERN, "");
}