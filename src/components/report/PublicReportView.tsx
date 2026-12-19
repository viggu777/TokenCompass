import Link from "next/link";
import { CATALOG_MODELS } from "@/lib/catalog/models";
import { PROVIDERS } from "@/lib/domain/constants";
import type { PublicReportSummary } from "@/lib/validation/report";
import { LeadCaptureForm } from "./LeadCaptureForm";
import { ShareReport } from "./ShareReport";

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

function displayNameFor(providerId: string, apiModelId: string): string {
  return (
    CATALOG_MODELS.find(
      (m) => m.providerId === providerId && m.apiModelId === apiModelId,
    )?.displayName ?? apiModelId
  );
}

const LEVER_LABELS: Array<
  [keyof PublicReportSummary["lines"][number]["leverContributionsUsd"], string]
> = [
  ["modelDowngradeUsd", "Model downgrade"],
  ["routingUsd", "Routing"],
  ["cachingUsd", "Prompt caching"],
  ["batchUsd", "Batch pricing"],
  ["meterlineUsd", "Meterline scenario"],
];

/**
 * Public, PII-free report document (server-rendered from the stored
 * snapshot only). Safe to share externally — see buildSummary.ts for the
 * privacy invariant enforced when snapshots are created.
 */
export function PublicReportView({ summary }: { summary: PublicReportSummary }) {
  const monthlySavings =
    summary.totals.baselineMonthlyUsd - summary.totals.optimizedMonthlyUsd;
  const annualSavings = monthlySavings * 12;
  const savingsPct =
    summary.totals.baselineMonthlyUsd > 0
      ? (monthlySavings / summary.totals.baselineMonthlyUsd) * 100
      : 0;
  const createdLabel = new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(summary.createdAt));

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-12">
      <p className="text-sm text-fog">
        <Link
          href="/"
          className="rounded text-emerald-300 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          ← TokenCompass
        </Link>
      </p>

      <h1 className="mt-6 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        LLM cost report: save {usd(monthlySavings)}/month
      </h1>
      <p className="mt-2 text-sm text-fog">
        Created {createdLabel} · Catalog {summary.catalogVersion} · Engine{" "}
        {summary.engineVersion}
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-pine-800/70 p-5">
          <p className="text-sm text-fog">Current monthly spend</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">
            {usd(summary.totals.baselineMonthlyUsd)}
          </p>
        </div>
        <div className="rounded-2xl border border-accent/40 bg-pine-800/70 p-5">
          <p className="text-sm text-fog">Optimised monthly spend</p>
          <p className="mt-1 text-3xl font-semibold text-accent tabular-nums">
            {usd(summary.totals.optimizedMonthlyUsd)}
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-pine-800/70 p-5">
          <p className="text-sm text-fog">Annual savings</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">{usd(annualSavings)}</p>
          <p className="mt-1 text-xs text-fog">
            {savingsPct.toFixed(1)}% potential saving ·{" "}
            {usd(summary.totals.meterlineMonthlyUsd)}/mo with Meterline scenario
          </p>
        </div>
      </div>

      <ShareReport path={`/report/${summary.slug}`} />

      <div className="mt-10 space-y-5">
        {summary.lines.map((line, index) => {
          const lineSavings =
            line.baselineMonthlyUsd - line.optimizedMonthlyUsd;
          return (
            <article
              key={`${line.providerId}-${line.modelId}-${index}`}
              className="rounded-2xl border border-line bg-pine-800/60 p-5"
              aria-labelledby={`report-line-${index}`}
            >
              <h2 id={`report-line-${index}`} className="text-lg font-semibold">
                Line {index + 1}: {displayNameFor(line.providerId, line.modelId)}
              </h2>
              <p className="mt-2 text-sm leading-6 text-zinc-300 tabular-nums">
                {usd(line.baselineMonthlyUsd, 2)}/month today →{" "}
                <strong>{usd(line.optimizedMonthlyUsd, 2)}/month</strong> optimised
                (saves {usd(lineSavings, 2)}/month) ·{" "}
                {providerLabel(line.providerId)} ·{" "}
                {line.requestsPerMonth.toLocaleString()} requests/mo ·{" "}
                {line.averageInputTokens.toLocaleString()} in /{" "}
                {line.averageOutputTokens.toLocaleString()} out tokens
              </p>
              <p className="mt-2 text-sm text-zinc-300">
                Recommendation:{" "}
                <strong>
                  {line.recommendedModelId
                    ? `${displayNameFor(line.providerId, line.recommendedModelId)} (${line.recommendedModelId})`
                    : "Current model retained — no cheaper eligible model met the quality bar"}
                </strong>
              </p>
              <ul
                className="mt-3 flex flex-wrap gap-2"
                aria-label="Savings by lever for this line"
              >
                {LEVER_LABELS.map(([key, label]) => (
                  <li
                    key={key}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-zinc-300 tabular-nums"
                  >
                    {label}: <strong className="text-white">{usd(line.leverContributionsUsd[key], 2)}/mo</strong>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>

      <details className="mt-8 rounded-2xl border border-line bg-pine-800/60 p-5">
        <summary className="cursor-pointer rounded font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
          Assumptions &amp; method
        </summary>
        <ul className="mt-3 list-inside list-disc space-y-1 text-sm leading-6 text-fog">
          {summary.assumptions.map((assumption) => (
            <li key={assumption}>{assumption}</li>
          ))}
        </ul>
      </details>

      <LeadCaptureForm slug={summary.slug} />

      <p className="mt-10 text-xs leading-5 text-fog">
        Estimates from the workload inputs above and published provider pricing
        (catalog {summary.catalogVersion}). This public report contains no email
        or company details. Verify quality with your own evaluations before switching.
      </p>
    </main>
  );
}
