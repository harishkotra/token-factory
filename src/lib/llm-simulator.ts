/**
 * Educational LLM inference simulator.
 * Produces deterministic-ish logits and sampling so the factory animation
 * can teach decoding without calling a real model.
 */
import { hashString, seededRandom } from "./utils";
import type { ContextToken, DecodingParams, TokenCube } from "./types";

/** Tiny BPE-ish tokenizer for demos (not a real vocabulary). */
const KNOWN_SPLITS: Record<string, string[]> = {
  Hello: ["Hello"],
  hello: ["hello"],
  world: ["world"],
  World: ["World"],
  tokenization: ["token", "ization"],
  transformer: ["transform", "er"],
  attention: ["atten", "tion"],
  probability: ["prob", "ability"],
  temperature: ["temper", "ature"],
  softmax: ["soft", "max"],
  speculative: ["spec", "ulative"],
  decoding: ["de", "coding"],
  Phaser: ["Phas", "er"],
  phaser: ["phas", "er"],
  artificial: ["arti", "ficial"],
  intelligence: ["intel", "ligence"],
  generation: ["gener", "ation"],
  language: ["lang", "uage"],
  model: ["model"],
  models: ["models"],
};

const CANDIDATE_POOL = [
  "World",
  "There",
  "Everyone",
  "Friend",
  "AI",
  "everyone",
  "friend",
  "future",
  "bright",
  "uncertain",
  "amazing",
  "here",
  "is",
  "a",
  "the",
  "and",
  "of",
  "to",
  "you",
  "me",
  "robot",
  "dream",
  "code",
  "token",
  "cube",
  "factory",
  "memory",
  "crystal",
  "spark",
  "beam",
  "gate",
  "lottery",
  "chaos",
  "focus",
  "Phaser",
  "game",
  "engine",
  "layer",
  "attention",
  "cache",
  "draft",
  "verify",
  "accept",
  "reject",
  "once",
  "time",
  "galaxy",
  "stars",
  "far",
  "away",
  ".",
  "!",
  "?",
  ",",
];

const COLOR_PALETTE = [
  "#22d3ee",
  "#a78bfa",
  "#f472b6",
  "#34d399",
  "#fbbf24",
  "#60a5fa",
  "#fb7185",
  "#c084fc",
  "#2dd4bf",
  "#facc15",
];

export function tokenize(text: string): string[] {
  const parts = text.trim().split(/\s+/).filter(Boolean);
  const tokens: string[] = [];
  for (const part of parts) {
    const known = KNOWN_SPLITS[part];
    if (known) {
      tokens.push(...known);
    } else if (part.length > 8) {
      // Crude subword split for long words
      const mid = Math.ceil(part.length / 2);
      tokens.push(part.slice(0, mid), part.slice(mid));
    } else {
      tokens.push(part);
    }
  }
  return tokens.length ? tokens : ["∅"];
}

function baseLogitsForContext(context: string, count = 8): { text: string; logit: number }[] {
  const seed = hashString(context || "empty");
  const rand = seededRandom(seed);

  // Prefer continuations that "fit" the last word
  const last = context.trim().split(/\s+/).pop()?.toLowerCase() ?? "";
  const preferred: Record<string, string[]> = {
    hello: ["World", "There", "Everyone", "Friend", "AI"],
    the: ["future", "world", "robot", "memory", "token"],
    of: ["AI", "time", "stars", "code", "memory", "electric"],
    is: ["bright", "amazing", "here", "uncertain", "a"],
    a: ["robot", "dream", "token", "crystal", "factory"],
    once: ["upon", "time", "a", "there", "upon"],
    upon: ["a", "time", "the", "my", "our"],
    time: [",", "there", "was", "and", "in"],
    robots: ["dream", "of", "code", "memory", "sparks"],
    dream: ["of", "electric", "code", "stars", "you"],
    tell: ["me", "about", "Phaser", "the", "a"],
    about: ["Phaser", "tokens", "memory", "AI", "softmax"],
    phaser: ["is", "a", "game", "engine", "for"],
  };

  const prefs = preferred[last] ?? [];
  const pool = [...new Set([...prefs, ...CANDIDATE_POOL])];

  // Shuffle pool with seed
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const picks = shuffled.slice(0, count);
  return picks.map((text, i) => {
    const preferBoost = prefs.includes(text) ? 3.5 - prefs.indexOf(text) * 0.4 : 0;
    const logit = 9.5 - i * 0.85 + preferBoost + (rand() - 0.5) * 1.2;
    return { text, logit };
  });
}

