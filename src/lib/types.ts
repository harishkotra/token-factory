/** Factory pipeline stages (rooms) */
export type RoomId =
  | "tokenizer"
  | "embedding"
  | "transformer"
  | "logits"
  | "softmax"
  | "temperature"
  | "topk"
  | "topp"
  | "sampling"
  | "append"
  | "context"
  | "kvcache"
  | "speculative"
  | "memory";

export type AppMode = "levels" | "playground" | "cinematic";

export type GenerationPhase =
  | "idle"
  | "tokenizing"
  | "embedding"
  | "transforming"
  | "scoring"
  | "softmaxing"
  | "temperature"
  | "filtering-k"
  | "filtering-p"
  | "sampling"
  | "appending"
  | "streaming"
  | "memory-retrieve"
  | "memory-store"
  | "complete"
  | "error";

export type ConnectionStatus =
  | "checking"
  | "connected"
  | "disconnected"
  | "misconfigured";

export interface TokenCube {
  id: string;
  text: string;
  /** Logit score before softmax */
  logit: number;
  /** Probability after softmax + temperature */
  probability: number;
  /** Visual rank after filters */
  alive: boolean;
  selected: boolean;
  cached: boolean;
  color: string;
  /** Height/glow scale 0-1 for visualization */
  intensity: number;
}

export type ContextTokenKind = "prompt" | "memory" | "profile";

export interface ContextToken {
  id: string;
  text: string;
  position: number;
  isMemory: boolean;
  kind: ContextTokenKind;
  cached: boolean;
}

export interface MemoryCrystal {
  id: string;
  summary: string;
  content: string;
  timestamp: string;
  importance: number;
  tags?: string[];
  type: "episodic" | "semantic" | "profile";
  source?: "generation" | "seed" | "profile" | "search";
  customId?: string | null;
  score?: number;
}

export interface ProfileSnapshot {
  static: string[];
  dynamic: string[];
}

export interface RecallResult {
  memories: MemoryCrystal[];
  profile: ProfileSnapshot;
  searchTimingMs: number;
}

export interface DecodingParams {
  temperature: number;
  topK: number;
  topP: number;
  contextWindow: number;
  streamingSpeed: number; // ms per token step
  enableKvCache: boolean;
  enableSpeculative: boolean;
  maxTokens: number;
}

export interface RoomMeta {
  id: RoomId;
  name: string;
  title: string;
  blurb: string;
  camera: [number, number, number];
  lookAt: [number, number, number];
}

export interface LevelDef {
  id: number;
  name: string;
  description: string;
  unlockRoom: RoomId;
  defaultParams: Partial<DecodingParams>;
  goal: string;
  demoPrompt: string;
}

export interface HealthStatus {
  ok: boolean;
  baseURL: string;
  containerTag: string;
  latencyMs: number;
  configured: boolean;
  error?: string;
  hasApiKey: boolean;
}
