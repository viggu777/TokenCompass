import { HowItWorks } from "@/components/how/HowItWorks";
import { WorkloadBuilder } from "@/components/intake/WorkloadBuilder";
import { Reveal } from "@/components/ui/Reveal";
import {
  CATALOG_MODELS,
  CATALOG_LAST_VERIFIED_AT,
  getCatalogModelById,
} from "@/lib/catalog/models";
import { PROVIDERS } from "@/lib/domain/constants";
import { runCostEngine } from "@/lib/engine/costEngine";

/** Worked example rendered in the hero — computed by the real engine. */
const WORKED_EXAMPLE = runCostEngine([
  {
    id: "hero-example",
    providerId: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 40_000,
    averageInputTokens: 1_200,
    averageOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 0.6,
    batchEligibleShare: 0.2,
  },
]).lines[0];

const FAQS = [
  {
    q: "Is my data stored?",
    a: "Your draft stays in your own browser (localStorage) so a refresh does not lose it. Saved reports store only models, volumes and savings — never your email or company details.",
  },
  {
    q: "How accurate is this?",
    a: "As accurate as your inputs and published list prices. Every price traces to an official provider page with a checked date; validate quality with your own evals before switching.",
  },
  {
    q: "Which providers and models are covered?",
    a: "18 models across 6 providers — OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq-hosted open-weight models — flagship, mid-tier and economy per provider.",
  },
  {
    q: "Does cheaper mean worse quality?",
    a: "Not automatically. Recommendations only use models whose task-specific quality tier meets your requirement; “must stay frontier” never downgrades. The top-3 table shows tier and price side by side.",
  },
  {
    q: "What is the Meterline 20%?",
    a: "A clearly-labelled hypothetical committed-capacity scenario from the brief, shown separately from provider savings. It is an assumption for planning, not a quote or a real price.",
  },
] as const;

function CompassMark() {
  return (
    <svg
      viewBox="0 0 32 32"
      className="h-8 w-8 text-emerald-400"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="13" />
      <path d="M21 11l-2.2 5.8L13 19l2.2-5.8L21 11z" fill="currentColor" stroke="none" />
      <circle cx="16" cy="16" r="1.6" fill="#050807" stroke="none" />
    </svg>
  );
}

function cheapestPerProvider() {
  return PROVIDERS.map((provider) => {
    const models = CATALOG_MODELS.filter((m) => m.providerId === provider.id);
    const cheapest = [...models].sort(
      (a, b) => a.inputPer1MUsd - b.inputPer1MUsd,
    )[0];
    return { provider, cheapest };
  });
}

function formatUsd(value: number): string {
  return `$${value.toFixed(2)}`;
}

const PROVIDER_MARQUEE = [
  "OpenAI", "Anthropic", "Google Gemini", "Mistral", "DeepSeek", "Groq",
  "Prompt caching", "Batch pricing", "Model routing", "Quality tiers",
];

