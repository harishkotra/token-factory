"use client";

import { motion } from "framer-motion";
import { Brain, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { ROOMS } from "@/lib/rooms";
import { useFactoryStore } from "@/store/factory-store";
import { cn } from "@/lib/utils";

/** Clear “AI is responding” surface — separate from the 3D stage. */
export function ResponsePanel() {
  const prompt = useFactoryStore((s) => s.prompt);
  const generated = useFactoryStore((s) => s.generated);
  const isRunning = useFactoryStore((s) => s.isRunning);
  const phase = useFactoryStore((s) => s.phase);
  const statusMessage = useFactoryStore((s) => s.statusMessage);
  const room = useFactoryStore((s) => s.room);
  const retrievedMemories = useFactoryStore((s) => s.retrievedMemories);
  const searchTimingMs = useFactoryStore((s) => s.searchTimingMs);
  const lastError = useFactoryStore((s) => s.lastError);
  const educationalBlurb = useFactoryStore((s) => s.educationalBlurb);

  const roomMeta = ROOMS.find((r) => r.id === room);
  const completion = generated.join(" ");
  const busy =
    isRunning ||
    phase === "memory-retrieve" ||
    phase === "memory-store" ||
    phase === "streaming";

  return (
    <div
      className={cn(
        "glass shrink-0 rounded-2xl border px-4 py-3 transition-colors",
        busy
          ? "border-cyan-400/35 shadow-[0_0_28px_rgba(34,211,238,0.12)]"
          : phase === "complete"
            ? "border-emerald-400/25"
            : phase === "error"
              ? "border-rose-400/35"
              : "border-white/10"
      )}
    >
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-white/40">
          Response
        </span>
        {busy && (
          <span className="inline-flex items-center gap-1 rounded-full bg-cyan-400/15 px-2 py-0.5 text-[10px] font-medium text-cyan-200">
            <Loader2 className="h-3 w-3 animate-spin" />
            Generating
          </span>
        )}
        {phase === "complete" && !busy && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-medium text-emerald-200">
            <CheckCircle2 className="h-3 w-3" />
            Complete
          </span>
        )}
        {phase === "error" && (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-400/15 px-2 py-0.5 text-[10px] font-medium text-rose-200">
            <AlertCircle className="h-3 w-3" />
            Error
          </span>
        )}
        <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-white/50">
          {roomMeta?.name ?? room}
        </span>
        {retrievedMemories.length > 0 && (
          <span className="inline-flex items-center gap-1 text-[10px] text-amber-200/85">
            <Brain className="h-3 w-3" />
            {retrievedMemories.length} memories
            {searchTimingMs > 0 ? ` · ${searchTimingMs}ms` : ""}
          </span>
        )}
        <span className="ml-auto max-w-[40%] truncate text-[10px] text-white/35">
          {statusMessage}
        </span>
      </div>

      <div className="min-h-[3.25rem]">
        <p className="text-[11px] text-white/40">
          <span className="text-white/30">You · </span>
          {prompt || "…"}
        </p>
        <motion.p
          key={completion || phase}
          initial={busy ? { opacity: 0.7 } : false}
          animate={{ opacity: 1 }}
          className={cn(
            "mt-1 text-sm leading-relaxed",
            completion ? "text-violet-100" : "text-white/25"
          )}
        >
          <span className="font-sans text-white/30">Answer · </span>
          <span className="font-medium">
            {completion ||
              (busy ? "…" : "Press Start — answer streams here from memory + factory")}
          </span>
          {busy && completion && (
            <span className="ml-0.5 inline-block h-3.5 w-1.5 animate-pulse bg-cyan-300/80 align-middle" />
          )}
        </motion.p>
        {(completion || busy) && (
          <p className="mt-1.5 text-[10px] leading-snug text-white/35">
            Educational simulator: next tokens are guided by Supermemory recall (and demo plans),
            while the 3D rooms show logits → sample. Not a hosted chat API.
          </p>
        )}
      </div>

      {busy && (
        <p className="mt-2 text-[11px] text-cyan-100/60">{educationalBlurb}</p>
      )}
      {lastError && (
        <p className="mt-2 text-[11px] text-rose-300">{lastError}</p>
      )}
    </div>
  );
}
