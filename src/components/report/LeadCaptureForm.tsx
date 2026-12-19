"use client";

import { useState } from "react";
import { SPEND_BANDS } from "@/lib/domain/constants";
import type { SpendBand } from "@/lib/domain/types";
import type { ApiResponse } from "@/lib/validation/api";

const BAND_LABELS: Record<SpendBand, string> = {
  under_1k: "Under $1k / month",
  "1k_10k": "$1k – $10k / month",
  "10k_100k": "$10k – $100k / month",
  over_100k: "Over $100k / month",
};

interface LeadResponseData {
  saved: boolean;
  duplicate: boolean;
  emailDelivered: boolean;
}

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "saved"; message: string }
  | { kind: "error"; message: string };

const inputClass =
  "w-full rounded-lg border border-line bg-pine-950 px-3.5 py-2.5 text-sm text-zinc-50 placeholder:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

/**
 * Post-result email capture (Prompt 9). Inline, no popup; optional fields
 * stay secondary behind a disclosure. Email failure is reported honestly
 * and never invalidates the saved report.
 */
export function LeadCaptureForm({ slug }: { slug: string }) {
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState<SpendBand | "">("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setStatus({ kind: "sending" });
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          reportSlug: slug,
          ...(companyName.trim() ? { companyName: companyName.trim() } : {}),
          ...(role.trim() ? { role: role.trim() } : {}),
          ...(monthlySpendBand ? { monthlySpendBand } : {}),
        }),
      });
      const payload = (await response.json()) as ApiResponse<LeadResponseData>;
      if (!payload.ok) {
        setStatus({ kind: "error", message: payload.error.message });
        return;
      }
      if (payload.data.duplicate) {
        setStatus({
          kind: "saved",
          message: "You are already saved for this report — no duplicate signup was created.",
        });
      } else if (payload.data.emailDelivered) {
        setStatus({
          kind: "saved",
          message: "Saved — check your inbox for your report link.",
        });
      } else {
        setStatus({
          kind: "saved",
          message:
            "Saved, but the email could not be sent right now. Your report link above still works — keep it bookmarked.",
        });
      }
    } catch {
      setStatus({
        kind: "error",
        message:
          "Signup could not be completed right now. Your report link still works.",
      });
    }
  }

  const isSending = status.kind === "sending";

  return (
    <section
      aria-labelledby="lead-heading"
      className="mt-6 rounded-2xl border border-accent/30 bg-pine-800/70 p-5 sm:p-6"
    >
      <h2 id="lead-heading" className="text-lg font-semibold">
        Save this report by email
      </h2>
      <p className="mt-1.5 max-w-xl text-sm leading-6 text-fog">
        We will email you the link to this exact report so it survives a closed
        tab. No marketing list, no popup tricks — and your email is never shown
        on the public page.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label htmlFor="lead-email" className="mb-1.5 block text-sm font-medium">
            Email address
          </label>
          <input
            id="lead-email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </div>

        <details>
          <summary className="cursor-pointer rounded text-sm font-medium text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            Add company details (optional)
          </summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="lead-company" className="mb-1.5 block text-sm font-medium">
                Company
              </label>
              <input
                id="lead-company"
                type="text"
                autoComplete="organization"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="lead-role" className="mb-1.5 block text-sm font-medium">
                Your role
              </label>
              <input
                id="lead-role"
                type="text"
                autoComplete="organization-title"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="lead-band" className="mb-1.5 block text-sm font-medium">
                Monthly LLM spend
              </label>
              <select
                id="lead-band"
                value={monthlySpendBand}
                onChange={(e) => setMonthlySpendBand(e.target.value as SpendBand | "")}
                className={inputClass}
              >
                <option value="">Prefer not to say</option>
                {SPEND_BANDS.map((band) => (
                  <option key={band} value={band}>
                    {BAND_LABELS[band]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </details>

        {status.kind === "saved" || status.kind === "error" ? (
          <p
            role="status"
            className={`rounded-lg border px-3.5 py-2.5 text-sm ${
              status.kind === "saved"
                ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-200"
                : "border-red-400/40 bg-red-400/10 text-red-200"
            }`}
          >
            {status.message}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={isSending}
          aria-busy={isSending}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-accent-ink transition hover:bg-accent/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSending ? (
            <>
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-black/25 border-t-black"
              />
              Saving…
            </>
          ) : (
            "Email my report link"
          )}
        </button>
      </form>
    </section>
  );
}
