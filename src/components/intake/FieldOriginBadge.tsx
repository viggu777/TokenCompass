import type { FieldOrigin } from "@/lib/domain/types";

const LABELS: Record<FieldOrigin, string> = {
  explicit: "Explicit",
  inferred: "Inferred",
  missing: "Missing",
};

const STYLES: Record<FieldOrigin, string> = {
  explicit:
    "border-emerald-700/40 bg-emerald-50 text-emerald-800 dark:border-emerald-400/40 dark:bg-emerald-950 dark:text-emerald-300",
  inferred:
    "border-amber-700/40 bg-amber-50 text-amber-800 dark:border-amber-400/40 dark:bg-amber-950 dark:text-amber-300",
  missing:
    "border-red-700/40 bg-red-50 text-red-800 dark:border-red-400/40 dark:bg-red-950 dark:text-red-300",
};

/** Provenance label for an AI-extracted field. Never relies on colour alone. */
export function FieldOriginBadge({ origin }: { origin: FieldOrigin }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${STYLES[origin]}`}
    >
      {LABELS[origin]}
    </span>
  );
}
