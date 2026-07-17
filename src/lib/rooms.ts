import type { RoomMeta, RoomId } from "./types";

/** Room positions along the factory X axis (units). */
export const ROOM_SPACING = 16;

/** Tighter, higher framing — content at mid-height, less empty floor. */
function cam(i: number, y = 5.2, z = 9.5): [number, number, number] {
  return [i * ROOM_SPACING, y, z];
}
function look(i: number, y = 1.4): [number, number, number] {
  return [i * ROOM_SPACING, y, 0];
}

export const ROOMS: RoomMeta[] = [
  {
    id: "tokenizer",
    name: "Tokenizer",
    title: "Tokenizer",
    blurb: "Tokenizer — split text into token cubes (words / subwords).",
    camera: cam(0),
    lookAt: look(0),
  },
  {
    id: "embedding",
    name: "Embedding",
    title: "Embedding",
    blurb: "Embedding — each token becomes a meaning vector (shown as glow).",
    camera: cam(1),
    lookAt: look(1),
  },
  {
    id: "transformer",
    name: "Transformer",
    title: "Transformer",
    blurb: "Transformer — attention mixes all tokens in context.",
    camera: cam(2, 5.8, 10.5),
    lookAt: look(2, 1.8),
  },
  {
    id: "logits",
    name: "Logits",
    title: "Logits",
    blurb: "Logits — raw scores for every possible next token (not probabilities yet).",
    camera: cam(3, 5.4, 10),
    lookAt: look(3, 1.6),
  },
  {
    id: "softmax",
    name: "Softmax",
    title: "Softmax",
    blurb: "Softmax — scores become probabilities that sum to 100%.",
    camera: cam(4, 5.4, 10),
    lookAt: look(4, 1.6),
  },
  {
    id: "temperature",
    name: "Temperature",
    title: "Temperature",
    blurb: "Temperature — low = safe/focused; high = creative/random.",
    camera: cam(5, 5.5, 10),
    lookAt: look(5, 1.5),
  },
  {
    id: "topk",
    name: "Top-K",
    title: "Top-K",
    blurb: "Top-K — keep only the K highest-probability candidates.",
    camera: cam(6, 5.4, 10),
    lookAt: look(6, 1.4),
  },
  {
    id: "topp",
    name: "Top-P",
    title: "Top-P",
    blurb: "Top-P (nucleus) — keep tokens until cumulative probability ≥ P.",
    camera: cam(7, 5.4, 10),
    lookAt: look(7, 1.4),
  },
  {
    id: "sampling",
    name: "Sampling",
    title: "Sampling",
    blurb: "Sampling — randomly pick one remaining token by probability.",
    camera: cam(8, 5.5, 10),
    lookAt: look(8, 1.5),
  },
  {
    id: "append",
    name: "Append",
    title: "Append",
    blurb: "Append — chosen token joins the answer; loop for the next token.",
    camera: cam(9),
    lookAt: look(9),
  },
  {
    id: "context",
    name: "Context",
    title: "Context Window",
    blurb: "Context window — limited length; oldest tokens fall off when full.",
    camera: cam(10, 5.8, 11),
    lookAt: look(10, 1.2),
  },
  {
    id: "kvcache",
    name: "KV Cache",
    title: "KV Cache",
    blurb: "KV Cache — reuse past key/value states so only the new token is heavy.",
    camera: cam(11),
    lookAt: look(11),
  },
  {
    id: "speculative",
    name: "Speculative",
    title: "Speculative",
    blurb: "Speculative decoding — small model drafts ahead; large model verifies.",
    camera: cam(12, 6, 11),
    lookAt: look(12, 1.8),
  },
  {
    id: "memory",
    name: "Memory",
    title: "Memory Vault",
    blurb: "Memory Vault — Supermemory recalls crystals into context, then stores the reply.",
    camera: cam(13, 6, 12),
    lookAt: look(13, 1.8),
  },
];

export function roomIndex(id: RoomId): number {
  return ROOMS.findIndex((r) => r.id === id);
}

export function roomX(id: RoomId): number {
  const i = roomIndex(id);
  return (i >= 0 ? i : 0) * ROOM_SPACING;
}

export function getRoom(id: RoomId): RoomMeta {
  return ROOMS.find((r) => r.id === id) ?? ROOMS[0];
}
