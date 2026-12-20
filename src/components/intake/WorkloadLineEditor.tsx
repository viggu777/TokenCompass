"use client";

import { useState } from "react";
import { getCatalogModelsByProvider } from "@/lib/catalog/models";
import {
  PROVIDERS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  type ProviderId,
} from "@/lib/domain/constants";
import type { FieldOrigin, WorkloadLine } from "@/lib/domain/types";
import { FieldOriginBadge } from "./FieldOriginBadge";

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-1 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus-visible:ring-emerald-400";

const TASK_LABELS: Record<WorkloadLine["taskType"], string> = {
  chat: "Chat",
  classification_extraction: "Classification / extraction",
  summarisation: "Summarisation",
  code_generation: "Code generation",
  rag_qa: "RAG / Q&A",
  agentic_multi_step: "Agentic / multi-step",
};

const QUALITY_LABELS: Record<WorkloadLine["qualityRequirement"], string> = {
  must_stay_frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest_that_works: "Cheapest that works",
};

interface WorkloadLineEditorProps {
  line: WorkloadLine;
  index: number;
  provenance?: Partial<Record<string, FieldOrigin>>;
  /** Inline per-field error messages (shown only under the wrong field). */
  fieldErrors?: Partial<Record<string, string>>;
  /** Confirm the currently shown value for a "missing" field as-is. */
  onConfirmField?: (field: string) => void;
  canRemove: boolean;
  canDuplicate: boolean;
  onChange: (line: WorkloadLine, changedFields: string[]) => void;
  onRemove: () => void;
  onDuplicate: () => void;
}

