import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { LeadCaptureForm } from "./LeadCaptureForm";
import { ShareReport } from "./ShareReport";
import { getCatalogModelById } from "@/lib/catalog/models";
import { PROVIDERS } from "@/lib/domain/constants";
import type { CostEngineResult } from "@/lib/engine/costEngine";

function usd(value: number, digits = 0): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

function providerLabel(providerId: string): string {
  return PROVIDERS.find((p) => p.id === providerId)?.label ?? providerId;
}

function modelName(catalogModelId: string): string {
  return getCatalogModelById(catalogModelId)?.displayName ?? catalogModelId;
}

const LEVER_LABELS = [
  ["modelDowngradeUsd", "Model downgrade"],
  ["routingUsd", "Routing"],
  ["cachingUsd", "Prompt caching"],
  ["batchUsd", "Batch pricing"],
] as const;

const LEVER_COLORS = [
  "bg-emerald-600 dark:bg-emerald-500",
  "bg-teal-600 dark:bg-teal-500",
  "bg-sky-600 dark:bg-sky-500",
  "bg-violet-600 dark:bg-violet-500",
] as const;

/**
 * Results view (Prompt 7). Renders engine output verbatim — this component
 * performs no pricing or recommendation math of its own.
 */
export function ResultsDashboard({
  result,
  savedSlug = null,
}: {
  result: CostEngineResult;
  savedSlug?: string | null;
}) {
  const savings = result.monthlySavingsUsd;
  const leverEntries = LEVER_LABELS.map(([key, label], index) => ({
    key,
    label,
    value: result.contributionsUsd[key],
    color: LEVER_COLORS[index],
  }));
  const maxLever = Math.max(...leverEntries.map((e) => e.value), 0);
  const savingsPct =
    result.totals.baselineMonthlyUsd > 0
      ? (savings / result.totals.baselineMonthlyUsd) * 100
      : 0;
  const optimizedPct =
    result.totals.baselineMonthlyUsd > 0
      ? (result.totals.optimizedMonthlyUsd / result.totals.baselineMonthlyUsd) * 100
      : 100;

  return (
    <section id="results" aria-labelledby="results-heading" className="scroll-mt-24">
      <h2 id="results-heading" className="text-2xl font-semibold tracking-tight">
        Your estimated savings
      </h2>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Estimates from your inputs and catalog {result.catalogVersion}. Actual
        bills vary with your real token mix — validate before switching.
      </p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-300 p-5 dark:border-zinc-700">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Current monthly spend</p>
          <p className="mt-1 text-3xl font-semibold"><AnimatedNumber value={result.totals.baselineMonthlyUsd} /></p>
        </div>
        <div className="rounded-xl border border-emerald-700/40 bg-emerald-50 p-5 dark:border-emerald-500/40 dark:bg-emerald-950">
          <p className="text-sm text-emerald-900 dark:text-emerald-200">Optimised monthly spend</p>
          <p className="mt-1 text-3xl font-semibold text-emerald-900 dark:text-emerald-100">
            <AnimatedNumber value={result.totals.optimizedMonthlyUsd} />
          </p>
        </div>
        <div className="rounded-xl border border-zinc-300 p-5 dark:border-zinc-700">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">Annual savings</p>
          <p className="mt-1 text-3xl font-semibold"><AnimatedNumber value={result.annualSavingsUsd} /></p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {usd(savings)}/month self-serve · {savingsPct.toFixed(1)}% potential saving · {usd(result.totals.meterlineMonthlyUsd)}/month with the hypothetical Meterline scenario
          </p>
        </div>
      </div>

      {savedSlug ? (
        <>
          <ShareReport path={`/report/${savedSlug}`} />
          <LeadCaptureForm slug={savedSlug} />
        </>
      ) : null}

      <div
        className="mt-6 rounded-xl border border-zinc-300 p-5 dark:border-zinc-700"
        role="img"
        aria-label={`Current monthly spend ${usd(result.totals.baselineMonthlyUsd, 2)} versus optimised ${usd(result.totals.optimizedMonthlyUsd, 2)}`}
      >
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">Current</span>
          <span className="font-medium tabular-nums">{usd(result.totals.baselineMonthlyUsd, 2)}/mo</span>
        </div>
        <div className="mt-1.5 h-3 overflow-hidden rounded bg-zinc-200 dark:bg-zinc-800" aria-hidden="true">
          <div className="h-full w-full bg-zinc-500" />
        </div>
        <div className="mt-4 flex items-baseline justify-between text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">Optimised</span>
          <span className="font-medium text-emerald-700 tabular-nums dark:text-emerald-300">
            {usd(result.totals.optimizedMonthlyUsd, 2)}/mo ({savingsPct.toFixed(1)}% less)
          </span>
        </div>
        <div className="mt-1.5 h-3 overflow-hidden rounded bg-zinc-200 dark:bg-zinc-800" aria-hidden="true">
          <div
            className="lever-bar h-full bg-accent"
            style={{ width: `${Math.max(1.5, optimizedPct)}%` }}
          />
        </div>
      </div>

      {savings > 1_000 ? (
        <div className="mt-5 rounded-xl border border-emerald-700 bg-emerald-700 p-5 text-white dark:border-emerald-500 dark:bg-emerald-800">
          <h3 className="text-lg font-semibold">This is worth a conversation with Meterline</h3>
          <p className="mt-1 max-w-3xl text-sm text-emerald-50">
            Your workload shows over $1,000/month in potential savings. Meterline
            committed capacity could capture more of it with one predictable rate.
            This is an estimate based on the 20% scenario assumption, not a quote.
          </p>
        </div>
      ) : savings < 50 ? (
        <div className="mt-5 rounded-xl border border-zinc-300 p-5 dark:border-zinc-700">
          <h3 className="text-lg font-semibold">Little or no saving identified</h3>
          <p className="mt-1 max-w-3xl text-sm text-zinc-600 dark:text-zinc-400">
            Honestly: on these inputs there is little to save — your setup already
            looks efficient, or no cheaper model meets your quality bar. Price-drop
            alerts for your stack will be available with email capture; nothing is
            being sold to you on manufactured savings.
          </p>
        </div>
      ) : null}

      <h3 className="mt-10 text-xl font-semibold">Where the savings come from</h3>
      <div className="mt-4 space-y-3" role="img" aria-label={`Savings by lever: ${leverEntries.map((e) => `${e.label} ${usd(e.value)}/month`).join(", ")}`}>
        {leverEntries.map((entry) => (
          <div key={entry.key} className="flex items-center gap-3">
            <span className="w-24 shrink-0 text-sm text-zinc-700 sm:w-36 dark:text-zinc-300">{entry.label}</span>
            <span className="h-5 flex-1 overflow-hidden rounded bg-zinc-200 dark:bg-zinc-800" aria-hidden="true">
              <span
                className={`lever-bar block h-full ${entry.color}`}
                style={{
                  width: `${maxLever > 0 ? Math.max(0, (entry.value / maxLever) * 100) : 0}%`,
                }}
              />
            </span>
            <span className="w-16 shrink-0 text-right text-xs font-medium tabular-nums sm:w-24 sm:text-sm">{usd(entry.value)}/mo</span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
        Meterline committed-capacity scenario (separate, hypothetical 20%):
        {" "}<strong>{usd(result.contributionsUsd.meterlineUsd)}/month</strong> additional.
      </p>

      <div className="mt-10 space-y-6">
        {result.lines.map((line, index) => (
          <article
            key={line.lineId}
            className="rounded-xl border border-zinc-300 p-5 dark:border-zinc-700"
            aria-labelledby={`line-result-${index}`}
          >
            <h3 id={`line-result-${index}`} className="text-lg font-semibold">
              Line {index + 1}: {modelName(line.currentCatalogModelId)}{" "}
              <span className="font-normal text-zinc-500 dark:text-zinc-400">
                ({providerLabel(line.providerId)})
              </span>
            </h3>
            <p className="mt-2 text-sm text-zinc-700 tabular-nums dark:text-zinc-300">
              {usd(line.baselineMonthlyUsd, 2)}/month today →{" "}
              <strong>{usd(line.optimizedMonthlyUsd, 2)}/month</strong> optimised
              (saves {usd(line.baselineMonthlyUsd - line.optimizedMonthlyUsd, 2)}/month).
              {" "}Recommendation: <strong>{modelName(line.selectedCatalogModelId)}</strong>
              {line.routedCatalogModelId
                ? `, with easy requests routed to ${modelName(line.routedCatalogModelId)}`
                : ""}
              .
            </p>

            {line.alternatives.length > 0 ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-160 text-left text-sm">
                  <caption className="pb-2 text-left font-medium">
                    Top eligible model options for this line
                  </caption>
                  <thead>
                    <tr className="border-b border-zinc-200 text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
                      <th scope="col" className="py-2 pr-3 font-medium">Model</th>
                      <th scope="col" className="py-2 pr-3 font-medium">Provider</th>
                      <th scope="col" className="py-2 pr-3 font-medium">Input / 1M</th>
                      <th scope="col" className="py-2 pr-3 font-medium">Output / 1M</th>
                      <th scope="col" className="py-2 pr-3 font-medium">Quality tier</th>
                      <th scope="col" className="py-2 font-medium">Est. monthly</th>
                    </tr>
                  </thead>
                  <tbody>
                    {line.alternatives.map((alt) => (
                      <tr key={alt.catalogModelId} className="border-b border-zinc-100 dark:border-zinc-800">
                        <td className="py-2 pr-3">{alt.displayName}</td>
                        <td className="py-2 pr-3">{providerLabel(alt.providerId)}</td>
                        <td className="py-2 pr-3">{usd(alt.inputPer1MUsd, 2)}</td>
                        <td className="py-2 pr-3">{usd(alt.outputPer1MUsd, 2)}</td>
                        <td className="py-2 pr-3 capitalize">{alt.tier}</td>
                        <td className="py-2">{usd(alt.estimatedMonthlyUsd, 2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            {line.notes.length > 0 ? (
              <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
                {line.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            ) : null}
          </article>
        ))}
      </div>

      <details className="mt-8 rounded-xl bg-zinc-100 p-5 dark:bg-zinc-900">
        <summary className="cursor-pointer rounded font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">
          Assumptions &amp; method
        </summary>
        <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-zinc-700 dark:text-zinc-300">
          {result.assumptions.map((assumption) => (
            <li key={assumption}>{assumption}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
          Levers are applied in order — downgrade, routing, prompt caching, batch —
          and each contribution is measured against the previous stage, so nothing
          is double-counted. Every price traces to an official source in
          PRICING_SOURCES.md; quality tiers and their evidence are in MODEL_TIERS.md.
        </p>
      </details>
    </section>
  );
}
