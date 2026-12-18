import { HowItWorks } from "@/components/how/HowItWorks";
import { WorkloadBuilder } from "@/components/intake/WorkloadBuilder";
import { Reveal } from "@/components/ui/Reveal";
import { CATALOG_MODELS, CATALOG_LAST_VERIFIED_AT } from "@/lib/catalog/models";
import { PROVIDERS } from "@/lib/domain/constants";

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
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-3.5">
          <span className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
            <CompassMark />
            TokenCompass
          </span>
          <nav aria-label="Primary" className="hidden items-center gap-6 text-sm text-zinc-400 sm:flex">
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

          <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-6 pt-16 pb-14 sm:pt-24 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <Reveal>
              <p className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-emerald-300 uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                Free · No login · Results first
              </p>
              <h1
                id="hero-heading"
                className="mt-6 text-5xl leading-[1.05] font-semibold tracking-tight sm:text-6xl"
              >
                Cut your LLM bill{" "}
                <span className="text-gradient">without cutting quality.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-zinc-400">
                Describe your workload, compare defensible cheaper models, and see
                exactly where your savings come from.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#describe"
                  className="rounded-lg bg-emerald-500 px-6 py-3 text-sm font-semibold text-black shadow-[0_0_32px_rgb(16_185_129/0.35)] transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                >
                  Describe my workload
                </a>
                <a
                  href="#manual"
                  className="rounded-lg border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:border-white/30 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  Enter workloads manually
                </a>
              </div>
              <dl className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm">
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
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl backdrop-blur-md">
                <h2 className="text-sm font-semibold tracking-wide text-zinc-300 uppercase">
                  Live catalog snapshot
                </h2>
                <p className="mt-1 text-xs text-zinc-400">
                  Cheapest input price per provider · checked {CATALOG_LAST_VERIFIED_AT}
                </p>
                <ul className="mt-5 space-y-3.5">
                  {cheapest.map(({ provider, cheapest: model }) => (
                    <li key={provider.id} className="flex items-baseline justify-between gap-3 border-b border-white/5 pb-3 last:border-0 last:pb-0">
                      <span>
                        <span className="block text-sm font-medium text-white">{provider.label}</span>
                        <span className="block text-xs text-zinc-400">{model?.displayName}</span>
                      </span>
                      <span className="font-mono text-sm text-emerald-300">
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
            </Reveal>
          </div>

          {/* Marquee strip */}
          <div className="relative border-y border-white/10 bg-white/[0.02] py-4" aria-hidden="true">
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
      </main>

      <footer className="border-t border-white/10 py-8">
        <p className="mx-auto w-full max-w-6xl px-6 text-sm text-zinc-400">
          TokenCompass estimates costs from your inputs and published provider
          pricing. Verify quality and usage with your own evaluations before switching.
        </p>
      </footer>
    </div>
  );
}
