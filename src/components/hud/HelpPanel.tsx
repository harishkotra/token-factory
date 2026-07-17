"use client";

import { motion, AnimatePresence } from "framer-motion";
import { HelpCircle, X, Brain, Factory, Sparkles, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function HelpPanel({ open, onOpenChange }: Props) {
  return (
    <>
      <Button
        size="sm"
        variant="secondary"
        className="pointer-events-auto"
        onClick={() => onOpenChange(true)}
        title="About Token Factory"
      >
        <HelpCircle className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Help</span>
      </Button>

      <AnimatePresence>
        {open && (
          <>
            <motion.button
              type="button"
              aria-label="Close help"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="pointer-events-auto fixed inset-0 z-40 bg-black/55 backdrop-blur-sm"
              onClick={() => onOpenChange(false)}
            />
            <motion.aside
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 24 }}
              className="pointer-events-auto fixed bottom-3 right-3 top-3 z-50 flex w-[min(400px,94vw)] flex-col rounded-2xl border border-white/10 bg-slate-950/95 shadow-2xl backdrop-blur-xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <div>
                  <h2 className="text-base font-semibold text-white">About Token Factory</h2>
                  <p className="text-[11px] text-white/45">What · Why · How</p>
                </div>
                <Button size="icon" variant="ghost" onClick={() => onOpenChange(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 text-sm text-white/75">
                <section>
                  <h3 className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                    <Factory className="h-3.5 w-3.5" />
                    What is this?
                  </h3>
                  <p className="leading-relaxed text-white/70">
                    An interactive <strong className="text-white">educational visualization</strong> of
                    how large language models generate text — tokens, logits, softmax, temperature,
                    top-k/p, sampling, context windows, KV cache, and speculative decoding — plus
                    long-term memory via{" "}
                    <strong className="text-amber-200">Supermemory</strong>.
                  </p>
                </section>

                <section>
                  <h3 className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                    <Brain className="h-3.5 w-3.5" />
                    Why it exists
                  </h3>
                  <p className="leading-relaxed text-white/70">
                    LLM inference is usually invisible math. Token Factory turns each step into a
                    factory room so you can <em>see</em> why temperature changes creativity, why top-p
                    drops weak candidates, and how memory crystals enrich the next prompt. Built for
                    demos, teaching, and hackathons.
                  </p>
                </section>

                <section>
                  <h3 className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    How to use
                  </h3>
                  <ol className="list-decimal space-y-2 pl-4 leading-relaxed text-white/70">
                    <li>
                      Confirm the badge says <strong className="text-emerald-300">Supermemory · live</strong>.
                    </li>
                    <li>
                      Type a prompt (try <code className="text-cyan-200">Tell me about Phaser</code>).
                    </li>
                    <li>
                      Press <strong className="text-white">Start</strong>. Watch the Response card
                      stream tokens while the stage shows the active room.
                    </li>
                    <li>
                      Open <strong className="text-white">Vault</strong> for memory crystals;{" "}
                      <strong className="text-white">Decode</strong> for temperature / top-k / top-p.
                    </li>
                    <li>
                      Use room dots under the stage to tour rooms when idle.
                    </li>
                  </ol>
                </section>

                <section>
                  <h3 className="mb-1.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                    <ZoomIn className="h-3.5 w-3.5" />
                    Stage controls
                  </h3>
                  <ul className="list-disc space-y-1.5 pl-4 leading-relaxed text-white/70">
                    <li>
                      <strong className="text-white">Scroll</strong> or pinch to zoom the 3D stage.
                    </li>
                    <li>
                      <strong className="text-white">Drag</strong> to orbit around the active room.
                    </li>
                    <li>
                      Use <strong className="text-white">+/−</strong> and Reset on the stage chrome.
                    </li>
                    <li>
                      While generating, the camera eases gently so the view stays readable.
                    </li>
                  </ul>
                </section>

                <section className="rounded-xl border border-white/10 bg-white/[0.04] p-3 text-[12px] leading-relaxed text-white/55">
                  Decoding is an <strong className="text-white/80">educational simulator</strong>{" "}
                  (not a hosted LLM API). Memory recall and crystal storage use your local
                  Supermemory server at <code className="text-cyan-200/90">localhost:6767</code>.
                </section>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
