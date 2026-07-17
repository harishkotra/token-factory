"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Square,
  Sparkles,
  Factory,
  Brain,
  Film,
  Flame,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { DEMO_PROMPTS, LEVELS } from "@/lib/levels";
import { useFactoryStore } from "@/store/factory-store";
import { useConnectionStore } from "@/store/connection-store";
import { ConnectionBadge } from "@/components/hud/ConnectionBadge";
import { HelpPanel } from "@/components/hud/HelpPanel";
import { cn } from "@/lib/utils";

/** Top bar + prompt dock only — does not overlay the 3D stage. */
export function TopBar() {
  const mode = useFactoryStore((s) => s.mode);
  const setMode = useFactoryStore((s) => s.setMode);
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <header className="flex shrink-0 items-center justify-between gap-2 px-3 pb-2 pt-3 md:px-4">
      <div className="glass flex items-center gap-2.5 rounded-2xl px-3 py-2">
        <Factory className="h-4 w-4 shrink-0 text-cyan-300" />
        <span className="text-sm font-semibold text-white">Token Factory</span>
        <span className="hidden rounded-full bg-amber-400/15 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-amber-100 sm:inline">
          Supermemory
        </span>
      </div>

      <div className="flex items-center gap-2">
        <ConnectionBadge />
        <HelpPanel open={helpOpen} onOpenChange={setHelpOpen} />
        <div className="glass flex rounded-xl p-0.5">
          {(
            [
              ["playground", "Play"],
              ["levels", "Levels"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={cn(
                "rounded-lg px-2.5 py-1 text-[11px] font-medium transition",
                mode === id
                  ? "bg-cyan-400/20 text-cyan-100"
                  : "text-white/45 hover:text-white/80"
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}

export function PromptDock() {
  const {
    mode,
    setMode,
    level,
    setLevel,
    prompt,
    setPrompt,
    params,
    setParam,
    isRunning,
    runGeneration,
    stop,
    reset,
    chaosMode,
    setChaosMode,
    cinematic,
    setCinematic,
  } = useFactoryStore();

  const smConnected = useConnectionStore((s) => s.status === "connected");
  const tourMode = useConnectionStore((s) => s.tourMode);
  const canGenerate = smConnected && !isRunning;
  const [drawer, setDrawer] = useState<"none" | "decode" | "levels">(
    mode === "levels" ? "levels" : "none"
  );

  return (
    <div className="shrink-0 px-3 pb-3 md:px-4">
      <div className="glass rounded-2xl p-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex gap-2">
              <input
                id="prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={isRunning}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && canGenerate) runGeneration();
                }}
                className="w-full rounded-xl border border-white/10 bg-black/45 px-3 py-2.5 text-sm text-white outline-none ring-cyan-400/40 placeholder:text-white/30 focus:ring-2"
                placeholder="Prompt — try Tell me about Phaser"
              />
              {!isRunning ? (
                <Button
                  onClick={() => runGeneration()}
                  size="lg"
                  disabled={!canGenerate}
                  className="shrink-0"
                >
                  <Play className="h-4 w-4" />
                  <span className="hidden sm:inline">Start</span>
                </Button>
              ) : (
                <Button
                  onClick={() => stop()}
                  variant="danger"
                  size="lg"
                  className="shrink-0"
                >
                  <Square className="h-4 w-4" />
                </Button>
              )}
              <Button
                onClick={() => reset()}
                variant="secondary"
                size="lg"
                className="shrink-0 px-3"
              >
                Reset
              </Button>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {DEMO_PROMPTS.slice(0, 5).map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={isRunning}
                  onClick={() => setPrompt(p)}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-white/50 hover:bg-white/10 hover:text-white/90"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="flex shrink-0 gap-1.5">
            <Button
              size="sm"
              variant={drawer === "decode" ? "default" : "secondary"}
              onClick={() =>
                setDrawer((d) => (d === "decode" ? "none" : "decode"))
              }
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Decode
            </Button>
            <Button
              size="sm"
              variant={drawer === "levels" || mode === "levels" ? "default" : "secondary"}
              onClick={() => {
                setMode("levels");
                setDrawer((d) => (d === "levels" ? "none" : "levels"));
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Levels
            </Button>
          </div>
        </div>

        {tourMode && !smConnected && (
          <p className="mt-2 text-[10px] text-amber-200/75">
            Tour mode — generation blocked until Supermemory is live.
          </p>
        )}
      </div>

      <AnimatePresence>
        {drawer !== "none" && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="glass mt-2 max-h-[36vh] overflow-y-auto rounded-2xl p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-medium text-white">
                  {drawer === "levels" ? "Levels" : "Decoding controls"}
                </span>
                <button
                  type="button"
                  onClick={() => setDrawer("none")}
                  className="rounded-lg p-1 text-white/40 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {drawer === "levels" ? (
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {LEVELS.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        setLevel(l.id);
                        setMode("levels");
                      }}
                      className={cn(
                        "rounded-xl border px-3 py-2.5 text-left transition",
                        level === l.id
                          ? "border-violet-400/45 bg-violet-400/15"
                          : "border-white/5 bg-white/[0.04] hover:bg-white/[0.08]"
                      )}
                    >
                      <div className="text-xs font-semibold text-white">
                        {l.id}. {l.name}
                      </div>
                      <div className="mt-0.5 text-[10px] text-white/45">
                        {l.description}
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant={chaosMode ? "danger" : "secondary"}
                      onClick={() => setChaosMode(!chaosMode)}
                    >
                      <Flame className="h-3 w-3" />
                      Chaos
                    </Button>
                    <Button
                      size="sm"
                      variant={cinematic ? "default" : "secondary"}
                      onClick={() => setCinematic(!cinematic)}
                    >
                      <Film className="h-3 w-3" />
                      Cinema
                    </Button>
                    <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/25 bg-amber-400/10 px-2 py-1 text-[10px] text-amber-100">
                      <Brain className="h-3 w-3" />
                      Memory always on
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <ParamSlider
                      label="Temperature"
                      value={params.temperature}
                      min={0.05}
                      max={5}
                      step={0.05}
                      onChange={(v) => setParam("temperature", v)}
                      display={params.temperature.toFixed(2)}
                    />
                    <ParamSlider
                      label="Top-K"
                      value={params.topK}
                      min={1}
                      max={20}
                      step={1}
                      onChange={(v) => setParam("topK", Math.round(v))}
                      display={String(params.topK)}
                    />
                    <ParamSlider
                      label="Top-P"
                      value={params.topP}
                      min={0.1}
                      max={1}
                      step={0.01}
                      onChange={(v) => setParam("topP", v)}
                      display={params.topP.toFixed(2)}
                    />
                    <ParamSlider
                      label="Context"
                      value={params.contextWindow}
                      min={4}
                      max={32}
                      step={1}
                      onChange={(v) => setParam("contextWindow", Math.round(v))}
                      display={String(params.contextWindow)}
                    />
                    <ParamSlider
                      label="Speed (ms)"
                      value={params.streamingSpeed}
                      min={200}
                      max={2000}
                      step={50}
                      onChange={(v) =>
                        setParam("streamingSpeed", Math.round(v))
                      }
                      display={String(params.streamingSpeed)}
                    />
                    <ParamSlider
                      label="Max tokens"
                      value={params.maxTokens}
                      min={1}
                      max={16}
                      step={1}
                      onChange={(v) => setParam("maxTokens", Math.round(v))}
                      display={String(params.maxTokens)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <ToggleRow
                      label="KV Cache"
                      checked={params.enableKvCache}
                      onChange={(v) => setParam("enableKvCache", v)}
                    />
                    <ToggleRow
                      label="Speculative"
                      checked={params.enableSpeculative}
                      onChange={(v) => setParam("enableSpeculative", v)}
                    />
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ParamSlider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  display,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  display: string;
}) {
  return (
    <div>
      <div className="mb-1 flex justify-between">
        <Label>{label}</Label>
        <span className="font-mono text-[11px] text-cyan-200/90">{display}</span>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(v) => onChange(v[0] ?? value)}
      />
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-2">
      <span className="text-xs text-white/70">{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