/** Static demo cubes so Softmax/Logits never look empty when idle. */
export function getIdleDemoCandidates(mode: "logits" | "softmax" = "softmax"): TokenCube[] {
  const rows = [
    { text: "World", logit: 9.2, p: 0.42 },
    { text: "There", logit: 8.1, p: 0.28 },
    { text: "Everyone", logit: 7.4, p: 0.14 },
    { text: "Friend", logit: 6.2, p: 0.09 },
    { text: "AI", logit: 4.1, p: 0.05 },
    { text: "Phaser", logit: 3.2, p: 0.02 },
  ];
  const palette = ["#22d3ee", "#a78bfa", "#f472b6", "#34d399", "#fbbf24", "#60a5fa"];
  return rows.map((r, i) => ({
    id: `idle-${r.text}`,
    text: r.text,
    logit: r.logit,
    probability: r.p,
    alive: true,
    selected: false,
    cached: false,
    color: palette[i % palette.length],
    intensity: mode === "logits" ? (r.logit - 3) / 7 : r.p / 0.42,
  }));
}

export function makeCandidateCubes(
  context: string,
  count = 8,
  opts?: { forcedWinner?: string | null }
): TokenCube[] {
  let raw = baseLogitsForContext(context, count);
  const forced = opts?.forcedWinner?.trim();
  if (forced) {
    // Ensure the memory-planned token is a candidate with the highest logit
    const others = raw.filter(
      (r) => r.text.toLowerCase() !== forced.toLowerCase()
    );
    raw = [{ text: forced, logit: 12.5 }, ...others].slice(0, count);
  }
  const maxL = Math.max(...raw.map((r) => r.logit));
  const minL = Math.min(...raw.map((r) => r.logit));
  return raw.map((r, i) => {
    const intensity = (r.logit - minL) / (maxL - minL + 1e-6);
    return {
      id: `cand-${hashString(r.text + context + (forced ?? ""))}-${i}`,
      text: r.text,
      logit: r.logit,
      probability: 0,
      alive: true,
      selected: false,
      cached: false,
      color: COLOR_PALETTE[i % COLOR_PALETTE.length],
      intensity,
    };
  });
}