export function WorkloadLineEditor({
  line,
  index,
  provenance,
  fieldErrors,
  onConfirmField,
  canRemove,
  canDuplicate,
  onChange,
  onRemove,
  onDuplicate,
}: WorkloadLineEditorProps) {
  const lineLabel = `line ${index + 1}`;
  const models = getCatalogModelsByProvider(line.providerId);

  function update(patch: Partial<WorkloadLine>) {
    // Report which fields the user touched so the builder can clear their
    // AI provenance badges — editing a "missing" field confirms it.
    onChange({ ...line, ...patch }, Object.keys(patch));
  }

  function setNumber(field: keyof WorkloadLine, raw: string) {
    const value = raw === "" ? 0 : Number(raw);
    update({ [field]: value } as Partial<WorkloadLine>);
  }

  function setShare(field: "repeatedPrefixShare" | "batchEligibleShare", raw: string) {
    const percent = raw === "" ? 0 : Number(raw);
    const clamped = Math.min(100, Math.max(0, percent));
    update({ [field]: clamped / 100 });
  }

  function changeProvider(providerId: ProviderId) {
    const firstModel = getCatalogModelsByProvider(providerId)[0];
    update({
      providerId,
      modelId: firstModel?.apiModelId ?? "",
    });
  }

  function fieldLabel(field: string, text: string) {
    const origin = provenance?.[field];
    return (
      <span className="flex flex-wrap items-center gap-2">
        <span>{text}</span>
        {origin ? <FieldOriginBadge origin={origin} /> : null}
        {origin === "missing" && onConfirmField ? (
          <button
            type="button"
            aria-label={`Confirm shown value for ${field}`}
            onClick={(e) => {
              e.preventDefault();
              onConfirmField(field);
            }}
            className="rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200 transition hover:border-emerald-400/70 hover:bg-emerald-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            ✓ Use this value
          </button>
        ) : null}
      </span>
    );
  }

  // Inline error: red border on this control + message directly under it.
  function fieldClass(field: string) {
    return fieldErrors?.[field]
      ? `${inputClass} border-red-400 ring-1 ring-red-400`
      : inputClass;
  }

  function fieldError(field: string) {
    const message = fieldErrors?.[field];
    if (!message) return null;
    return (
      <p
        id={`${line.id}-${field}-error`}
        className="mt-1.5 text-xs font-medium text-red-300"
      >
        {message}
      </p>
    );
  }

  const idPrefix = line.id;
  const [lineOpen, setLineOpen] = useState(true);
  // Caching/batch shares start visible only when AI extraction supplied
  // them, keeping the default form focused on core fields.
  const [advancedOpen, setAdvancedOpen] = useState(
    () =>
      Boolean(provenance?.repeatedPrefixShare) ||
      Boolean(provenance?.batchEligibleShare),
  );
  // Reveal the section containing a field error so it is visible.
  const hasFieldErrors = Boolean(
    fieldErrors && Object.keys(fieldErrors).length > 0,
  );
  const effectiveLineOpen = lineOpen || hasFieldErrors;
  const effectiveAdvancedOpen =
    advancedOpen ||
    Boolean(fieldErrors?.repeatedPrefixShare || fieldErrors?.batchEligibleShare);

  const currentModel = models.find((m) => m.apiModelId === line.modelId);
  const providerLabel =
    PROVIDERS.find((p) => p.id === line.providerId)?.label ?? line.providerId;

  return (
    <fieldset className="rounded-2xl border border-line bg-pine-800/70 p-4 shadow-lg transition-colors hover:border-accent/40 sm:p-5">
      <legend className="px-1 text-sm font-semibold text-zinc-100">
        Workload line {index + 1}
      </legend>

      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="truncate text-xs text-fog">
          {providerLabel} · {currentModel?.displayName ?? line.modelId}
        </span>
        <button
          type="button"
          aria-expanded={effectiveLineOpen}
          aria-controls={`${idPrefix}-body`}
          onClick={() => setLineOpen((open) => !open)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-emerald-300 transition hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          {effectiveLineOpen ? "Collapse" : "Expand"}
          <span
            aria-hidden="true"
            className={`inline-block transition-transform ${effectiveLineOpen ? "rotate-180" : ""}`}
          >
            ▾
          </span>
        </button>
      </div>

      <div id={`${idPrefix}-body`} hidden={!effectiveLineOpen}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-provider`} className="mb-1 block text-sm font-medium">
            {fieldLabel("providerId", "Current provider")}
          </label>
          <select
            id={`${idPrefix}-provider`}
            className={fieldClass("providerId")}
            aria-invalid={Boolean(fieldErrors?.providerId)}
            value={line.providerId}
            onChange={(e) => changeProvider(e.target.value as ProviderId)}
          >
            {PROVIDERS.map((provider) => (
              <option key={provider.id} value={provider.id}>
                {provider.label}
              </option>
            ))}
          </select>
          {fieldError("providerId")}
        </div>

        <div>
          <label htmlFor={`${idPrefix}-model`} className="mb-1 block text-sm font-medium">
            {fieldLabel("modelId", "Current model")}
          </label>
          <select
            id={`${idPrefix}-model`}
            className={fieldClass("modelId")}
            aria-invalid={Boolean(fieldErrors?.modelId)}
            value={line.modelId}
            onChange={(e) => update({ modelId: e.target.value })}
          >
            {models.map((model) => (
              <option key={model.id} value={model.apiModelId}>
                {model.displayName} ({model.apiModelId})
              </option>
            ))}
          </select>
          {fieldError("modelId")}
        </div>

        <div>
          <label htmlFor={`${idPrefix}-requests`} className="mb-1 block text-sm font-medium">
            {fieldLabel("requestsPerMonth", "Monthly requests")}
          </label>
          <input
            id={`${idPrefix}-requests`}
            type="number"
            min={1}
            inputMode="numeric"
            className={fieldClass("requestsPerMonth")}
            aria-invalid={Boolean(fieldErrors?.requestsPerMonth)}
            value={line.requestsPerMonth}
            onChange={(e) => setNumber("requestsPerMonth", e.target.value)}
            aria-describedby={`${idPrefix}-requests-help`}
          />
          {fieldError("requestsPerMonth")}
          <p id={`${idPrefix}-requests-help`} className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Requests to this model per month, e.g. 40,000.
          </p>
        </div>

        <div>
          <label htmlFor={`${idPrefix}-task`} className="mb-1 block text-sm font-medium">
            {fieldLabel("taskType", "Task type")}
          </label>
          <select
            id={`${idPrefix}-task`}
            className={fieldClass("taskType")}
            aria-invalid={Boolean(fieldErrors?.taskType)}
            value={line.taskType}
            onChange={(e) =>
              update({ taskType: e.target.value as WorkloadLine["taskType"] })
            }
          >
            {TASK_TYPES.map((task) => (
              <option key={task} value={task}>
                {TASK_LABELS[task]}
              </option>
            ))}
          </select>
          {fieldError("taskType")}
        </div>

        <div>
          <label htmlFor={`${idPrefix}-input-tokens`} className="mb-1 block text-sm font-medium">
            {fieldLabel("averageInputTokens", "Avg input tokens / request")}
          </label>
          <input
            id={`${idPrefix}-input-tokens`}
            type="number"
            min={0}
            inputMode="numeric"
            className={fieldClass("averageInputTokens")}
            aria-invalid={Boolean(fieldErrors?.averageInputTokens)}
            value={line.averageInputTokens}
            onChange={(e) => setNumber("averageInputTokens", e.target.value)}
            aria-describedby={`${idPrefix}-tokens-help`}
          />
          {fieldError("averageInputTokens")}
        </div>

        <div>
          <label htmlFor={`${idPrefix}-output-tokens`} className="mb-1 block text-sm font-medium">
            {fieldLabel("averageOutputTokens", "Avg output tokens / request")}
          </label>
          <input
            id={`${idPrefix}-output-tokens`}
            type="number"
            min={0}
            inputMode="numeric"
            className={fieldClass("averageOutputTokens")}
            aria-invalid={Boolean(fieldErrors?.averageOutputTokens)}
            value={line.averageOutputTokens}
            onChange={(e) => setNumber("averageOutputTokens", e.target.value)}
            aria-describedby={`${idPrefix}-tokens-help`}
          />
          {fieldError("averageOutputTokens")}
          <p id={`${idPrefix}-tokens-help`} className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Per request. Check your usage console or estimate prompt + reply length.
          </p>
        </div>

        <div>
          <label htmlFor={`${idPrefix}-quality`} className="mb-1 block text-sm font-medium">
            {fieldLabel("qualityRequirement", "Quality requirement")}
          </label>
          <select
            id={`${idPrefix}-quality`}
            className={fieldClass("qualityRequirement")}
            aria-invalid={Boolean(fieldErrors?.qualityRequirement)}
            value={line.qualityRequirement}
            onChange={(e) =>
              update({
                qualityRequirement: e.target.value as WorkloadLine["qualityRequirement"],
              })
            }
          >
            {QUALITY_REQUIREMENTS.map((quality) => (
              <option key={quality} value={quality}>
                {QUALITY_LABELS[quality]}
              </option>
            ))}
          </select>
          {fieldError("qualityRequirement")}
        </div>

        <div className="sm:col-span-2">
          <button
            type="button"
            aria-expanded={effectiveAdvancedOpen}
            aria-controls={`${idPrefix}-advanced`}
            onClick={() => setAdvancedOpen((open) => !open)}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-medium text-emerald-300 transition hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            Caching &amp; batch shares
            <span
              aria-hidden="true"
              className={`inline-block transition-transform ${effectiveAdvancedOpen ? "rotate-180" : ""}`}
            >
              ▾
            </span>
          </button>
        </div>

        <div id={`${idPrefix}-advanced`} hidden={!effectiveAdvancedOpen} className="grid grid-cols-2 gap-3 sm:col-span-2">
          <div>
            <label htmlFor={`${idPrefix}-repeated`} className="mb-1 block text-sm font-medium">
              {fieldLabel("repeatedPrefixShare", "Repeated prefix (%)")}
            </label>
            <input
              id={`${idPrefix}-repeated`}
              type="number"
              min={0}
              max={100}
              inputMode="numeric"
              className={fieldClass("repeatedPrefixShare")}
              aria-invalid={Boolean(fieldErrors?.repeatedPrefixShare)}
              value={Math.round(line.repeatedPrefixShare * 100)}
              onChange={(e) => setShare("repeatedPrefixShare", e.target.value)}
              aria-describedby={`${idPrefix}-shares-help`}
            />
            {fieldError("repeatedPrefixShare")}
          </div>
          <div>
            <label htmlFor={`${idPrefix}-batch`} className="mb-1 block text-sm font-medium">
              {fieldLabel("batchEligibleShare", "Can wait 24h (%)")}
            </label>
            <input
              id={`${idPrefix}-batch`}
              type="number"
              min={0}
              max={100}
              inputMode="numeric"
              className={fieldClass("batchEligibleShare")}
              aria-invalid={Boolean(fieldErrors?.batchEligibleShare)}
              value={Math.round(line.batchEligibleShare * 100)}
              onChange={(e) => setShare("batchEligibleShare", e.target.value)}
              aria-describedby={`${idPrefix}-shares-help`}
            />
            {fieldError("batchEligibleShare")}
          </div>
          <p id={`${idPrefix}-shares-help`} className="col-span-2 text-xs text-zinc-600 dark:text-zinc-400">
            Repeated prefix = shared system prompt/context in input. Can wait = share of requests that can run as batch (up to 24h).
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onDuplicate}
          disabled={!canDuplicate}
          className="rounded-md border border-zinc-300 px-3.5 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-600 dark:text-zinc-100 dark:hover:bg-zinc-800"
          aria-label={`Duplicate ${lineLabel}`}
        >
          Duplicate line
        </button>
        <button
          type="button"
          onClick={onRemove}
          disabled={!canRemove}
          className="rounded-md border border-red-300 px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950"
          aria-label={`Remove ${lineLabel}`}
        >
          Remove line
        </button>
      </div>
      </div>
    </fieldset>
  );
}
