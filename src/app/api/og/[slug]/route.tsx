import { ImageResponse } from "next/og";
import { getReportBySlug, getSupabaseConfig } from "@/lib/supabase/rest";

/**
 * Dynamic Open Graph image for a saved report: GET /api/og/[slug].
 *
 * Referenced from generateMetadata in app/report/[slug]/page.tsx.
 * Generated ONLY from the PII-free public snapshot (that shape contains
 * no email/company data by construction). Rendered as a route handler
 * rather than the opengraph-image file convention because the
 * metadata-image webpack loader fails on this project's build setup;
 * the resulting og:image URL and PNG output are identical either way.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await params;

  let monthlySavings = 0;
  let annualSavings = 0;
  let found = false;

  const config = getSupabaseConfig();
  if (config) {
    try {
      const stored = await getReportBySlug(config, slug);
      if (stored) {
        found = true;
        monthlySavings =
          stored.snapshot.totals.baselineMonthlyUsd -
          stored.snapshot.totals.optimizedMonthlyUsd;
        annualSavings = monthlySavings * 12;
      }
    } catch {
      found = false;
    }
  }

  const accent = "#B8F36B";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          backgroundColor: "#080B09",
          color: "#F1F5EF",
          padding: "80px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "54px",
              height: "54px",
              borderRadius: "50%",
              border: `3px solid ${accent}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: accent,
              fontSize: "26px",
              fontWeight: 700,
            }}
          >
            ◈
          </div>
          <div style={{ fontSize: "34px", fontWeight: 700 }}>TokenCompass</div>
        </div>

        {found ? (
          <>
            <div style={{ marginTop: "56px", fontSize: "30px", color: "#9AA69D" }}>
              Potential savings
            </div>
            <div
              style={{
                marginTop: "8px",
                fontSize: "110px",
                fontWeight: 800,
                color: accent,
                lineHeight: 1,
                display: "flex",
              }}
            >
              ${Math.round(monthlySavings).toLocaleString()}
              <span style={{ fontSize: "44px", color: "#F1F5EF" }}>/month</span>
            </div>
            <div style={{ marginTop: "18px", fontSize: "34px", color: "#F1F5EF" }}>
              ${Math.round(annualSavings).toLocaleString()} per year — see the full breakdown
            </div>
          </>
        ) : (
          <div style={{ marginTop: "56px", fontSize: "64px", fontWeight: 800, lineHeight: 1.1 }}>
            Cut your LLM bill without cutting quality.
          </div>
        )}

        <div style={{ marginTop: "48px", fontSize: "24px", color: "#9AA69D" }}>
          Deterministic cost analysis · sourced pricing · no invented savings
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
