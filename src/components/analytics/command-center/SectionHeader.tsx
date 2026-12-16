"use client";

import React from "react";
import { ccAccent, ccSectionTick } from "./theme";

/**
 * Ledger-style section heading: serif chapter title, accent index tick,
 * hairline rule, and an optional item count — structural, not decorative.
 */
export function SectionHeader({
  title,
  accent,
  count,
  className = "",
}: {
  title: string;
  accent: keyof typeof ccAccent;
  count?: number;
  className?: string;
}) {
  return (
    <div className={`mb-3 flex items-baseline gap-2.5 ${className}`}>
      <span
        aria-hidden
        className={`h-2 w-2 shrink-0 translate-y-[-1px] rounded-[2px] ${ccSectionTick[accent]}`}
      />
      <h2 className="font-display text-[15px] font-semibold tracking-tight text-gray-900 dark:text-gray-100">
        {title}
      </h2>
      <span aria-hidden className="h-px flex-1 translate-y-[-3px] bg-gray-200 dark:bg-gray-800" />
      {count != null ? (
        <span className="text-[11px] tabular-nums text-gray-400 dark:text-gray-500">
          {count} {count === 1 ? "metric" : "metrics"}
        </span>
      ) : null}
    </div>
  );
}
