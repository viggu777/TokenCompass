import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PublicReportView } from "@/components/report/PublicReportView";
import { getReportBySlug, getSupabaseConfig } from "@/lib/supabase/rest";
import {
  publicSlugSchema,
  type PublicReportSummary,
} from "@/lib/validation/report";

async function fetchSummary(slug: string): Promise<PublicReportSummary | null> {
  const config = getSupabaseConfig();
  if (!config) return null;
  try {
    const stored = await getReportBySlug(config, slug);
    return stored?.snapshot ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const summary = await fetchSummary(slug);
  if (!summary) {
    return { title: "Report not found — TokenCompass" };
  }
  const monthlySavings =
    summary.totals.baselineMonthlyUsd - summary.totals.optimizedMonthlyUsd;
  const title = `TokenCompass report — save $${Math.round(monthlySavings)}/month`;
  const description = `Current spend $${Math.round(summary.totals.baselineMonthlyUsd)}/mo → optimised $${Math.round(summary.totals.optimizedMonthlyUsd)}/mo. See the full breakdown, model options and assumptions.`;
  const image = `/api/og/${slug}`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website", url: `/report/${slug}`, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default function ReportPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-20" aria-busy="true">
          <p className="text-fog">Loading report…</p>
        </main>
      }
    >
      <ReportContent params={params} />
    </Suspense>
  );
}

async function ReportContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!publicSlugSchema.safeParse(slug).success) {
    notFound();
  }

  const config = getSupabaseConfig();
  if (!config) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-20">
        <h1 className="text-2xl font-semibold">Report unavailable</h1>
        <p className="mt-3 text-fog">
          Report storage is not configured on this deployment yet.{" "}
          <Link href="/" className="text-emerald-300 underline-offset-4 hover:underline">
            Analyse your own workload instead
          </Link>
          .
        </p>
      </main>
    );
  }

  const summary = await fetchSummary(slug);
  if (!summary) {
    notFound();
  }

  return <PublicReportView summary={summary} />;
}
