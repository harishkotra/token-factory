/**
 * MemoryService — single source of truth for Supermemory I/O.
 * No offline fake store. Failures propagate so the UI can gate generation.
 */
import type {
  HealthStatus,
  MemoryCrystal,
  ProfileSnapshot,
  RecallResult,
} from "@/lib/types";
import { getSupermemoryClient } from "./client";
import {
  getContainerTag,
  getSupermemoryApiKey,
  getSupermemoryBaseURL,
  isSupermemoryConfigured,
  SEED_CUSTOM_IDS,
} from "./config";

const SEEDS: Array<{
  customId: string;
  content: string;
  summary: string;
  tags: string[];
}> = [
  {
    customId: SEED_CUSTOM_IDS.phaser,
    summary: "Phaser is a 2D HTML5 game framework",
    content:
      "Phaser is a fast, free, and fun open-source 2D HTML5 game framework used to make browser games and educational demos. It supports WebGL and Canvas rendering.",
    tags: ["phaser", "games", "seed"],
  },
  {
    customId: SEED_CUSTOM_IDS.tokens,
    summary: "Tokens are subword pieces of text",
    content:
      "Tokens are the atomic units large language models process. Tokenization often uses byte-pair encoding (BPE) so long words can split into multiple subword tokens.",
    tags: ["llm", "tokens", "seed"],
  },
  {
    customId: SEED_CUSTOM_IDS.temperature,
    summary: "Temperature controls randomness",
    content:
      "Temperature scales logits before softmax. Low temperature makes the next-token distribution peaky and deterministic; high temperature flattens probabilities and increases creativity.",
    tags: ["decoding", "temperature", "seed"],
  },
  {
    customId: SEED_CUSTOM_IDS.kvcache,
    summary: "KV cache speeds up autoregressive inference",
    content:
      "During generation, key-value attention states for past tokens can be cached so only the newest token is fully recomputed. That is why later tokens are faster than the first.",
    tags: ["kv-cache", "inference", "seed"],
  },
];

function metaType(metadata: Record<string, unknown> | null | undefined): MemoryCrystal["type"] {
  const t = metadata?.type ?? metadata?.memoryType;
  if (t === "episodic" || t === "semantic" || t === "profile") return t;
  if (metadata?.seed === true || metadata?.source === "seed") return "semantic";
  if (metadata?.source === "generation") return "episodic";
  return "semantic";
}

function docToCrystal(doc: {
  id: string;
  customId?: string | null;
  createdAt?: string;
  metadata?: Record<string, unknown> | null;
  summary?: string | null;
  title?: string | null;
  content?: string | null;
}): MemoryCrystal {
  const metadata = (doc.metadata ?? {}) as Record<string, unknown>;
  const content =
    (typeof doc.content === "string" && doc.content) ||
    (typeof metadata.content === "string" && metadata.content) ||
    (typeof doc.summary === "string" && doc.summary) ||
    (typeof doc.title === "string" && doc.title) ||
    "";
  const summary =
    (typeof metadata.summary === "string" && metadata.summary) ||
    (typeof doc.summary === "string" && doc.summary) ||
    (typeof doc.title === "string" && doc.title) ||
    content.slice(0, 80);
  const importance =
    typeof metadata.importance === "number"
      ? metadata.importance
      : typeof metadata.score === "number"
        ? metadata.score
        : 0.75;

  return {
    id: doc.id,
    customId: doc.customId ?? null,
    summary: String(summary).slice(0, 120),
    content: String(content),
    timestamp: doc.createdAt ?? new Date().toISOString(),
    importance,
    tags: Array.isArray(metadata.tags)
      ? (metadata.tags as string[])
      : typeof metadata.tags === "string"
        ? [metadata.tags]
        : [],
    type: metaType(metadata),
    source:
      metadata.source === "seed" ||
      metadata.source === "generation" ||
      metadata.source === "profile" ||
      metadata.source === "search"
        ? metadata.source
        : metadata.seed === true
          ? "seed"
          : undefined,
  };
}

