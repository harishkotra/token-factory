"use client";

import { create } from "zustand";
import {
  applySoftmax,
  applyTopK,
  applyTopP,
  buildContextTokens,
  makeCandidateCubes,
  sampleOne,
  speculativeDraft,
  summarizeConversation,
  tokenize,
  trimContext,
} from "@/lib/llm-simulator";
import { planAnswerTokens, plannedTokenAt } from "@/lib/answer-planner";
import type {
  AppMode,
  ContextToken,
  DecodingParams,
  GenerationPhase,
  MemoryCrystal,
  ProfileSnapshot,
  RoomId,
  TokenCube,
} from "@/lib/types";
import { LEVELS } from "@/lib/levels";
import { getRoom } from "@/lib/rooms";
import { useConnectionStore } from "@/store/connection-store";

const DEFAULT_PARAMS: DecodingParams = {
  temperature: 0.8,
  topK: 5,
  topP: 0.9,
  contextWindow: 16,
  /** Slightly slower pacing = less camera thrash / easier to read */
  streamingSpeed: 900,
  enableKvCache: true,
  enableSpeculative: false,
  maxTokens: 6,
};

interface FactoryState {
  mode: AppMode;
  level: number;
  params: DecodingParams;
  prompt: string;
  generated: string[];
  contextTokens: ContextToken[];
  candidates: TokenCube[];
  selected: TokenCube | null;
  phase: GenerationPhase;
  room: RoomId;
  isRunning: boolean;
  isPaused: boolean;
  bucketFill: number;
  topPOrder: string[];
  educationalBlurb: string;
  memories: MemoryCrystal[];
  retrievedMemories: MemoryCrystal[];
  profile: ProfileSnapshot;
  searchTimingMs: number;
  tokensPerSec: number;
  latencyMs: number;
  generationCount: number;
  speculativeDraft: string[];
  speculativeMask: boolean[];
  chaosMode: boolean;
  cinematic: boolean;
  statusMessage: string;
  abortFlag: boolean;
  lastError: string | null;
  /** Camera distance scale (1 = default room framing). Lower = closer. */
  stageZoom: number;

  setMode: (m: AppMode) => void;
  setLevel: (n: number) => void;
  setPrompt: (p: string) => void;
  setParam: <K extends keyof DecodingParams>(k: K, v: DecodingParams[K]) => void;
  setParams: (p: Partial<DecodingParams>) => void;
  setRoom: (r: RoomId) => void;
  setMemories: (m: MemoryCrystal[]) => void;
  setCinematic: (v: boolean) => void;
  setChaosMode: (v: boolean) => void;
  setStageZoom: (z: number) => void;
  refreshVault: () => Promise<void>;
  reset: () => void;
  stop: () => void;
  runGeneration: () => Promise<void>;
}

function sleep(ms: number, getState: () => FactoryState) {
  return new Promise<void>((resolve) => {
    const start = Date.now();
    const tick = () => {
      if (getState().abortFlag) {
        resolve();
        return;
      }
      if (getState().isPaused) {
        setTimeout(tick, 50);
        return;
      }
      if (Date.now() - start >= ms) {
        resolve();
        return;
      }
      setTimeout(tick, 30);
    };
    tick();
  });
}

function buildEnrichedContext(
  prompt: string,
  retrieved: MemoryCrystal[],
  profile: ProfileSnapshot,
  window: number
): { tokenTexts: string[]; kinds: ContextToken["kind"][] } {
  const profileBits = [...profile.static, ...profile.dynamic]
    .slice(0, 4)
    .flatMap((line) => tokenize(line).slice(0, 2))
    .map((t) => `[prof:${t}]`);
  const memoryBits = retrieved
    .slice(0, 4)
    .flatMap((m) => tokenize(m.summary).slice(0, 3))
    .map((t) => `[mem:${t}]`);
  const promptTokens = tokenize(prompt);

  const raw = [...profileBits, ...memoryBits, ...promptTokens];
  const kinds: ContextToken["kind"][] = [
    ...profileBits.map(() => "profile" as const),
    ...memoryBits.map(() => "memory" as const),
    ...promptTokens.map(() => "prompt" as const),
  ];

  if (raw.length <= window) {
    return { tokenTexts: raw, kinds };
  }
  // Keep newest (end) within window
  const start = raw.length - window;
  return {
    tokenTexts: raw.slice(start),
    kinds: kinds.slice(start),
  };
}

