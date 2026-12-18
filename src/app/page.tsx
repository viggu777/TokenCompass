import { WorkloadBuilder } from "@/components/intake/WorkloadBuilder";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-white text-zinc-950 dark:bg-black dark:text-zinc-50">
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-4">
          <span className="text-lg font-semibold tracking-tight">TokenCompass</span>
          <span className="text-sm text-zinc-600 dark:text-zinc-400">
            Free LLM cost optimiser
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-12 sm:py-16">
        <section aria-labelledby="hero-heading">
          <h1
            id="hero-heading"
            className="max-w-3xl text-4xl leading-tight font-semibold tracking-tight sm:text-5xl"
          >
            Cut your LLM bill without cutting quality.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-zinc-600 dark:text-zinc-400">
            Describe your workload, compare defensible cheaper models, and see
            exactly where your savings come from.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="#describe"
              className="rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 dark:bg-emerald-600 dark:hover:bg-emerald-500"
            >
              Describe my workload
            </a>
            <a
              href="#manual"
              className="rounded-md border border-zinc-300 px-5 py-2.5 text-sm font-semibold hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:border-zinc-600 dark:hover:bg-zinc-800"
            >
              Enter workloads manually
            </a>
          </div>
          <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
            No login. Results first — email is only asked after you have seen
            them, and never shown on public reports.
          </p>
        </section>

        <section aria-labelledby="how-heading" className="mt-14">
          <h2 id="how-heading" className="text-xl font-semibold">
            How it works
          </h2>
          <ol className="mt-4 grid gap-4 sm:grid-cols-3">
            <li className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
              <p className="font-semibold">1. Describe or enter</p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                AI extraction is optional and always reviewed by you first.
                Unknown values stay missing — never invented.
              </p>
            </li>
            <li className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
              <p className="font-semibold">2. Deterministic math</p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Pricing, tiers and savings are plain tested code over a dated,
                sourced catalog — the LLM never touches the numbers.
              </p>
            </li>
            <li className="rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
              <p className="font-semibold">3. Honest savings</p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                Levers are applied in order without double-counting. No saving
                found? We say so instead of inventing one.
              </p>
            </li>
          </ol>
        </section>

        <div className="mt-14">
          <WorkloadBuilder />
        </div>
      </main>

      <footer className="border-t border-zinc-200 py-6 dark:border-zinc-800">
        <p className="mx-auto w-full max-w-5xl px-6 text-sm text-zinc-500 dark:text-zinc-400">
          TokenCompass estimates costs from your inputs and published provider
          pricing. Verify quality and usage with your own evaluations before switching.
        </p>
      </footer>
    </div>
  );
}
