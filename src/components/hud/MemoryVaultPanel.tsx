"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Brain, X, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFactoryStore } from "@/store/factory-store";
import { useConnectionStore } from "@/store/connection-store";
import type { MemoryCrystal } from "@/lib/types";
import { cn } from "@/lib/utils";

export function MemoryVaultPanel() {
  const memories = useFactoryStore((s) => s.memories);
  const setMemories = useFactoryStore((s) => s.setMemories);
  const refreshVault = useFactoryStore((s) => s.refreshVault);
  const retrieved = useFactoryStore((s) => s.retrievedMemories);
  const profile = useFactoryStore((s) => s.profile);
  const setRoom = useFactoryStore((s) => s.setRoom);
  const connected = useConnectionStore((s) => s.status === "connected");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!connected) {
      setError("Supermemory offline");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await refreshVault();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load vault");
      setMemories([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (connected) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connected]);

  const retrievedIds = new Set(retrieved.map((m) => m.id));

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          load();
          setRoom("memory");
        }}
        className="absolute right-3 top-3 z-20 flex items-center gap-2 rounded-full border border-amber-400/35 bg-slate-950/80 px-3 py-1.5 text-xs text-amber-100 shadow-lg backdrop-blur-md hover:bg-amber-400/15"
      >
        <Brain className="h-3.5 w-3.5" />
        Vault
        <span className="rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-medium">
          {memories.length}
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="absolute bottom-14 right-3 top-12 z-30 flex w-[min(320px,88vw)] flex-col rounded-2xl border border-amber-400/25 bg-slate-950/95 shadow-2xl backdrop-blur-xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-3.5 py-2.5">
              <div>
                <h2 className="flex items-center gap-1.5 text-sm font-semibold text-white">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  Memory Vault
                </h2>
                <p className="text-[10px] text-white/40">
                  Live · <code className="text-amber-200/60">token_factory</code>
                </p>
              </div>
              <div className="flex gap-0.5">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={load}
                  disabled={loading || !connected}
                >
                  <RefreshCw
                    className={cn("h-4 w-4", loading && "animate-spin")}
                  />
                </Button>
                <Button size="icon" variant="ghost" onClick={() => setOpen(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {(profile.static.length > 0 || profile.dynamic.length > 0) && (
              <div className="border-b border-white/10 px-3 py-2">
                <p className="text-[10px] font-medium uppercase tracking-wider text-violet-300/80">
                  Profile
                </p>
                <ul className="mt-1 max-h-14 space-y-0.5 overflow-y-auto text-[10px] text-white/55">
                  {profile.static.map((s, i) => (
                    <li key={`s-${i}`}>
                      <span className="text-violet-300">static</span> · {s}
                    </li>
                  ))}
                  {profile.dynamic.map((s, i) => (
                    <li key={`d-${i}`}>
                      <span className="text-fuchsia-300">dynamic</span> · {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex-1 space-y-2 overflow-y-auto p-2.5">
              {error && (
                <p className="rounded-lg border border-rose-400/30 bg-rose-500/10 p-2 text-xs text-rose-100">
                  {error}
                </p>
              )}
              {!connected && (
                <p className="p-3 text-center text-xs text-white/40">
                  Connect Supermemory to load the vault.
                </p>
              )}
              {connected && memories.length === 0 && !loading && (
                <p className="p-3 text-center text-xs text-white/40">
                  Empty vault — seeds load on connect, or run a generation.
                </p>
              )}
              {memories.map((m) => (
                <CrystalCard
                  key={m.id}
                  memory={m}
                  hot={retrievedIds.has(m.id)}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function CrystalCard({
  memory,
  hot,
}: {
  memory: MemoryCrystal;
  hot: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border p-2.5 transition",
        hot
          ? "border-amber-400/50 bg-amber-400/10"
          : "border-white/10 bg-white/[0.04]"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium leading-snug text-white">
          {memory.summary}
        </p>
        <span
          className={cn(
            "shrink-0 rounded-full px-1.5 py-0.5 text-[9px] uppercase",
            memory.type === "episodic"
              ? "bg-violet-400/20 text-violet-200"
              : "bg-cyan-400/20 text-cyan-200"
          )}
        >
          {memory.type}
        </span>
      </div>
      <p className="mt-1 line-clamp-2 text-[10px] text-white/40">
        {memory.content}
      </p>
    </div>
  );
}
