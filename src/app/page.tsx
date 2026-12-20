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
    a: "Your draft stays only in this browser (localStorage). A description you send for AI extraction is processed over HTTPS and is not stored in your report. Saved reports contain models, volumes and savings only — never your email or company. If you submit the optional email form, that email is stored privately to send your report link and is never shown publicly.",
  },
  {
    q: "How accurate are the savings estimates?",
    a: "They are estimates from your inputs and published list prices, each traced to an official pricing page with a checked date. Your token averages are usually the biggest source of error, and quality tiers are judgments from public evidence (MODEL_TIERS.md), not guarantees — validate with your own evaluations before switching.",
  },
  {
    q: "Which LLM providers and models are supported?",
    a: "18 models across OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq-hosted open-weight models — flagship, mid-tier and economy options per provider. Where a price or feature could not be verified on an official page, that saving is disabled and labelled, not estimated.",
  },
  {
    q: "Do I need an API key or an account?",
    a: "No. There is no login and you never need your own API key. The optional plain-English extractor runs server-side within a hard daily spend cap; if it is off or fails, manual entry works exactly the same. Email is optional and only asked after you have seen results.",
  },
  {
    q: "Does TokenCompass change my production AI infrastructure?",
    a: "No. TokenCompass only analyses and reports — it never routes your traffic, touches your API keys, or changes your production setup. The Meterline 20% figure is a clearly-labelled hypothetical scenario, not a quote, and any model change is yours to evaluate and make.",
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
        <section className="relative flex flex-col overflow-hidden lg:min-h-[calc(100svh-3.65rem)]" aria-labelledby="hero-heading">
          <div className="bg-blueprint absolute inset-0 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_35%,black,transparent)]" aria-hidden="true" />
          <div className="animate-glow absolute -top-32 left-1/2 h-96 w-96 -translate-x-[70%] rounded-full bg-emerald-500/20 blur-3xl" aria-hidden="true" />
          <div className="animate-glow absolute top-24 left-1/2 h-80 w-80 -translate-x-[10%] rounded-full bg-teal-500/15 blur-3xl [animation-delay:-4s]" aria-hidden="true" />

          <div className="relative mx-auto grid w-full max-w-6xl flex-1 gap-10 px-6 py-10 sm:py-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:py-8">
            <Reveal>
              <p className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-emerald-300 uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                Free · No login · Results first
              </p>
              <h1
                id="hero-heading"
                className="mt-5 max-w-[16ch] text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl lg:text-[3.4rem]"
              >
                <span className="block">Cut your LLM bill</span>
                <span className="text-gradient block">without cutting quality.</span>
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
                  <p className="mt-3 text-sm font-semibold text-accent tabular-nums">
                    Saves $
                    {Math.round(
                      WORKED_EXAMPLE.baselineMonthlyUsd -
                        WORKED_EXAMPLE.optimizedMonthlyUsd,
                    ).toLocaleString()}
                    /mo · $
                    {Math.round(
                      (WORKED_EXAMPLE.baselineMonthlyUsd -
                        WORKED_EXAMPLE.optimizedMonthlyUsd) *
                        12,
                    ).toLocaleString()}
                    /yr
                  </p>
                  <a href="#manual" className="mt-3 inline-block text-sm font-medium text-accent underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                    Try your own workload ↓
                  </a>

                  <div className="mt-5 border-t border-white/10 pt-4">
                    <h3 className="text-[11px] font-semibold tracking-wide text-zinc-300 uppercase">
                      Cheapest today · checked {CATALOG_LAST_VERIFIED_AT}
                    </h3>
                    <ul className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2">
                      {cheapest.map(({ provider, cheapest: model }) => (
                        <li key={provider.id} className="flex min-w-0 items-baseline justify-between gap-2">
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-medium text-white">
                              {provider.label}
                            </span>
                            <span className="block truncate text-[11px] text-fog">
                              {model?.displayName}
                            </span>
                          </span>
                          <span className="shrink-0 font-mono text-xs whitespace-nowrap text-accent tabular-nums">
                            {formatUsd(model?.inputPer1MUsd ?? 0)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

              </div>
            </Reveal>
          </div>

          {/* Marquee strip — two identical halves for a seamless loop,
              edge-faded so nothing clips mid-word. */}
          <div
            className="relative shrink-0 overflow-hidden border-y border-line bg-pine-900/60 py-3 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]"
            aria-hidden="true"
          >
            <div className="animate-marquee flex w-max items-center whitespace-nowrap">
              {[0, 1].map((copy) => (
                <div key={copy} className="flex items-center">
                  {PROVIDER_MARQUEE.map((item) => (
                    <span
                      key={`${copy}-${item}`}
                      className="flex items-center text-[13px] font-semibold tracking-[0.18em] text-zinc-400 uppercase"
                    >
                      <span className="px-6">{item}</span>
                      <span className="text-accent">✦</span>
                    </span>
                  ))}
                </div>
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

        <section aria-labelledby="faq-heading" className="mx-auto w-full max-w-6xl scroll-mt-24 px-6 pb-24">
          <Reveal>
            <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
              <div className="lg:sticky lg:top-24 lg:self-start">
                <p className="font-mono text-xs font-semibold tracking-[0.22em] text-accent uppercase">
                  FAQ · Common questions
                </p>
                <h2 id="faq-heading" className="mt-4 text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
                  Everything you need to know before optimizing.
                </h2>
                <p className="mt-4 max-w-md leading-7 text-fog">
                  Straight answers on privacy, accuracy, and what TokenCompass
                  does — and does not — touch in your stack.
                </p>
                <ul className="mt-8 space-y-2.5 border-t border-line pt-5 font-mono text-xs text-fog">
                  <li className="flex items-baseline justify-between gap-4">
                    <span>Catalog</span>
                    <span className="text-zinc-200">18 models · checked {CATALOG_LAST_VERIFIED_AT}</span>
                  </li>
                  <li className="flex items-baseline justify-between gap-4">
                    <span>Engine</span>
                    <span className="text-zinc-200">Deterministic · no LLM math</span>
                  </li>
                  <li className="flex items-baseline justify-between gap-4">
                    <span>Reports</span>
                    <span className="text-zinc-200">Public snapshots · PII-free</span>
                  </li>
                </ul>
              </div>

              <div className="divide-y divide-line border-y border-line">
              {FAQS.map((faq) => (
                <details key={faq.q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded py-5 pr-1 text-base leading-snug font-medium transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent [&::-webkit-details-marker]:hidden">
                    <span>{faq.q}</span>
                    <span aria-hidden="true" className="relative h-4 w-4 shrink-0 text-accent">
                      <span className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 bg-current" />
                      <span className="absolute top-0 left-1/2 h-full w-px -translate-x-1/2 bg-current group-open:hidden" />
                    </span>
                  </summary>
                  <p className="max-w-prose pb-6 text-sm leading-6 text-fog">{faq.a}</p>
                </details>
              ))}
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-line bg-pine-900/40">
        <div className="mx-auto w-full max-w-6xl px-6 pt-12 pb-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.7fr_0.8fr_0.9fr]">
            <div className="max-w-sm sm:col-span-2 lg:col-span-1">
              <p className="flex items-center gap-2.5 font-semibold tracking-tight">
                <CompassMark />
                TokenCompass
              </p>
              <p className="mt-4 text-sm leading-6 text-fog">
                Deterministic LLM cost analysis from your inputs and published
                provider pricing. Verify quality and usage with your own
                evaluations before switching.
              </p>
              <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-line bg-pine-800/70 px-3 py-1.5 font-mono text-[11px] text-fog">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                Catalog checked {CATALOG_LAST_VERIFIED_AT} · 18 models
              </p>
            </div>

            <nav aria-label="Calculator">
              <h3 className="text-xs font-semibold tracking-[0.18em] text-zinc-400 uppercase">
                Calculator
              </h3>
              <ul className="mt-4 space-y-1 text-sm text-fog">
                <li><a href="#describe" className="-mx-2 block rounded px-2 py-2 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">Describe my workload</a></li>
                <li><a href="#manual" className="-mx-2 block rounded px-2 py-2 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">Enter workloads manually</a></li>
                <li><a href="#how-it-works" className="-mx-2 block rounded px-2 py-2 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">How it works</a></li>
              </ul>
            </nav>

            <nav aria-label="Methodology">
              <h3 className="text-xs font-semibold tracking-[0.18em] text-zinc-400 uppercase">
                Methodology
              </h3>
              <ul className="mt-4 space-y-1 text-sm text-fog">
                <li><a href="#faq-heading" className="-mx-2 block rounded px-2 py-2 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">How accurate are estimates?</a></li>
                <li><a href="#faq-heading" className="-mx-2 block rounded px-2 py-2 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">Is my data stored?</a></li>
                <li><a href="#how-it-works" className="-mx-2 block rounded px-2 py-2 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">No double-counting</a></li>
              </ul>
            </nav>

            <div>
              <h3 className="text-xs font-semibold tracking-[0.18em] text-zinc-400 uppercase">
                Open source
              </h3>
              <ul className="mt-4 space-y-1 text-sm text-fog">
                <li>
                  <a
                    href="https://github.com/viggu777/TokenCompass"
                    target="_blank"
                    rel="noreferrer"
                    className="-mx-2 block rounded px-2 py-2 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    GitHub repository ↗
                  </a>
                </li>
                <li className="px-2 py-2">Pricing sources &amp; model tiers live in the repo root.</li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line pt-6 text-xs text-fog">
            <p>© 2026 TokenCompass. Estimates only — actual bills vary with real token mixes.</p>
            <p className="font-mono">Deterministic engine · Sourced pricing · PII-free reports</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
