"use client";

import { useEffect, useState } from "react";
import { getCatalogModelsByProvider } from "@/lib/catalog/models";
import { LIMITS } from "@/lib/domain/constants";
import type { WorkloadLine } from "@/lib/domain/types";
import type { CostEngineResult } from "@/lib/engine/costEngine";
import { computeReport } from "@/lib/report/compute";
import {
  reviewedWorkloadSchema,
  workloadLineSchema,
} from "@/lib/validation/workload";
import { ResultsDashboard } from "../report/ResultsDashboard";
import { PlainEnglishIntake, type ProvenanceByLine } from "./PlainEnglishIntake";
import { WorkloadLineEditor } from "./WorkloadLineEditor";

const STORAGE_KEY = "tokencompass:draft:v1";

function newLineId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `line-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
}

function defaultLine(): WorkloadLine {
  const models = getCatalogModelsByProvider("openai");
  const mid = models.find((m) => m.tierLabel === "mid") ?? models[0];
  return {
    // Stable ID for the initial line: Next 16 prerendering forbids
    // crypto.randomUUID() during SSR. Lines added later (event handlers)
    // still get random IDs via newLineId().
    id: "draft-line-1",
    providerId: "openai",
    modelId: mid?.apiModelId ?? "",
    requestsPerMonth: 1_000,
    averageInputTokens: 500,
    averageOutputTokens: 200,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixShare: 0,
    batchEligibleShare: 0,
  };
}

interface StoredDraft {
  version: number;
  lines: WorkloadLine[];
}

function loadDraft(): WorkloadLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [defaultLine()];
    const parsed = JSON.parse(raw) as Partial<StoredDraft>;
    if (!Array.isArray(parsed.lines)) return [defaultLine()];
    const valid = parsed.lines.filter(
      (line) => workloadLineSchema.safeParse(line).success,
    );
    return valid.length > 0 ? valid : [defaultLine()];
  } catch {
    return [defaultLine()];
  }
}

export function WorkloadBuilder() {
  const [lines, setLines] = useState<WorkloadLine[]>(() => [defaultLine()]);
  const [provenance, setProvenance] = useState<ProvenanceByLine>({});
  const [errors, setErrors] = useState<string[]>([]);
  // Inline errors only: lineId -> field -> message, shown under that field.
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, Partial<Record<string, string>>>
  >({});
  const [result, setResult] = useState<CostEngineResult | null>(null);
  const [savedSlug, setSavedSlug] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [draftLoaded, setDraftLoaded] = useState(false);

  // Load the saved draft once, after mount (avoids SSR/hydration mismatch).
  // This is a one-time sync from an external system (localStorage), which
  // is exactly what effects are for; the lint rule cannot tell it apart
  // from a cascading-render pattern.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLines(loadDraft());
    setDraftLoaded(true);
  }, []);

  // Persist every edit; email/lead data is never stored here.
  useEffect(() => {
    if (!draftLoaded) return;
    try {
      const draft: StoredDraft = { version: 1, lines };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Storage full/blocked: the form still works in-memory.
    }
  }, [lines, draftLoaded]);

  function updateLine(updated: WorkloadLine, changedFields: string[] = []) {
    setLines((current) =>
      current.map((line) => (line.id === updated.id ? updated : line)),
    );
    // Editing a field confirms it: drop its provenance badge so a field
    // that was "missing" in the AI description stops blocking calculation
    // once the user has entered a real value.
    if (changedFields.length > 0) {
      setProvenance((current) => {
        const fields = current[updated.id];
        if (!fields) return current;
        const nextFields = { ...fields };
        for (const field of changedFields) delete nextFields[field];
        return { ...current, [updated.id]: nextFields };
      });
      // Clear the inline error for edited fields right away.
      setFieldErrors((current) => {
        const fields = current[updated.id];
        if (!fields) return current;
        const nextFields = { ...fields };
        for (const field of changedFields) delete nextFields[field];
        return { ...current, [updated.id]: nextFields };
      });
    }
    setErrors([]);
    setResult(null);
    setSavedSlug(null);
    setSavedNotice(null);
  }

  // "Use this value": confirm the shown value as-is (e.g. a dropdown whose
  // correct option is already selected — picking it again fires no change
  // event, so editing alone could never clear the Missing badge).
  function confirmField(lineId: string, field: string) {
    setProvenance((current) => {
      const fields = current[lineId];
      if (!fields) return current;
      const nextFields = { ...fields };
      delete nextFields[field];
      return { ...current, [lineId]: nextFields };
    });
    setFieldErrors((current) => {
      const fields = current[lineId];
      if (!fields) return current;
      const nextFields = { ...fields };
      delete nextFields[field];
      return { ...current, [lineId]: nextFields };
    });
  }

  function addLine() {
    if (lines.length >= LIMITS.MAX_WORKLOAD_LINES) {
      setErrors([
        `You can analyse up to ${LIMITS.MAX_WORKLOAD_LINES} workload lines at a time.`,
      ]);
      return;
    }
    setErrors([]);
    setLines((current) => [...current, defaultLine()]);
  }

  function removeLine(id: string) {
    setLines((current) => current.filter((line) => line.id !== id));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    setResult(null);
  }

  function duplicateLine(id: string) {
    if (lines.length >= LIMITS.MAX_WORKLOAD_LINES) {
      setErrors([
        `You can analyse up to ${LIMITS.MAX_WORKLOAD_LINES} workload lines at a time.`,
      ]);
      return;
    }
    const source = lines.find((line) => line.id === id);
    if (!source) return;
    const copyId = newLineId();
    setLines((current) => [...current, { ...source, id: copyId }]);
    setProvenance((current) => ({
      ...current,
      ...(current[id] ? { [copyId]: { ...current[id] } } : {}),
    }));
    setResult(null);
  }

  function scrollToId(id: string) {
    const element = document.getElementById(id);
    if (!element || typeof element.scrollIntoView !== "function") return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    element.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }

  function handleDraft(
    draftLines: WorkloadLine[],
    draftProvenance: ProvenanceByLine,
  ) {
    setLines(draftLines);
    setProvenance(draftProvenance);
    setFieldErrors({});
    setErrors([]);
    setResult(null);
    requestAnimationFrame(() => scrollToId("manual"));
  }

  // Core cost inputs must come from the user when AI could not find them.
  // Quality/share fields have safe displayed defaults (good_enough, 0%)
  // that the user has just reviewed on screen, so they never block.
  const BLOCKING_FIELDS = [
    "providerId",
    "modelId",
    "requestsPerMonth",
    "averageInputTokens",
    "averageOutputTokens",
    "taskType",
  ] as const;

  const FIELD_LABELS: Record<string, string> = {
    providerId: "Current provider",
    modelId: "Current model",
    requestsPerMonth: "Monthly requests",
    averageInputTokens: "Average input tokens",
    averageOutputTokens: "Average output tokens",
    taskType: "Task type",
    qualityRequirement: "Quality requirement",
    repeatedPrefixShare: "Repeated prefix share",
    batchEligibleShare: "Batch-eligible share",
  };

  const FIELD_DOM_ID: Record<string, string> = {
    providerId: "provider",
    modelId: "model",
    requestsPerMonth: "requests",
    averageInputTokens: "input-tokens",
    averageOutputTokens: "output-tokens",
    taskType: "task",
    qualityRequirement: "quality",
    repeatedPrefixShare: "repeated",
    batchEligibleShare: "batch",
  };

  function missingFieldErrors(): Record<
    string,
    Partial<Record<string, string>>
  > {
    const result: Record<string, Partial<Record<string, string>>> = {};
    for (const line of lines) {
      const fields = provenance[line.id];
      if (!fields) continue;
      for (const field of BLOCKING_FIELDS) {
        if (fields[field] === "missing") {
          (result[line.id] ??= {})[field] =
            "Not in your description — please enter or confirm this field.";
        }
      }
    }
    return result;
  }

  function focusFirstFieldError(
    map: Record<string, Partial<Record<string, string>>>,
  ) {
    for (const line of lines) {
      const lineErrors = map[line.id];
      if (!lineErrors) continue;
      for (const field of Object.keys(lineErrors)) {
        const domId = `${line.id}-${FIELD_DOM_ID[field] ?? field}`;
        requestAnimationFrame(() => {
          scrollToId(domId);
          document.getElementById(domId)?.focus();
        });
        return;
      }
    }
  }

  function friendlyIssue(path: readonly PropertyKey[], message: string): string {
    const [first, second] = path;
    if (typeof first === "number" && typeof second === "string") {
      const label = FIELD_LABELS[second];
      if (label) return `Line ${first + 1}: ${label} — ${message}`;
    }
    if (typeof first === "string" && first === "lines" && typeof second === "number") {
      const third = path[2];
      const label = typeof third === "string" ? FIELD_LABELS[third] : undefined;
      if (label) return `Line ${second + 1}: ${label} — ${message}`;
    }
    const joined = path.join(".");
    return joined ? `${joined}: ${message}` : message;
  }

  async function handleCalculate() {
    const missing = missingFieldErrors();
    if (Object.keys(missing).length > 0) {
      setFieldErrors(missing);
      setErrors([]);
      setResult(null);
      focusFirstFieldError(missing);
      return;
    }
    // Accept reviewed defaults for non-blocking missing fields.
    setProvenance((current) => {
      const next = { ...current };
      for (const line of lines) {
        const fields = next[line.id];
        if (!fields) continue;
        const cleaned = { ...fields };
        delete cleaned.qualityRequirement;
        delete cleaned.repeatedPrefixShare;
        delete cleaned.batchEligibleShare;
        next[line.id] = cleaned;
      }
      return next;
    });
    const validated = reviewedWorkloadSchema.safeParse({ lines });
    if (!validated.success) {
      const map: Record<string, Partial<Record<string, string>>> = {};
      const generic: string[] = [];
      for (const issue of validated.error.issues) {
        const [first, second, third] = issue.path;
        const lineIndex =
          first === "lines" && typeof second === "number"
            ? second
            : typeof first === "number"
              ? first
              : null;
        const field =
          first === "lines" && typeof third === "string"
            ? third
            : typeof second === "string"
              ? second
              : null;
        const lineId = lineIndex !== null ? lines[lineIndex]?.id : undefined;
        if (lineId && field && FIELD_LABELS[field]) {
          (map[lineId] ??= {})[field] = issue.message;
        } else {
          generic.push(friendlyIssue(issue.path, issue.message));
        }
      }
      setFieldErrors(map);
      setErrors(generic);
      setResult(null);
      focusFirstFieldError(map);
      return;
    }
    try {
      setFieldErrors({});
      setErrors([]);
      const outcome = await computeReport(validated.data.lines);
      setResult(outcome.result);
      setSavedSlug(outcome.slug);
      setSavedNotice(outcome.notice);
      requestAnimationFrame(() => scrollToId("results"));
    } catch (error) {
      setErrors([
        error instanceof Error
          ? error.message
          : "Calculation failed. Check the workload lines and try again.",
      ]);
      setResult(null);
    }
  }

  function handleReset() {
    if (!window.confirm("Clear all workload lines and start over?")) return;
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors; state reset below still applies
    }
    setLines([defaultLine()]);
    setProvenance({});
    setFieldErrors({});
    setErrors([]);
    setResult(null);
  }

  return (
    <div className="space-y-12">
      <PlainEnglishIntake onDraft={handleDraft} />

      <section id="manual" aria-labelledby="manual-heading" className="scroll-mt-24">
        <h2 id="manual-heading" className="text-2xl font-semibold tracking-tight">
          Or enter workloads manually
        </h2>
        <p className="mt-2 max-w-2xl text-zinc-600 dark:text-zinc-400">
          One line per workload. Your draft is saved in this browser only, so
          a refresh will not lose it. No account or email needed.
        </p>

        <div className="mt-6 space-y-5">
          {lines.map((line, index) => (
            <WorkloadLineEditor
              key={line.id}
              line={line}
              index={index}
              provenance={provenance[line.id]}
              fieldErrors={fieldErrors[line.id]}
              onConfirmField={(field) => confirmField(line.id, field)}
              canRemove={lines.length > 1}
              canDuplicate={lines.length < LIMITS.MAX_WORKLOAD_LINES}
              onChange={updateLine}
              onRemove={() => removeLine(line.id)}
              onDuplicate={() => duplicateLine(line.id)}
            />
          ))}
        </div>

        {/* Field errors appear inline under their own field (above).
            This box is only for general messages with no single field. */}
        {errors.length > 0 ? (
          <div
            role="alert"
            className="mt-5 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
          >
            <ul className="list-inside list-disc space-y-1">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleCalculate}
            className="rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            Calculate my costs
          </button>
          <button
            type="button"
            onClick={addLine}
            disabled={lines.length >= LIMITS.MAX_WORKLOAD_LINES}
            className="rounded-md border border-zinc-300 px-4 py-2.5 text-sm font-medium hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-600 dark:hover:bg-zinc-800"
          >
            Add workload line
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-md px-3 py-2.5 text-sm font-medium text-zinc-600 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 dark:text-zinc-400"
          >
            Reset draft
          </button>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {lines.length}/{LIMITS.MAX_WORKLOAD_LINES} lines · draft auto-saves locally
          </span>
        </div>
      </section>

      {savedNotice && result ? (
        <p
          role="status"
          className="rounded-xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-200"
        >
          {savedNotice}
        </p>
      ) : null}

      {result ? (
        <ResultsDashboard result={result} savedSlug={savedSlug} />
      ) : null}
    </div>
  );
}