export const useFactoryStore = create<FactoryState>((set, get) => ({
  mode: "playground",
  level: 1,
  params: { ...DEFAULT_PARAMS },
  prompt: "Tell me about Phaser",
  generated: [],
  contextTokens: [],
  candidates: [],
  selected: null,
  phase: "idle",
  room: "memory",
  isRunning: false,
  isPaused: false,
  bucketFill: 0,
  topPOrder: [],
  educationalBlurb:
    "Supermemory recalls crystals, then forges new ones after generation.",
  memories: [],
  retrievedMemories: [],
  profile: { static: [], dynamic: [] },
  searchTimingMs: 0,
  tokensPerSec: 0,
  latencyMs: 0,
  generationCount: 0,
  speculativeDraft: [],
  speculativeMask: [],
  chaosMode: false,
  cinematic: false,
  statusMessage: "Checking Supermemory…",
  abortFlag: false,
  lastError: null,
  stageZoom: 1,

  setMode: (m) => set({ mode: m }),
  setLevel: (n) => {
    const level = LEVELS.find((l) => l.id === n) ?? LEVELS[0];
    set({
      level: n,
      prompt: level.demoPrompt,
      params: { ...DEFAULT_PARAMS, ...level.defaultParams },
      room: level.unlockRoom,
      educationalBlurb: level.goal,
    });
  },
  setPrompt: (p) => set({ prompt: p }),
  setParam: (k, v) => set((s) => ({ params: { ...s.params, [k]: v } })),
  setParams: (p) => set((s) => ({ params: { ...s.params, ...p } })),
  setRoom: (r) => {
    const meta = getRoom(r);
    const running = get().isRunning;
    set({
      room: r,
      // While idle, blurb always matches the room you're viewing
      educationalBlurb: running ? get().educationalBlurb : meta.blurb,
    });
  },
  setMemories: (m) => set({ memories: m }),
  setCinematic: (v) => set({ cinematic: v }),
  setStageZoom: (z) =>
    set({ stageZoom: Math.min(2.8, Math.max(0.45, Number(z) || 1)) }),
  setChaosMode: (v) =>
    set((s) => ({
      chaosMode: v,
      params: { ...s.params, temperature: v ? 5.0 : 0.8 },
    })),

  refreshVault: async () => {
    const res = await fetch("/api/memory", { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error ?? "Failed to load vault");
    }
    set({ memories: data.memories ?? [] });
  },

  reset: () =>
    set({
      generated: [],
      contextTokens: [],
      candidates: [],
      selected: null,
      phase: "idle",
      room: "memory",
      isRunning: false,
      isPaused: false,
      bucketFill: 0,
      topPOrder: [],
      retrievedMemories: [],
      profile: { static: [], dynamic: [] },
      speculativeDraft: [],
      speculativeMask: [],
      statusMessage: "Ready",
      abortFlag: true,
      tokensPerSec: 0,
      latencyMs: 0,
      lastError: null,
      searchTimingMs: 0,
    }),
  stop: () =>
    set({
      abortFlag: true,
      isRunning: false,
      isPaused: false,
      statusMessage: "Stopped",
    }),

  runGeneration: async () => {
    // Supermemory is mandatory — refuse without live connection
    const conn = useConnectionStore.getState();
    if (conn.status !== "connected" || !conn.health?.ok) {
      const ok = await conn.checkConnection();
      if (!ok) {
        set({
          phase: "error",
          lastError:
            conn.health?.error ??
            "Supermemory is not connected. Start the local server on :6767.",
          statusMessage: "Blocked — Supermemory offline",
          isRunning: false,
        });
        return;
      }
    }

    const startAll = Date.now();
    set({
      abortFlag: false,
      isRunning: true,
      generated: [],
      lastError: null,
      statusMessage: "Recalling from Supermemory…",
    });

    const params = get().params;
    const prompt = get().prompt.trim() || "Hello";
    const speed = Math.max(120, params.streamingSpeed);
    const wait = (ms?: number) => sleep(ms ?? speed, get);

    // —— ALWAYS: Memory retrieval (core of the product) ——
    set({
      phase: "memory-retrieve",
      room: "memory",
      educationalBlurb:
        "Supermemory searches the graph. Relevant crystals join context.",
      statusMessage: "Searching Memory Vault…",
      retrievedMemories: [],
      profile: { static: [], dynamic: [] },
    });

    let retrieved: MemoryCrystal[] = [];
    let profile: ProfileSnapshot = { static: [], dynamic: [] };
    let searchTimingMs = 0;

    try {
      const res = await fetch("/api/memory/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: prompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? `Recall failed (${res.status})`);
      }
      retrieved = data.results ?? [];
      profile = data.profile ?? { static: [], dynamic: [] };
      searchTimingMs = data.searchTimingMs ?? 0;
      set({
        retrievedMemories: retrieved,
        profile,
        searchTimingMs,
        statusMessage: `Recalled ${retrieved.length} crystal(s) · ${searchTimingMs}ms`,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Recall failed";
      set({
        phase: "error",
        isRunning: false,
        lastError: msg,
        statusMessage: "Supermemory recall failed",
        educationalBlurb: "Generation aborted — memory layer is required.",
      });
      useConnectionStore.getState().checkConnection();
      return;
    }

    await wait(speed * 1.3);
    if (get().abortFlag) return;

    // Memory-grounded answer plan (what will actually be "generated")
    const answerPlan = planAnswerTokens(
      prompt,
      retrieved,
      Math.min(params.maxTokens, 22)
    );
    const stepsToRun = Math.min(params.maxTokens, answerPlan.length || params.maxTokens);

    // Build enriched context: profile + memories + prompt
    const { tokenTexts: initialTokens, kinds: initialKinds } =
      buildEnrichedContext(prompt, retrieved, profile, params.contextWindow);
    let tokenTexts = initialTokens;
    let kinds = initialKinds;

    set({
      contextTokens: buildContextTokens(tokenTexts, { kinds }),
      room: "context",
      educationalBlurb: getRoom("context").blurb,
      statusMessage: "Merging crystals into context window…",
    });
    await wait(speed * 0.9);
    if (get().abortFlag) return;

    set({
      room: "tokenizer",
      phase: "tokenizing",
      educationalBlurb: getRoom("tokenizer").blurb,
      statusMessage: "Tokenizing…",
    });
    await wait();
    if (get().abortFlag) return;

    set({
      room: "embedding",
      phase: "embedding",
      educationalBlurb: getRoom("embedding").blurb,
      statusMessage: "Embedding…",
    });
    await wait();
    if (get().abortFlag) return;

    let genCount = get().generationCount;
    const produced: string[] = [];

    for (let step = 0; step < stepsToRun; step++) {
      if (get().abortFlag) break;
      const stepStart = Date.now();
      const forced = plannedTokenAt(answerPlan, step);
      const contextStr = tokenTexts.join(" ");
      const useCache = params.enableKvCache && step > 0;

      if (useCache) {
        set({
          room: "kvcache",
          phase: "transforming",
          educationalBlurb: getRoom("kvcache").blurb,
          statusMessage: "KV Cache hit — skipping recompute…",
          contextTokens: buildContextTokens(tokenTexts, {
            kinds,
            cachedFrom: tokenTexts.length - 1,
          }),
        });
        await wait(speed * 0.55);
      }

      // Speculative demo only when enabled and no forced plan token (visual side-show)
      if (params.enableSpeculative && !forced) {
        const draft = speculativeDraft(contextStr, params);
        set({
          room: "speculative",
          phase: "transforming",
          educationalBlurb: getRoom("speculative").blurb,
          statusMessage: "Speculative decode…",
          speculativeDraft: draft.draft,
          speculativeMask: draft.correctMask,
        });
        await wait(speed * 1.2);
      }

      set({
        room: "transformer",
        phase: "transforming",
        educationalBlurb: getRoom("transformer").blurb,
        statusMessage: useCache
          ? "Computing new token only…"
          : "Full forward pass…",
        candidates: [],
        selected: null,
        bucketFill: 0,
      });
      await wait(speed * 0.75);
      if (get().abortFlag) break;

      let cubes = makeCandidateCubes(contextStr, 8, { forcedWinner: forced });
      set({
        room: "logits",
        phase: "scoring",
        educationalBlurb: getRoom("logits").blurb,
        statusMessage: forced
          ? `Scoring (memory prefers “${forced}”)…`
          : "Scoring candidates…",
        candidates: cubes.map((c) => ({ ...c, probability: 0 })),
      });
      await wait();
      if (get().abortFlag) break;

      cubes = applySoftmax(
        makeCandidateCubes(contextStr, 8, { forcedWinner: forced }),
        1.0
      );
      set({
        room: "softmax",
        phase: "softmaxing",
        educationalBlurb: getRoom("softmax").blurb,
        statusMessage: "Softmax…",
        candidates: cubes,
      });
      await wait();
      if (get().abortFlag) break;

      const temp = get().params.temperature;
      cubes = applySoftmax(
        makeCandidateCubes(contextStr, 8, { forcedWinner: forced }),
        temp
      );
      set({
        room: "temperature",
        phase: "temperature",
        educationalBlurb: getRoom("temperature").blurb,
        statusMessage: `Temperature = ${temp.toFixed(2)}`,
        candidates: cubes,
      });
      await wait();
      if (get().abortFlag) break;

      const k = get().params.topK;
      cubes = applyTopK(cubes, k);
      // Keep forced token alive even if top-k would drop it
      if (forced) {
        cubes = cubes.map((c) =>
          c.text.toLowerCase() === forced.toLowerCase()
            ? { ...c, alive: true }
            : c
        );
      }
      set({
        room: "topk",
        phase: "filtering-k",
        educationalBlurb: getRoom("topk").blurb,
        statusMessage: `Top-K = ${k}`,
        candidates: cubes,
      });
      await wait();
      if (get().abortFlag) break;

      const p = get().params.topP;
      const { cubes: afterP, order, cumulatives } = applyTopP(cubes, p);
      cubes = afterP;
      if (forced) {
        cubes = cubes.map((c) =>
          c.text.toLowerCase() === forced.toLowerCase()
            ? { ...c, alive: true }
            : c
        );
      }
      set({
        room: "topp",
        phase: "filtering-p",
        educationalBlurb: getRoom("topp").blurb,
        statusMessage: `Top-P = ${p.toFixed(2)}`,
        candidates: cubes,
        topPOrder: order,
        bucketFill: 0,
      });
      for (const fill of cumulatives) {
        if (get().abortFlag) break;
        set({ bucketFill: fill });
        await wait(speed * 0.3);
      }
      if (get().abortFlag) break;

      set({
        room: "sampling",
        phase: "sampling",
        educationalBlurb: getRoom("sampling").blurb,
        statusMessage: forced ? `Selecting “${forced}”…` : "Lottery…",
        candidates: cubes,
      });
      await wait(speed * 0.7);
      // Prefer memory-planned token so Response + Vault stay coherent
      const picked = sampleOne(cubes, step + genCount * 17, {
        forcedWinner: forced,
        greedy: Boolean(forced) || temp < 0.35,
      });
      const marked = cubes.map((c) =>
        c.id === picked.id
          ? { ...c, selected: true, alive: true }
          : { ...c, selected: false, alive: false }
      );
      set({
        candidates: marked,
        selected: picked,
        statusMessage: `Selected: ${picked.text}`,
      });
      await wait(speed * 0.55);
      if (get().abortFlag) break;

      produced.push(picked.text);
      tokenTexts = trimContext([...tokenTexts, picked.text], params.contextWindow);
      kinds = [...kinds, "prompt" as const].slice(
        -params.contextWindow
      ) as ContextToken["kind"][];
      set({
        room: "append",
        phase: "appending",
        educationalBlurb: getRoom("append").blurb,
        generated: [...produced],
        contextTokens: buildContextTokens(tokenTexts, {
          kinds,
          cachedFrom: params.enableKvCache
            ? tokenTexts.length - 1
            : undefined,
        }),
        statusMessage: `Appended “${picked.text}”`,
      });

      if (tokenTexts.length >= params.contextWindow) {
        set({
          room: "context",
          educationalBlurb: getRoom("context").blurb,
          statusMessage: "Context window full…",
        });
        await wait(speed * 0.5);
      }

      const elapsed = Date.now() - stepStart;
      set({
        tokensPerSec:
          Math.round((1 / Math.max(elapsed, 1)) * 1000 * 10) / 10,
        latencyMs: elapsed,
      });

      await wait(speed * 0.35);
    }

    // —— ALWAYS: Persist conversation crystal ——
    if (produced.length) {
      set({
        room: "memory",
        phase: "memory-store",
        educationalBlurb:
          "Conversations crystallize into Supermemory — lasting graph memory.",
        statusMessage: "Forging Memory Crystal in Supermemory…",
      });
      const completion = produced.join(" ");
      const summary = summarizeConversation(prompt, completion);
      try {
        const res = await fetch("/api/memory", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt,
            completion,
            summary,
            content: `user: ${prompt}\nassistant: ${completion}`,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error ?? "Persist failed");
        }
        await get().refreshVault();
        set({
          statusMessage: "Crystal stored in Supermemory",
        });
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Persist failed";
        set({
          lastError: msg,
          statusMessage: "Generation done — vault write failed",
          phase: "error",
        });
        useConnectionStore.getState().checkConnection();
        set({ isRunning: false });
        return;
      }
      await wait(speed);
    }

    genCount += 1;
    set({
      generationCount: genCount,
      phase: "complete",
      isRunning: false,
      statusMessage: "Complete — memory graph updated",
      educationalBlurb:
        "Recall → generate → persist. That is Token Factory.",
      latencyMs: Date.now() - startAll,
      room: "memory",
    });
  },
}));
