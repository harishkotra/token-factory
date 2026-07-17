"use client";

import { create } from "zustand";
import type { ConnectionStatus, HealthStatus } from "@/lib/types";

interface ConnectionState {
  status: ConnectionStatus;
  health: HealthStatus | null;
  lastCheckedAt: number | null;
  seeding: boolean;
  seedMessage: string | null;
  tourMode: boolean;

  setTourMode: (v: boolean) => void;
  checkConnection: () => Promise<boolean>;
  seedIfNeeded: () => Promise<void>;
}

export const useConnectionStore = create<ConnectionState>((set, get) => ({
  status: "checking",
  health: null,
  lastCheckedAt: null,
  seeding: false,
  seedMessage: null,
  tourMode: false,

  setTourMode: (v) => set({ tourMode: v }),

  checkConnection: async () => {
    set({ status: "checking" });
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      const health = (await res.json()) as HealthStatus;
      const ok = Boolean(health.ok);
      const nextStatus: ConnectionStatus = !health.configured
        ? "misconfigured"
        : ok
          ? "connected"
          : "disconnected";
      set({
        health,
        lastCheckedAt: Date.now(),
        status: nextStatus,
      });
      // Keep HUD status in sync (lazy import avoids circular deps with factory-store)
      const { useFactoryStore } = await import("./factory-store");
      const factory = useFactoryStore.getState();
      if (!factory.isRunning && factory.phase === "idle") {
        if (ok) {
          useFactoryStore.setState({
            statusMessage: `Ready — Supermemory live · ${health.latencyMs}ms`,
            lastError: null,
          });
        } else {
          useFactoryStore.setState({
            statusMessage: health.configured
              ? "Connect Supermemory to begin"
              : "Set SUPERMEMORY_API_KEY in .env.local",
          });
        }
      }
      if (ok) {
        await get().seedIfNeeded();
        // After seed, refresh ready message if still idle
        const after = useFactoryStore.getState();
        if (!after.isRunning && after.phase === "idle") {
          const seedNote = get().seedMessage;
          useFactoryStore.setState({
            statusMessage: seedNote
              ? `Ready — ${seedNote}`
              : `Ready — Supermemory live · ${health.latencyMs}ms`,
          });
        }
      }
      return ok;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Network error";
      set({
        status: "disconnected",
        lastCheckedAt: Date.now(),
        health: {
          ok: false,
          baseURL: "http://localhost:6767",
          containerTag: "token_factory",
          latencyMs: 0,
          configured: true,
          hasApiKey: true,
          error: msg,
        },
      });
      const { useFactoryStore } = await import("./factory-store");
      const factory = useFactoryStore.getState();
      if (!factory.isRunning && factory.phase === "idle") {
        useFactoryStore.setState({
          statusMessage: "Connect Supermemory to begin",
          lastError: msg,
        });
      }
      return false;
    }
  },

  seedIfNeeded: async () => {
    if (get().status !== "connected" && get().health?.ok !== true) return;
    set({ seeding: true, seedMessage: "Seeding demo crystals…" });
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        set({
          seedMessage: data.error ?? "Seed failed",
          seeding: false,
        });
        return;
      }
      const seeded = (data.seeded as string[])?.length ?? 0;
      const skipped = (data.skipped as string[])?.length ?? 0;
      set({
        seedMessage:
          seeded > 0
            ? `Seeded ${seeded} demo crystal(s) into Supermemory`
            : `Vault ready (${skipped} seeds already present)`,
        seeding: false,
      });
    } catch (e) {
      set({
        seeding: false,
        seedMessage: e instanceof Error ? e.message : "Seed failed",
      });
    }
  },
}));
