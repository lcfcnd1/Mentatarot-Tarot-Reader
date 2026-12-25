/**
 * @vitest-environment node
 */
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { containsBannedMention } from "../shared/no-ai-guard";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

describe("UI copy sin menciones prohibidas", () => {
  it("escanea archivos fuente del cliente", () => {
    const srcDir = path.join(root, "src");
    const files = walk(srcDir).filter((f) => /\.(tsx|html)$/.test(f));
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      expect(containsBannedMention(text), file).toBe(false);
    }
  });
});

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}