export default function Home() {
  const cheapest = cheapestPerProvider();

  return (
    <div className="flex flex-1 flex-col bg-[#050807] text-zinc-50">
      <a
        href="#manual"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-emerald-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-black"
      >
        Skip to calculator
      </a>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/60 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-6 py-3.5">
          <span className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
            <CompassMark />
            TokenCompass
          </span>
          <nav aria-label="Primary" className="flex items-center gap-1 text-[13px] text-zinc-400 sm:gap-6 sm:text-sm">
            <a href="#describe" className="rounded px-2 py-2 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
              Describe
            </a>
            <a href="#manual" className="rounded px-2 py-2 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
              Manual entry
            </a>
            <a href="#how-it-works" className="rounded px-2 py-2 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
              How it works
            </a>
          </nav>
        </div>
      </header>

      <main className="w-full flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden" aria-labelledby="hero-heading">
          <div className="bg-blueprint absolute inset-0 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_35%,black,transparent)]" aria-hidden="true" />
          <div className="animate-glow absolute -top-32 left-1/2 h-96 w-96 -translate-x-[70%] rounded-full bg-emerald-500/20 blur-3xl" aria-hidden="true" />
          <div className="animate-glow absolute top-24 left-1/2 h-80 w-80 -translate-x-[10%] rounded-full bg-teal-500/15 blur-3xl [animation-delay:-4s]" aria-hidden="true" />

          <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-6 pt-10 pb-10 sm:pt-14 lg:min-h-[calc(100svh-6.75rem)] lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <Reveal>
              <p className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-emerald-300 uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                Free · No login · Results first
              </p>
              <h1
                id="hero-heading"
                className="mt-5 text-4xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl"
              >
                Cut your LLM bill{" "}
                <span className="text-gradient">without cutting quality.</span>
              </h1>
              <p className="mt-4 max-w-xl text-base leading-7 text-zinc-400 sm:text-lg sm:leading-8">
                Describe your workload, compare defensible cheaper models, and see
                exactly where your savings come from.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href="#describe"
                  className="rounded-lg bg-accent px-6 py-2.5 text-sm font-semibold text-accent-ink shadow-[0_0_36px_rgb(184_243_107/0.35)] transition hover:bg-accent/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                >
                  Describe my workload
                </a>
                <a
                  href="#manual"
                  className="rounded-lg border border-white/15 bg-white/5 px-6 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:border-white/30 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  Enter workloads manually
                </a>
              </div>
              <dl className="mt-7 flex flex-wrap gap-x-8 gap-y-3 text-sm">
                <div>
                  <dt className="sr-only">Models priced</dt>
                  <dd><strong className="text-white">18</strong> <span className="text-zinc-400">models priced</span></dd>
                </div>
                <div>
                  <dt className="sr-only">Providers</dt>
                  <dd><strong className="text-white">6</strong> <span className="text-zinc-400">providers</span></dd>
                </div>
                <div>
                  <dt className="sr-only">Pricing sources</dt>
                  <dd><strong className="text-white">Every price</strong> <span className="text-zinc-400">sourced &amp; dated</span></dd>
                </div>
                <div>
                  <dt className="sr-only">Cost to start</dt>
                  <dd><strong className="text-white">$0</strong> <span className="text-zinc-400">to start</span></dd>
                </div>
              </dl>
            </Reveal>

            <Reveal delayMs={150}>
              <div className="space-y-4">
                <div className="rounded-2xl border border-line bg-pine-800/80 p-5 shadow-2xl">
                  <h2 className="text-sm font-semibold tracking-wide text-zinc-300 uppercase">
                    Worked example
                  </h2>
                  <p className="mt-1 text-xs text-fog">
                    Sample inputs: 40,000 chats/mo · 1,200 in / 300 out tokens ·
                    computed live by the engine
                  </p>
                  <div className="mt-4 space-y-3">
                    <div>
                      <div className="flex items-baseline justify-between text-sm">
                        <span className="text-zinc-300">
                          {getCatalogModelById(WORKED_EXAMPLE.currentCatalogModelId)?.displayName}
                        </span>
                        <span className="font-mono text-zinc-300 tabular-nums">
                          {formatUsd(WORKED_EXAMPLE.baselineMonthlyUsd)}/mo
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 overflow-hidden rounded bg-white/10" aria-hidden="true">
                        <div className="h-full w-full rounded bg-zinc-500" />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-baseline justify-between text-sm">
                        <span className="text-zinc-300">Optimised</span>
                        <span className="font-mono text-accent tabular-nums">
                          {formatUsd(WORKED_EXAMPLE.optimizedMonthlyUsd)}/mo
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 overflow-hidden rounded bg-white/10" aria-hidden="true">
                        <div
                          className="lever-bar h-full rounded bg-accent"
                          style={{
                            width: `${Math.max(2, (WORKED_EXAMPLE.optimizedMonthlyUsd / WORKED_EXAMPLE.baselineMonthlyUsd) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                  <p className="mt-4 text-sm leading-6 text-zinc-400">
                    Engine picks{" "}
                    <strong className="text-zinc-100">
                      {getCatalogModelById(WORKED_EXAMPLE.selectedCatalogModelId)?.displayName}
                    </strong>
                    {WORKED_EXAMPLE.routedCatalogModelId ? (
                      <>
                        , routing easy requests to{" "}
                        <strong className="text-zinc-100">
                          {getCatalogModelById(WORKED_EXAMPLE.routedCatalogModelId)?.displayName}
                        </strong>
                      </>
                    ) : null}
                    .
                  </p>
                  <a href="#manual" className="mt-4 inline-block text-sm font-medium text-accent underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                    Try your own workload ↓
                  </a>
                </div>

              <div className="rounded-2xl border border-line bg-pine-800/70 p-5 shadow-2xl">
                <h2 className="text-sm font-semibold tracking-wide text-zinc-300 uppercase">
                  Live catalog snapshot
                </h2>
                <p className="mt-1 text-xs text-zinc-400">
                  Cheapest input price per provider · checked {CATALOG_LAST_VERIFIED_AT}
                </p>
                <ul className="mt-4 space-y-2.5">
                  {cheapest.map(({ provider, cheapest: model }) => (
                    <li key={provider.id} className="flex items-baseline justify-between gap-3 border-b border-white/5 pb-2 last:border-0 last:pb-0">
                      <span className="min-w-0">
                        <span className="block text-sm font-medium text-white">{provider.label}</span>
                        <span className="block truncate text-xs text-zinc-400">{model?.displayName}</span>
                      </span>
                      <span className="shrink-0 font-mono text-sm whitespace-nowrap text-emerald-300 tabular-nums">
                        from {formatUsd(model?.inputPer1MUsd ?? 0)}
                        <span className="text-zinc-400"> /1M in</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <a href="#manual" className="mt-5 inline-block text-sm font-medium text-emerald-300 underline-offset-4 transition hover:text-emerald-200 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
                  See all 18 models in the calculator ↓
                </a>
              </div>
              </div>
            </Reveal>
          </div>

          {/* Marquee strip */}
          <div className="relative border-y border-white/10 bg-white/[0.02] py-3" aria-hidden="true">
            <div className="animate-marquee flex w-max items-center gap-10 pr-10 whitespace-nowrap">
              {[...PROVIDER_MARQUEE, ...PROVIDER_MARQUEE].map((item, i) => (
                <span key={i} className="flex items-center gap-10 text-sm font-semibold tracking-[0.2em] text-zinc-500 uppercase">
                  {item}
                  <span className="text-emerald-500">✦</span>
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <div className="mx-auto w-full max-w-6xl px-6 py-16">
          <Reveal>
            <HowItWorks />
          </Reveal>
        </div>

        <div className="mx-auto w-full max-w-6xl px-6 pb-20">
          <Reveal>
            <WorkloadBuilder />
          </Reveal>
        </div>

        <section aria-labelledby="faq-heading" className="mx-auto w-full max-w-4xl scroll-mt-24 px-6 pb-20">
          <Reveal>
            <h2 id="faq-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Frequently asked questions
            </h2>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {FAQS.map((faq, index) => (
                <details
                  key={faq.q}
                  className={`group rounded-2xl border border-line bg-pine-800/60 px-4 py-4 open:border-accent/40 sm:px-5 ${
                    index === FAQS.length - 1 ? "sm:col-span-2" : ""
                  }`}
                >
                  <summary className="cursor-pointer list-none text-[15px] leading-snug font-medium marker:text-accent focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-base [&::-webkit-details-marker]:hidden">
                    {faq.q}
                  </summary>
                  <p className="mt-2.5 text-sm leading-6 text-fog">{faq.a}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-line py-10">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-start justify-between gap-6 px-6">
          <div className="max-w-md">
            <p className="flex items-center gap-2.5 font-semibold tracking-tight">
              <CompassMark />
              TokenCompass
            </p>
            <p className="mt-3 text-sm leading-6 text-fog">
              TokenCompass estimates costs from your inputs and published provider
              pricing. Verify quality and usage with your own evaluations before switching.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-fog">
            <a href="#describe" className="rounded px-1 py-1 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">Describe</a>
            <a href="#manual" className="rounded px-1 py-1 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">Calculator</a>
            <a href="#how-it-works" className="rounded px-1 py-1 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">How it works</a>
            <a href="#faq-heading" className="rounded px-1 py-1 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">FAQ</a>
          </nav>
        </div>
        <p className="mx-auto mt-6 w-full max-w-6xl px-6 text-xs text-fog">
          Pricing catalog checked {CATALOG_LAST_VERIFIED_AT}. Estimates only — actual bills vary with real token mixes.
        </p>
      </footer>
    </div>
  );
}
