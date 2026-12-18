"use client";

import { useEffect, useState } from "react";

/**
 * Counts a USD value up to its target on mount (ease-out, ~900ms).
 * Server-renders the final value, so no-JS and reduced-motion users
 * simply see the number. Formatting is internal (USD) because function
 * props cannot cross the server/client boundary.
 */
export function AnimatedNumber({
  value,
  decimals = 0,
  durationMs = 900,
  className = "",
}: {
  value: number;
  decimals?: number;
  durationMs?: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(value * eased);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, durationMs]);

  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(display);

  return <span className={`tabular-nums ${className}`}>{formatted}</span>;
}
