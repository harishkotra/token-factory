"use client";

import { Brain, Loader2 } from "lucide-react";
import { useConnectionStore } from "@/store/connection-store";
import { cn } from "@/lib/utils";

export function ConnectionBadge() {
  const status = useConnectionStore((s) => s.status);
  const health = useConnectionStore((s) => s.health);
  const tourMode = useConnectionStore((s) => s.tourMode);
  const checkConnection = useConnectionStore((s) => s.checkConnection);

  const label =
    tourMode && status !== "connected"
      ? "Tour mode"
      : status === "connected"
        ? `Supermemory · live · ${health?.latencyMs ?? "—"}ms`
        : status === "checking"
          ? "Checking Supermemory…"
          : status === "misconfigured"
            ? "API key missing"
            : "Supermemory offline";

  return (
    <button
      type="button"
      onClick={() => checkConnection()}
      className={cn(
        "pointer-events-auto flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium backdrop-blur-md transition",
        status === "connected"
          ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-100"
          : tourMode
            ? "border-amber-400/40 bg-amber-400/10 text-amber-100"
            : status === "checking"
              ? "border-white/15 bg-white/5 text-white/60"
              : "border-rose-400/40 bg-rose-400/10 text-rose-100"
      )}
      title={health?.baseURL}
    >
      {status === "checking" ? (
        <Loader2 className="h-3 w-3 animate-spin" />
      ) : (
        <Brain className="h-3 w-3" />
      )}
      {label}
    </button>
  );
}