/** Softmax with temperature: p_i = exp(z_i / T) / sum */
export function applySoftmax(cubes: TokenCube[], temperature: number): TokenCube[] {
  const T = Math.max(0.05, temperature);
  const scaled = cubes.map((c) => c.logit / T);
  const max = Math.max(...scaled);
  const exps = scaled.map((z) => Math.exp(z - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return cubes.map((c, i) => {
    const probability = exps[i] / sum;
    return {
      ...c,
      probability,
      intensity: probability,
    };
  });
}

/** Temperature visualization without changing selection yet — just re-intensity */
export function applyTemperatureVisual(cubes: TokenCube[], temperature: number): TokenCube[] {
  return applySoftmax(cubes, temperature);
}

export function applyTopK(cubes: TokenCube[], k: number): TokenCube[] {
  const sorted = [...cubes].sort((a, b) => b.probability - a.probability);
  const keep = new Set(sorted.slice(0, Math.max(1, k)).map((c) => c.id));
  return cubes.map((c) => ({
    ...c,
    alive: keep.has(c.id),
  }));
}

/**
 * Nucleus (Top-P): keep smallest set whose cumulative prob >= p
 * Returns cubes with alive flags + cumulative bucket fill for animation.
 */
export function applyTopP(
  cubes: TokenCube[],
  p: number
): { cubes: TokenCube[]; order: string[]; cumulatives: number[] } {
  const alive = cubes.filter((c) => c.alive);
  const sorted = [...alive].sort((a, b) => b.probability - a.probability);
  let cum = 0;
  const keep = new Set<string>();
  const order: string[] = [];
  const cumulatives: number[] = [];

  for (const c of sorted) {
    order.push(c.id);
    cum += c.probability;
    keep.add(c.id);
    cumulatives.push(Math.min(1, cum));
    if (cum >= p) break;
  }

  // Renormalize among kept for fair sampling later
  const keptProbSum = sorted
    .filter((c) => keep.has(c.id))
    .reduce((s, c) => s + c.probability, 0);

  const next = cubes.map((c) => {
    if (!c.alive) return c;
    const isKept = keep.has(c.id);
    return {
      ...c,
      alive: isKept,
      probability: isKept ? c.probability / (keptProbSum || 1) : 0,
      intensity: isKept ? c.probability / (keptProbSum || 1) : 0,
    };
  });

  return { cubes: next, order, cumulatives };
}

export function sampleOne(
  cubes: TokenCube[],
  seedExtra = 0,
  opts?: { forcedWinner?: string | null; greedy?: boolean }
): TokenCube {
  const alive = cubes.filter((c) => c.alive);
  if (!alive.length) {
    return { ...cubes[0], selected: true, alive: true };
  }

  const forced = opts?.forcedWinner?.trim();
  if (forced) {
    const hit = alive.find((c) => c.text.toLowerCase() === forced.toLowerCase());
    if (hit) return { ...hit, selected: true };
  }

  if (opts?.greedy) {
    const best = alive.reduce((a, b) =>
      a.probability >= b.probability ? a : b
    );
    return { ...best, selected: true };
  }

  const rand = seededRandom(
    hashString(alive.map((c) => c.text).join("|") + seedExtra) + seedExtra
  );
  const r = rand();
  let cum = 0;
  for (const c of alive) {
    cum += c.probability;
    if (r <= cum) {
      return { ...c, selected: true };
    }
  }
  return { ...alive[alive.length - 1], selected: true };
}

export function buildContextTokens(
  texts: string[],
  opts?: {
    kinds?: ContextToken["kind"][];
    memoryIds?: Set<number>;
    cachedFrom?: number;
  }
): ContextToken[] {
  return texts.map((text, i) => {
    const kind =
      opts?.kinds?.[i] ??
      (opts?.memoryIds?.has(i) ? "memory" : text.startsWith("[mem:") ? "memory" : text.startsWith("[prof:") ? "profile" : "prompt");
    return {
      id: `ctx-${i}-${text}`,
      text,
      position: i,
      isMemory: kind === "memory" || kind === "profile",
      kind,
      cached: opts?.cachedFrom !== undefined ? i < opts.cachedFrom : false,
    };
  });
}

export function trimContext(tokens: string[], window: number): string[] {
  if (tokens.length <= window) return tokens;
  return tokens.slice(tokens.length - window);
}

/** Speculative draft: small model proposes 2-3 tokens; large verifies. */
export function speculativeDraft(
  context: string,
  params: DecodingParams
): { draft: string[]; verified: string[]; correctMask: boolean[] } {
  const draftLen = 3;
  const draft: string[] = [];
  let ctx = context;
  for (let i = 0; i < draftLen; i++) {
    const cands = applySoftmax(makeCandidateCubes(ctx, 6), Math.max(0.5, params.temperature));
    const pick = sampleOne(cands, i + 7);
    draft.push(pick.text);
    ctx = `${ctx} ${pick.text}`;
  }

  // "Large model" verification — mostly accept first tokens, maybe reject later
  const seed = hashString(context + "|verify");
  const rand = seededRandom(seed);
  const correctMask = draft.map((_, i) => (i === 0 ? true : rand() > 0.35));
  // Once wrong, rest wrong
  let fail = false;
  const mask = correctMask.map((ok) => {
    if (fail) return false;
    if (!ok) {
      fail = true;
      return false;
    }
    return true;
  });
  const verified = draft.filter((_, i) => mask[i]);
  return { draft, verified, correctMask: mask };
}

export function nextStopToken(text: string, generated: string[]): boolean {
  if (generated.length === 0) return false;
  const last = generated[generated.length - 1];
  if (last === "." || last === "!" || last === "?") return true;
  // Soft stop for educational length
  if (generated.join(" ").length > 80) return true;
  // Short demo: "Hello" often ends after one high-confidence token
  if (text.toLowerCase().includes("hello") && generated.length >= 2) return true;
  return false;
}

export function summarizeConversation(prompt: string, completion: string): string {
  const full = `${prompt} → ${completion}`.trim();
  if (full.length <= 80) return full;
  return full.slice(0, 77) + "…";
}
