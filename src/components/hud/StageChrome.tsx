"use client";

import { ZoomIn, ZoomOut, Focus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROOMS } from "@/lib/rooms";
import { useFactoryStore } from "@/store/factory-store";
import { cn } from "@/lib/utils";

/** Overlays on the contained 3D stage: room label, zoom, room rail. */
export function StageChrome() {
  const room = useFactoryStore((s) => s.room);
  const setRoom = useFactoryStore((s) => s.setRoom);
  const isRunning = useFactoryStore((s) => s.isRunning);
  const educationalBlurb = useFactoryStore((s) => s.educationalBlurb);
  const stageZoom = useFactoryStore((s) => s.stageZoom);
  const setStageZoom = useFactoryStore((s) => s.setStageZoom);
  const phase = useFactoryStore((s) => s.phase);

  const meta = ROOMS.find((r) => r.id === room);
  const roomIdx = ROOMS.findIndex((r) => r.id === room);
  const blurb =
    isRunning || phase === "memory-retrieve" || phase === "memory-store"
      ? educationalBlurb
      : meta?.blurb ?? educationalBlurb;

  return (
    <>
      {/* Room mode label — always explains what this stage is */}
      <div className="pointer-events-none absolute left-1/2 top-3 z-10 max-w-[min(92%,440px)] -translate-x-1/2">
        <div className="rounded-xl border border-white/10 bg-slate-950/80 px-3.5 py-2 text-center backdrop-blur-md shadow-lg">
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-cyan-300/80">
            Mode
          </p>
          <p className="text-sm font-semibold text-white">
            {meta?.title ?? "Factory"}
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-white/65">{blurb}</p>
        </div>
      </div>

      {/* Zoom: lower stageZoom = closer. Also scroll on the stage. */}
      <div className="pointer-events-auto absolute bottom-3 right-3 z-10 flex items-center gap-1">
        <span className="mr-1 hidden rounded bg-slate-950/70 px-1.5 py-0.5 text-[9px] text-white/40 sm:inline">
          {Math.round((1 / stageZoom) * 100)}%
        </span>
        <Button
          size="icon"
          variant="secondary"
          className="h-8 w-8 bg-slate-950/75 backdrop-blur-md"
          onClick={() => setStageZoom(stageZoom * 1.2)}
          title="Zoom out (see more)"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          variant="secondary"
          className="h-8 w-8 bg-slate-950/75 backdrop-blur-md"
          onClick={() => setStageZoom(stageZoom / 1.2)}
          title="Zoom in (closer)"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon"
          variant="secondary"
          className="h-8 w-8 bg-slate-950/75 backdrop-blur-md"
          onClick={() => setStageZoom(1)}
          title="Reset view"
        >
          <Focus className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Room progress — inside stage, above bottom edge */}
      <div className="pointer-events-auto absolute bottom-3 left-3 right-24 z-10 overflow-x-auto">
        <div className="inline-flex gap-0.5 rounded-xl border border-white/10 bg-slate-950/75 p-1 backdrop-blur-md">
          {ROOMS.map((r, i) => (
            <button
              key={r.id}
              type="button"
              disabled={isRunning}
              onClick={() => setRoom(r.id)}
              title={r.blurb}
              className={cn(
                "rounded-lg px-1.5 py-1 text-[8px] font-medium uppercase tracking-wide transition sm:text-[9px]",
                room === r.id
                  ? "bg-cyan-400/25 text-cyan-100"
                  : "text-white/35 hover:bg-white/5 hover:text-white/70",
                isRunning && "cursor-not-allowed opacity-60"
              )}
            >
              <span
                className={cn(
                  "mx-auto mb-0.5 block h-1 w-1 rounded-full",
                  room === r.id
                    ? "bg-cyan-300"
                    : i < roomIdx
                      ? "bg-white/35"
                      : "bg-white/15"
                )}
              />
              {r.name}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
