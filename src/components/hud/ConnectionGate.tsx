"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { Brain, Loader2, RefreshCw, Server, KeyRound, Film } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConnectionStore } from "@/store/connection-store";

/**
 * Full-screen gate when Supermemory Local is not reachable.
 * Token Factory cannot generate without the memory core.
 */
export function ConnectionGate() {
  const status = useConnectionStore((s) => s.status);
  const health = useConnectionStore((s) => s.health);
  const checkConnection = useConnectionStore((s) => s.checkConnection);
  const seeding = useConnectionStore((s) => s.seeding);
  const seedMessage = useConnectionStore((s) => s.seedMessage);
  const tourMode = useConnectionStore((s) => s.tourMode);
  const setTourMode = useConnectionStore((s) => s.setTourMode);

  useEffect(() => {
    checkConnection();
  }, [checkConnection]);

  if (status === "connected" || tourMode) return null;

  const checking = status === "checking";

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#020617]/92 p-4 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass w-full max-w-lg rounded-3xl p-6 md:p-8"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-200">
            <Brain className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-white">
              Supermemory is required
            </h1>
            <p className="text-sm text-white/55">
              Token Factory&apos;s core is persistent memory on{" "}
              <code className="text-cyan-300">localhost:6767</code>
            </p>
          </div>
        </div>

        <ol className="mt-6 space-y-3 text-sm text-white/75">
          <li className="flex gap-3 rounded-xl bg-white/5 p-3">
            <Server className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
            <div>
              <p className="font-medium text-white">1. Start Supermemory Local</p>
              <pre className="mt-1 overflow-x-auto rounded-lg bg-black/40 p-2 text-[11px] text-cyan-100/90">
                npx supermemory local{"\n"}# or: supermemory-server
              </pre>
            </div>
          </li>
          <li className="flex gap-3 rounded-xl bg-white/5 p-3">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />
            <div>
              <p className="font-medium text-white">2. Configure the app</p>
              <pre className="mt-1 overflow-x-auto rounded-lg bg-black/40 p-2 text-[11px] text-cyan-100/90">
                {`# .env.local
SUPERMEMORY_BASE_URL=http://localhost:6767
SUPERMEMORY_API_KEY=sm_...   # from first boot
SUPERMEMORY_CONTAINER_TAG=token_factory`}
              </pre>
              <p className="mt-1 text-[11px] text-white/40">
                Restart <code className="text-white/60">npm run dev</code> after editing env.
              </p>
            </div>
          </li>
          <li className="flex gap-3 rounded-xl bg-white/5 p-3">
            <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            <div>
              <p className="font-medium text-white">3. Retry connection</p>
              <p className="text-xs text-white/45">
                We&apos;ll seed demo crystals (Phaser, tokens, temperature) into your graph.
              </p>
            </div>
          </li>
        </ol>

        {health?.error && (
          <p className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-100">
            {health.error}
          </p>
        )}

        {seedMessage && (
          <p className="mt-3 text-xs text-white/50">{seedMessage}</p>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          <Button onClick={() => checkConnection()} disabled={checking || seeding} size="lg">
            {checking || seeding ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            {checking ? "Checking…" : seeding ? "Seeding…" : "Retry connection"}
          </Button>
          <Button
            variant="secondary"
            size="lg"
            onClick={() => setTourMode(true)}
          >
            <Film className="h-4 w-4" />
            Tour only (no generation)
          </Button>
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-white/35">
          Tour mode lets you fly the empty factory. It cannot recall or store crystals —
          Start Factory stays blocked until Supermemory is live.
        </p>
      </motion.div>
    </div>
  );
}
