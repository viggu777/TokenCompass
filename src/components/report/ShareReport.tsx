"use client";

import { useState } from "react";

/** Copy-link box for a saved report. Client-only clipboard interaction. */
export function ShareReport({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const url = new URL(path, window.location.origin).href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2_500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section
      aria-labelledby="share-heading"
      className="mt-6 rounded-2xl border border-line bg-pine-800/60 p-5"
    >
      <h2 id="share-heading" className="font-semibold">
        Share this report
      </h2>
      <p className="mt-1 text-sm text-fog">
        Anyone with this link sees the savings breakdown — never your email
        or company details.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleCopy}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-ink transition hover:bg-accent/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-black"
        >
          {copied ? "Link copied ✓" : "Copy report link"}
        </button>
        <span className="font-mono text-xs text-fog" aria-live="polite">
          {copied ? "Copied to clipboard" : path}
        </span>
      </div>
    </section>
  );
}
