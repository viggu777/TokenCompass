"use client";

import { useRef, useState } from "react";
import { getCatalogModelsByProvider } from "@/lib/catalog/models";
import { LIMITS } from "@/lib/domain/constants";
import type { FieldOrigin, WorkloadLine } from "@/lib/domain/types";
import type { ApiResponse } from "@/lib/validation/api";
import type { ExtractionResponse } from "@/lib/validation/extraction";

export type ProvenanceByLine = Record<
  string,
  Partial<Record<string, FieldOrigin>>
>;

const EXAMPLES = [
  {
    label: "Support bot",
    text: "We run a support bot on a frontier model, about 40k chats a month with a long system prompt.",
  },
  {
    label: "Nightly tagging",
    text: "Every night we tag 200k support tickets with an LLM. It can wait until morning, so batch is fine.",
  },
  {
    label: "Email classification",
    text: "We classify incoming emails, roughly 500k messages a month, short prompts, good-enough quality is fine.",
  },
] as const;

interface PlainEnglishIntakeProps {
  onDraft: (lines: WorkloadLine[], provenance: ProvenanceByLine) => void;
}

function newLineId(index: number): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `ai-line-${Date.now()}-${index}`;
}

/**
 * Map an extraction draft to editable builder lines.
 * Missing fields keep placeholder defaults for editing, but their
 * provenance stays "missing" so the builder blocks calculation until the
 * user confirms real values — nothing invented is ever calculated silently.
 */
function draftToWorkloadLines(
  data: ExtractionResponse,
): { lines: WorkloadLine[]; provenance: ProvenanceByLine } {
  const provenance: ProvenanceByLine = {};

  const lines = data.lines.map((draft, index) => {
    const providerId = draft.providerId.value ?? "openai";
    const firstModelId = getCatalogModelsByProvider(providerId)[0]?.apiModelId ?? "";
    const id = newLineId(index);
    provenance[id] = {
      providerId: draft.providerId.origin,
      modelId: draft.modelId.origin,
      requestsPerMonth: draft.requestsPerMonth.origin,
      averageInputTokens: draft.averageInputTokens.origin,
      averageOutputTokens: draft.averageOutputTokens.origin,
      taskType: draft.taskType.origin,
      qualityRequirement: draft.qualityRequirement.origin,
      repeatedPrefixShare: draft.repeatedPrefixShare.origin,
      batchEligibleShare: draft.batchEligibleShare.origin,
    };
    return {
      id,
      providerId,
      modelId: draft.modelId.value ?? firstModelId,
      requestsPerMonth: draft.requestsPerMonth.value ?? 0,
      averageInputTokens: draft.averageInputTokens.value ?? 0,
      averageOutputTokens: draft.averageOutputTokens.value ?? 0,
      taskType: draft.taskType.value ?? "chat",
      qualityRequirement: draft.qualityRequirement.value ?? "good_enough",
      repeatedPrefixShare: draft.repeatedPrefixShare.value ?? 0,
      batchEligibleShare: draft.batchEligibleShare.value ?? 0,
    } satisfies WorkloadLine;
  });

  return { lines, provenance };
}

export function PlainEnglishIntake({ onDraft }: PlainEnglishIntakeProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setNotice(null);
    setIsLoading(true);
    try {
      const response = await fetch("/api/intake/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const payload = (await response.json()) as ApiResponse<ExtractionResponse>;
      if (!payload.ok) {
        setNotice(
          `${payload.error.message} You can enter the details manually below instead.`,
        );
        return;
      }
      const { lines, provenance } = draftToWorkloadLines(payload.data);
      onDraft(lines, provenance);
      setNotice(
        "Review the extracted values below. Fields marked Inferred or Missing need your confirmation before calculation.",
      );
    } catch {
      setNotice(
        "AI intake could not be reached. You can enter the details manually below instead.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section id="describe" aria-labelledby="describe-heading" className="scroll-mt-24">
      <h2 id="describe-heading" className="text-2xl font-semibold tracking-tight">
        Describe your workload
      </h2>
      <p className="mt-2 max-w-2xl text-zinc-600 dark:text-zinc-400">
        Plain English is enough — for example, your model, roughly how many
        requests, and what job they do. You will review and edit everything
        before any cost is calculated.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium tracking-wide text-zinc-400 uppercase">
          Try an example
        </span>
        {EXAMPLES.map((example) => (
          <button
            key={example.label}
            type="button"
            onClick={() => {
              setText(example.text);
              textareaRef.current?.focus();
            }}
            className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3.5 py-1.5 text-xs font-medium text-emerald-200 transition hover:border-emerald-400/60 hover:bg-emerald-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            {example.label}
          </button>
        ))}
        <span className="text-xs text-zinc-400">— fills the box, then edit it to match your workload</span>
      </div>

      <form onSubmit={handleSubmit} className="mt-4">
        <label htmlFor="workload-description" className="mb-1 block text-sm font-medium">
          Your LLM workload, in your own words
        </label>
        <textarea
          ref={textareaRef}
          id="workload-description"
          rows={5}
          maxLength={LIMITS.MAX_TEXT_CHARS}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. We run a support bot on a frontier model, about 40k chats a month with a long system prompt, plus a nightly job that tags support tickets in bulk."
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:border-zinc-700 dark:bg-zinc-900"
          aria-describedby="describe-help describe-count"
        />
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p id="describe-help" className="text-xs text-zinc-600 dark:text-zinc-400">
            AI only extracts facts from your description; pricing math stays deterministic.
          </p>
          <p id="describe-count" className="text-xs text-zinc-500 dark:text-zinc-400">
            {text.length}/{LIMITS.MAX_TEXT_CHARS}
          </p>
        </div>

        {notice ? (
          <p
            role="status"
            className="mt-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200"
          >
            {notice}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={isLoading || text.trim().length === 0}
          className="mt-4 rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-600 dark:hover:bg-emerald-500"
        >
          {isLoading ? "Extracting…" : "Extract workload"}
        </button>
      </form>
    </section>
  );
}
