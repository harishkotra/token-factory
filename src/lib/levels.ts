import type { LevelDef } from "./types";

/**
 * Every level runs Supermemory retrieve → factory → persist.
 * Levels teach decoding knobs on top of the memory spine.
 */
export const LEVELS: LevelDef[] = [
  {
    id: 1,
    name: "First Recall",
    description: "Search the vault, enrich context, forge one token.",
    unlockRoom: "memory",
    defaultParams: {
      temperature: 0.8,
      topK: 50,
      topP: 1,
      maxTokens: 1,
      enableKvCache: false,
      enableSpeculative: false,
    },
    goal: "Watch Supermemory crystals join the prompt before generation.",
    demoPrompt: "Tell me about Phaser",
  },
  {
    id: 2,
    name: "Temperature",
    description: "Dial creativity after memory enrich.",
    unlockRoom: "temperature",
    defaultParams: {
      temperature: 0.1,
      maxTokens: 3,
      enableKvCache: false,
      enableSpeculative: false,
    },
    goal: "Compare low vs high temperature with memory-backed context.",
    demoPrompt: "The future of AI is",
  },
  {
    id: 3,
    name: "Top-K Gate",
    description: "Vaporize weak candidates with a laser gate.",
    unlockRoom: "topk",
    defaultParams: {
      temperature: 0.9,
      topK: 3,
      topP: 1,
      maxTokens: 3,
      enableKvCache: false,
      enableSpeculative: false,
    },
    goal: "Set Top-K after recall and watch losers fall.",
    demoPrompt: "Once upon a time",
  },
  {
    id: 4,
    name: "Nucleus (Top-P)",
    description: "Fill the probability bucket until it stops.",
    unlockRoom: "topp",
    defaultParams: {
      temperature: 0.9,
      topK: 50,
      topP: 0.9,
      maxTokens: 3,
      enableKvCache: false,
      enableSpeculative: false,
    },
    goal: "See nucleus sampling fill the bucket.",
    demoPrompt: "In a distant galaxy",
  },
  {
    id: 5,
    name: "Context Window",
    description: "Memory + prompt fill the conveyor; oldest fall off.",
    unlockRoom: "context",
    defaultParams: {
      contextWindow: 8,
      maxTokens: 12,
      temperature: 0.7,
      enableKvCache: false,
      enableSpeculative: false,
    },
    goal: "Fill the window until tokens fall off.",
    demoPrompt: "Count with me one two three",
  },
  {
    id: 6,
    name: "KV Cache",
    description: "Second pass stamps old tokens as Cached.",
    unlockRoom: "kvcache",
    defaultParams: {
      maxTokens: 5,
      enableKvCache: true,
      enableSpeculative: false,
    },
    goal: "Enable KV cache after memory inject.",
    demoPrompt: "Explain tokens briefly",
  },
  {
    id: 7,
    name: "Speculative",
    description: "Draft factory races. Verifier accepts or sparks.",
    unlockRoom: "speculative",
    defaultParams: {
      maxTokens: 6,
      enableKvCache: true,
      enableSpeculative: true,
    },
    goal: "Watch draft vs verify on memory-enriched context.",
    demoPrompt: "Robots dream of",
  },
  {
    id: 8,
    name: "Crystal Forge",
    description: "Full loop: recall, generate, persist, grow the graph.",
    unlockRoom: "memory",
    defaultParams: {
      maxTokens: 8,
      enableKvCache: true,
      enableSpeculative: false,
    },
    goal: "Complete a turn and see a new episodic crystal in the vault.",
    demoPrompt: "Why does temperature matter",
  },
];

export const DEMO_PROMPTS = [
  "Tell me about Phaser",
  "Hello",
  "The future of AI is",
  "Explain softmax simply",
  "Why does temperature matter",
  "What are tokens",
  "Robots dream of",
  "How does KV cache help",
  "Once upon a time",
  "Memory crystals store",
];
