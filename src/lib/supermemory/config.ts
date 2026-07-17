/**
 * Supermemory Local is required infrastructure for Token Factory.
 * Default target: http://localhost:6767
 */
export function getSupermemoryBaseURL(): string {
  return (
    process.env.SUPERMEMORY_BASE_URL ||
    process.env.SUPERMEMORY_API_URL ||
    "http://localhost:6767"
  );
}

export function getSupermemoryApiKey(): string | undefined {
  const key = process.env.SUPERMEMORY_API_KEY?.trim();
  return key || undefined;
}

export function getContainerTag(): string {
  return process.env.SUPERMEMORY_CONTAINER_TAG || "token_factory";
}

export function isSupermemoryConfigured(): boolean {
  // Local server still needs a key from first boot; we surface misconfigured if missing
  return Boolean(getSupermemoryApiKey());
}

export const SEED_CUSTOM_IDS = {
  phaser: "tf-seed-phaser",
  tokens: "tf-seed-tokens",
  temperature: "tf-seed-temperature",
  kvcache: "tf-seed-kvcache",
} as const;
