import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "TokenCompass — LLM cost optimizer";

/** Homepage social preview (report pages generate their own via /api/og/[slug]). */
export default function Image() {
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
        <div style={{ marginTop: "52px", fontSize: "72px", fontWeight: 800, lineHeight: 1.08, display: "flex", flexDirection: "column" }}>
          <span>Cut your LLM bill</span>
          <span style={{ color: accent }}>without cutting quality.</span>
        </div>
        <div style={{ marginTop: "36px", fontSize: "27px", color: "#9AA69D" }}>
          Deterministic cost analysis · 18 models · every price sourced &amp; dated
        </div>
      </div>
    ),
    { ...size },
  );
}
