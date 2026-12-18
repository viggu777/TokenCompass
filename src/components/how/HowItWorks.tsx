"use client";

import { useEffect, useRef, useState } from "react";
import { FieldOriginBadge } from "@/components/intake/FieldOriginBadge";

interface Step {
  tab: string;
  title: string;
  body: string;
  panel: () => React.ReactNode;
}

function MockFieldRow({
  label,
  value,
  origin,
}: {
  label: string;
  value: string;
  origin: "explicit" | "inferred" | "missing";
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-lg border border-white/10 bg-black/30 px-3.5 py-2.5 text-sm">
      <span className="text-zinc-400">{label}</span>
      <span className="flex items-center gap-2.5">
        <span className="font-medium text-white">{value}</span>
        <FieldOriginBadge origin={origin} />
      </span>
    </div>
  );
}

const STEPS: Step[] = [
  {
    tab: "Describe",
    title: "Describe it in plain English",
    body: "No spreadsheets, no token guessing games. Write one or two sentences about your workload — the AI only extracts facts, and anything you did not say stays missing.",
    panel: () => (
      <div className="space-y-3">
        <div className="rounded-2xl rounded-bl-md border border-white/10 bg-white/[0.06] p-4 text-sm leading-6 text-zinc-200">
          “We run a support bot, about 40k chats a month with a long system
          prompt, plus a nightly job that tags tickets.”
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
            40,000 requests · stated
          </span>
          <span className="rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-xs font-medium text-sky-300">
            Chat task · implied
          </span>
          <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-300">
            Token counts · not stated — stays missing
          </span>
        </div>
      </div>
    ),
  },
  {
    tab: "Review",
    title: "Review and edit every field",
    body: "Extracted values appear with provenance badges. Fix anything, fill what is missing, then calculate — the engine never sees an unreviewed guess.",
    panel: () => (
      <div className="space-y-2.5">
        <MockFieldRow label="Provider" value="OpenAI" origin="explicit" />
        <MockFieldRow label="Monthly requests" value="40,000" origin="explicit" />
        <MockFieldRow label="Task type" value="Chat" origin="inferred" />
        <MockFieldRow label="Avg input tokens" value="— please enter" origin="missing" />
      </div>
    ),
  },
  {
    tab: "Calculate",
    title: "Deterministic math, sourced prices",
    body: "No LLM touches the numbers. Levers apply in a fixed order — downgrade, routing, caching, batch — each measured on what remains, so savings never double-count.",
    panel: () => (
      <div className="space-y-3">
        {[
          ["Model downgrade", "86%", "bg-emerald-500"],
          ["Routing", "52%", "bg-teal-500"],
          ["Prompt caching", "34%", "bg-sky-500"],
          ["Batch pricing", "21%", "bg-violet-500"],
        ].map(([label, width, color]) => (
          <div key={label} className="flex items-center gap-3 text-sm">
            <span className="w-36 shrink-0 text-zinc-400">{label}</span>
            <span className="h-4 flex-1 overflow-hidden rounded bg-white/10" aria-hidden="true">
              <span className={`lever-bar block h-full ${color}`} style={{ width }} />
            </span>
          </div>
        ))}
        <p className="text-xs text-zinc-400">
          Illustrative proportions. Your chart comes from your inputs and the checked catalog.
        </p>
      </div>
    ),
  },
  {
    tab: "Honest savings",
    title: "Honest savings, every time",
    body: "Big saving? We show how to capture more with committed capacity. Little or none? We say so plainly instead of inventing a discount to impress you.",
    panel: () => (
      <div className="space-y-3 text-sm">
        <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-4">
          <p className="font-semibold text-emerald-300">Over $1,000/month potential</p>
          <p className="mt-1 text-zinc-300">
            Meterline committed capacity is surfaced prominently — labelled as a
            scenario, never disguised as a quote.
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
          <p className="font-semibold text-white">Under $50/month or already efficient</p>
          <p className="mt-1 text-zinc-400">
            We say there is little to save and offer a price-drop alert instead
            of manufacturing savings.
          </p>
        </div>
      </div>
    ),
  },
];

/**
 * Interactive "How it works" stepper: click a step tab, use Next/Back, or
 * let it auto-play (pauses permanently on manual interaction and under
 * prefers-reduced-motion).
 */
export function HowItWorks() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (paused) return;
    timerRef.current = window.setInterval(() => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      setActive((current) => (current + 1) % STEPS.length);
    }, 5_000);
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, [paused]);

  function goTo(index: number) {
    setPaused(true);
    setActive(((index % STEPS.length) + STEPS.length) % STEPS.length);
  }

  const step = STEPS[active];

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-heading"
      className="scroll-mt-24"
      onMouseEnter={() => setPaused(true)}
      onFocusCapture={() => setPaused(true)}
    >
      <h2 id="how-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
        How it works
      </h2>
      <p className="mt-2 max-w-2xl text-zinc-400">
        Click through the four steps — this is exactly the journey your
        workload takes below.
      </p>

      <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.03] p-5 shadow-2xl backdrop-blur-sm sm:p-8">
        <div role="group" aria-label="How TokenCompass works steps" className="flex flex-wrap gap-2">
          {STEPS.map((s, index) => {
            const isActive = index === active;
            return (
              <button
                key={s.tab}
                type="button"
                aria-current={isActive ? "step" : undefined}
                aria-label={`Step ${index + 1}: ${s.tab}`}
                onClick={() => goTo(index)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  isActive
                    ? "bg-accent text-accent-ink shadow-[0_0_20px_rgb(184_243_107/0.35)]"
                    : "border border-white/15 bg-white/5 text-zinc-300 hover:border-emerald-400/40 hover:text-white"
                }`}
              >
                {index + 1}. {s.tab}
              </button>
            );
          })}
        </div>

        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300 transition-[width] duration-500 ease-out"
            style={{ width: `${((active + 1) / STEPS.length) * 100}%` }}
          />
        </div>

        <div aria-live="polite" className="mt-7 grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="font-mono text-sm text-emerald-400">
              Step {active + 1} of {STEPS.length}
            </p>
            <h3 className="mt-2 text-2xl font-semibold tracking-tight">{step.title}</h3>
            <p className="mt-3 leading-7 text-zinc-400">{step.body}</p>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => goTo(active - 1)}
                disabled={active === 0}
                className="rounded-lg border border-white/15 px-4 py-2 text-sm font-medium transition hover:border-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => goTo(active + 1)}
                className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-black transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
              >
                {active === STEPS.length - 1 ? "Start again ⟳" : "Next step →"}
              </button>
              {paused ? (
                <span className="text-xs text-zinc-400">Auto-play paused — click around freely</span>
              ) : null}
            </div>
          </div>
          <div key={active} className="animate-panel-in rounded-2xl border border-white/10 bg-black/40 p-5">
            {step.panel()}
          </div>
        </div>

        <div className="mt-7 flex justify-center gap-2" aria-hidden="true">
          {STEPS.map((s, index) => (
            <span
              key={s.tab}
              className={`h-2 rounded-full transition-all duration-300 ${
                index === active ? "w-8 bg-emerald-400" : "w-2 bg-white/20"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
