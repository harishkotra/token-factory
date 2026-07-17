/**
 * Memory-grounded answer planner for the educational simulator.
 * Uses Supermemory retrieval (and prompt heuristics) so the factory
 * produces a coherent reply — not random token soup.
 */
import type { MemoryCrystal } from "./types";
import { tokenize } from "./llm-simulator";

/** Known educational answers when memories are thin. */
const HEURISTIC_ANSWERS: Array<{ match: RegExp; tokens: string[] }> = [
  {
    match: /phaser/i,
    tokens: [
      "Phaser",
      "is",
      "a",
      "fast",
      "2D",
      "HTML5",
      "game",
      "framework",
      "for",
      "browser",
      "games",
      "and",
      "educational",
      "demos",
      ".",
    ],
  },
  {
    match: /token|bpe|subword/i,
    tokens: [
      "Tokens",
      "are",
      "the",
      "atomic",
      "units",
      "LLMs",
      "process",
      ",",
      "often",
      "from",
      "byte-pair",
      "encoding",
      ".",
    ],
  },
  {
    match: /temperature/i,
    tokens: [
      "Temperature",
      "scales",
      "logits",
      "before",
      "softmax",
      "—",
      "low",
      "is",
      "focused",
      ",",
      "high",
      "is",
      "creative",
      ".",
    ],
  },
  {
    match: /kv\s*cache|key.?value/i,
    tokens: [
      "KV",
      "cache",
      "stores",
      "past",
      "attention",
      "states",
      "so",
      "later",
      "tokens",
      "recompute",
      "less",
      ".",
    ],
  },
  {
    match: /softmax/i,
    tokens: [
      "Softmax",
      "turns",
      "logit",
      "scores",
      "into",
      "probabilities",
      "that",
      "sum",
      "to",
      "one",
      ".",
    ],
  },
  {
    match: /^hello\b/i,
    tokens: ["World", "!"],
  },
];

function cleanWords(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/^[^A-Za-z0-9#]+|[^A-Za-z0-9.,!?%]+$/g, ""))
    .filter((w) => w.length > 0 && w.length < 40)
    .slice(0, 28);
}

/**
 * Build the token sequence the factory will "generate".
 * Prefers top retrieved memory content, then heuristics, then a short generic reply.
 */
export function planAnswerTokens(
  prompt: string,
  memories: MemoryCrystal[],
  maxTokens = 20
): string[] {
  const p = prompt.trim();

  // 1) Strong memory hit — answer from crystal content
  if (memories.length > 0) {
    const ranked = [...memories].sort(
      (a, b) => (b.score ?? b.importance) - (a.score ?? a.importance)
    );
    const best = ranked[0];
    const body = (best.content || best.summary || "").trim();
    if (body.length > 12) {
      // Prefer full sentences from memory over raw subword splits
      const words = cleanWords(body);
      if (words.length >= 3) {
        return words.slice(0, maxTokens);
      }
    }
  }

  // 2) Prompt heuristics
  for (const h of HEURISTIC_ANSWERS) {
    if (h.match.test(p)) {
      return h.tokens.slice(0, maxTokens);
    }
  }

  // 3) Soft fallback — still coherent
  const toks = tokenize(p);
  if (toks.length && toks[0] !== "∅") {
    return ["I", "remember", "context", "about", toks[0], "from", "the", "memory", "vault", "."].slice(
      0,
      maxTokens
    );
  }

  return ["Memory", "is", "ready", "for", "your", "next", "question", "."];
}

/** Next planned token at step, or null if plan exhausted. */
export function plannedTokenAt(plan: string[], step: number): string | null {
  if (step < 0 || step >= plan.length) return null;
  return plan[step];
}
