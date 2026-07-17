"use client";

import dynamic from "next/dynamic";
import { TopBar, PromptDock } from "@/components/hud/ControlPanel";
import { ResponsePanel } from "@/components/hud/ResponsePanel";
import { StageChrome } from "@/components/hud/StageChrome";
import { MemoryVaultPanel } from "@/components/hud/MemoryVaultPanel";
import { ConnectionGate } from "@/components/hud/ConnectionGate";

const FactoryScene = dynamic(
  () =>
    import("@/components/factory/FactoryScene").then((m) => m.FactoryScene),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#020617]">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-300" />
          <p className="mt-3 text-sm text-cyan-100/70">
            Booting Token Factory…
          </p>
        </div>
      </div>
    ),
  }
);

/**
 * Column layout: chrome never paints over the 3D stage.
 * Stage is a contained, framed viewport with its own zoom chrome.
 */
export function TokenFactoryApp() {
  return (
    <main className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#020617] text-slate-100">
      <TopBar />

      {/* Contained 3D stage */}
      <div className="relative mx-3 min-h-0 flex-1 md:mx-4">
        <div className="relative h-full min-h-[220px] overflow-hidden rounded-2xl border border-white/10 bg-[#020617] shadow-[inset_0_0_60px_rgba(0,0,0,0.45)] ring-1 ring-cyan-400/10">
          <FactoryScene />
          <StageChrome />
        </div>
        {/* Vault FAB — relative to stage column */}
        <MemoryVaultPanel />
      </div>

      {/* Clear response surface (not over 3D) */}
      <div className="shrink-0 px-3 pt-2 md:px-4">
        <ResponsePanel />
      </div>

      {/* Prompt + decode drawers */}
      <PromptDock />

      <ConnectionGate />
    </main>
  );
}
