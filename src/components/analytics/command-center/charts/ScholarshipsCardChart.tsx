"use client";

import React from "react";
import { CardColumns } from "./CardColumns";

export type ScholarshipCardRow = {
  type: string;
  short: string;
  applied: number;
  approved: number;
  color: string;
};

const APPLIED_COLOR = "#cbd5e1";

export function ScholarshipsCardChart({
  rows,
  total,
}: {
  rows: ScholarshipCardRow[];
  total: number;
}) {
  const activeRows = rows.filter((r) => r.applied > 0 || r.approved > 0);

  const bars = activeRows.length
    ? activeRows.map((r) => ({
        label: r.short || r.type,
        fullLabel: r.type,
        value: r.approved,
        color: r.color,
        secondary: { value: r.applied, color: APPLIED_COLOR },
      }))
    : [
        {
          label: "All",
          value: total,
          color: "#6366f1",
          secondary: undefined,
        },
      ];

  return (
    <CardColumns
      bars={bars}
      total={total}
      emptyHeight={96}
      emptyMessage="No scholarship data"
      legend={[
        { label: "Approved", color: "#475569" },
        { label: "Applied", color: APPLIED_COLOR },
      ]}
    />
  );
}
