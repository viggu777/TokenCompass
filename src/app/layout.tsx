import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "https://token-compass.vercel.app",
  ),
  title: "TokenCompass — LLM cost optimizer",
  description:
    "TokenCompass helps engineering teams understand what their LLM workloads cost.",
  openGraph: {
    title: "TokenCompass — LLM cost optimizer",
    description:
      "Cut your LLM bill without cutting quality. Deterministic savings analysis with sourced pricing.",
    type: "website",
    siteName: "TokenCompass",
  },
  twitter: {
    card: "summary_large_image",
    title: "TokenCompass — LLM cost optimizer",
    description:
      "Cut your LLM bill without cutting quality. Deterministic savings analysis with sourced pricing.",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
