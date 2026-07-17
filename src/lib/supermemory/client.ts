import Supermemory from "supermemory";
import {
  getSupermemoryApiKey,
  getSupermemoryBaseURL,
  isSupermemoryConfigured,
} from "./config";

let client: Supermemory | null = null;

/**
 * Singleton Supermemory SDK client pointed at local server.
 * Throws if API key is not configured — callers should check health first.
 */
export function getSupermemoryClient(): Supermemory {
  if (!isSupermemoryConfigured()) {
    throw new Error(
      "SUPERMEMORY_API_KEY is not set. Run `npx supermemory local`, copy the sm_ key, and add it to .env.local"
    );
  }
  if (!client) {
    client = new Supermemory({
      apiKey: getSupermemoryApiKey()!,
      baseURL: getSupermemoryBaseURL(),
    });
  }
  return client;
}

/** Reset singleton (tests / key rotation). */
export function resetSupermemoryClient() {
  client = null;
}