export async function checkHealth(): Promise<HealthStatus> {
  const baseURL = getSupermemoryBaseURL();
  const containerTag = getContainerTag();
  const hasApiKey = Boolean(getSupermemoryApiKey());
  const configured = isSupermemoryConfigured();

  if (!configured) {
    return {
      ok: false,
      baseURL,
      containerTag,
      latencyMs: 0,
      configured: false,
      hasApiKey: false,
      error:
        "SUPERMEMORY_API_KEY missing. Start Supermemory Local and put the sm_ key in .env.local",
    };
  }

  const start = Date.now();
  try {
    const client = getSupermemoryClient();
    // Lightweight authenticated call — list a page of documents for our container
    await client.documents.list({
      containerTags: [containerTag],
      limit: 1,
    });
    return {
      ok: true,
      baseURL,
      containerTag,
      latencyMs: Date.now() - start,
      configured: true,
      hasApiKey,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return {
      ok: false,
      baseURL,
      containerTag,
      latencyMs: Date.now() - start,
      configured: true,
      hasApiKey,
      error: msg,
    };
  }
}

export async function listVault(limit = 40): Promise<MemoryCrystal[]> {
  const client = getSupermemoryClient();
  const res = await client.documents.list({
    containerTags: [getContainerTag()],
    limit,
    includeContent: true,
    order: "desc",
  });

  return (res.memories ?? []).map((m) => {
    const rawMeta = m.metadata;
    const metadata =
      rawMeta && typeof rawMeta === "object" && !Array.isArray(rawMeta)
        ? (rawMeta as Record<string, unknown>)
        : null;
    return docToCrystal({
      id: m.id,
      customId: m.customId,
      createdAt: m.createdAt,
      metadata,
      summary: m.summary,
      title: m.title,
      content: m.content,
    });
  });
}

export async function ensureSeeded(): Promise<{ seeded: string[]; skipped: string[] }> {
  const client = getSupermemoryClient();
  const containerTag = getContainerTag();
  const existing = await client.documents.list({
    containerTags: [containerTag],
    limit: 100,
  });
  const customIds = new Set(
    (existing.memories ?? [])
      .map((m) => m.customId)
      .filter((id): id is string => Boolean(id))
  );

  const seeded: string[] = [];
  const skipped: string[] = [];

  for (const seed of SEEDS) {
    if (customIds.has(seed.customId)) {
      skipped.push(seed.customId);
      continue;
    }
    await client.add({
      content: seed.content,
      containerTag,
      customId: seed.customId,
      metadata: {
        source: "seed",
        seed: true,
        type: "semantic",
        summary: seed.summary,
        tags: seed.tags,
        importance: 0.9,
        app: "token-factory",
      },
    });
    seeded.push(seed.customId);
  }

  return { seeded, skipped };
}

export async function searchAndProfile(query: string, limit = 5): Promise<RecallResult> {
  const client = getSupermemoryClient();
  const containerTag = getContainerTag();

  const [searchRes, profileRes] = await Promise.all([
    client.search.memories({
      q: query,
      containerTag,
      limit,
      threshold: 0.3,
    }),
    client.profile({
      containerTag,
      q: query,
    }),
  ]);

  const memories: MemoryCrystal[] = (searchRes.results ?? []).map((r) => {
    const text = r.memory ?? r.chunk ?? "";
    const metadata = (r.metadata ?? {}) as Record<string, unknown>;
    return {
      id: r.id,
      summary: text.slice(0, 80),
      content: text,
      timestamp: r.updatedAt ?? new Date().toISOString(),
      importance: r.similarity ?? 0.5,
      score: r.similarity,
      tags: Array.isArray(metadata.tags) ? (metadata.tags as string[]) : [],
      type: metaType(metadata),
      source: "search",
    };
  });

  // Also fold profile search results if present
  const profileSearch = profileRes.searchResults?.results as
    | Array<{ memory?: string; id?: string; similarity?: number }>
    | undefined;
  if (profileSearch?.length) {
    for (const r of profileSearch) {
      if (!r.memory) continue;
      if (memories.some((m) => m.content === r.memory)) continue;
      memories.push({
        id: r.id ?? `profile-hit-${memories.length}`,
        summary: r.memory.slice(0, 80),
        content: r.memory,
        timestamp: new Date().toISOString(),
        importance: r.similarity ?? 0.6,
        score: r.similarity,
        type: "semantic",
        source: "search",
      });
    }
  }

  memories.sort((a, b) => (b.score ?? b.importance) - (a.score ?? a.importance));

  const profile: ProfileSnapshot = {
    static: profileRes.profile?.static ?? [],
    dynamic: profileRes.profile?.dynamic ?? [],
  };

  return {
    memories: memories.slice(0, limit),
    profile,
    searchTimingMs: searchRes.timing ?? 0,
  };
}

export async function persistGeneration(input: {
  prompt: string;
  completion: string;
  summary: string;
}): Promise<MemoryCrystal> {
  const client = getSupermemoryClient();
  const containerTag = getContainerTag();
  const content = `user: ${input.prompt}\nassistant: ${input.completion}`;

  const res = await client.add({
    content,
    containerTag,
    metadata: {
      source: "generation",
      type: "episodic",
      summary: input.summary,
      importance: 0.8,
      app: "token-factory",
      prompt: input.prompt.slice(0, 200),
    },
  });

  return {
    id: res.id,
    summary: input.summary,
    content,
    timestamp: new Date().toISOString(),
    importance: 0.8,
    type: "episodic",
    source: "generation",
    tags: ["conversation", "generation"],
  };
}
