"use client";

import React from "react";
import { CardColumns } from "./CardColumns";
import { colorAt } from "@/components/analytics/v2/charts/chartColors";

// Stable colors for the Pakistan provinces / buckets we already know.
// Any new region returned by the data will fall back to the shared palette.
const REGION_COLOR_MAP: Record<string, string> = {
  Punjab: "#10b981",
  Islamabad: "#14b8a6",
  KPK: "#0ea5e9",
  Sindh: "#6366f1",
  AJK: "#8b5cf6",
  GB: "#64748b",
  Balochistan: "#f59e0b",
  Overseas: "#3b82f6",
  "Not Assigned": "#94a3b8",
  Other: "#94a3b8",
  Others: "#94a3b8",
  NULL: "#94a3b8",
};

// Compact axis labels — full names live on tooltips.
const REGION_SHORT_MAP: Record<string, string> = {
  Punjab: "Pjb",
  Islamabad: "Isb",
  KPK: "KPK",
  Sindh: "Sdh",
  AJK: "AJK",
  GB: "GB",
  Balochistan: "Bal",
  Overseas: "Ovs",
  "Not Assigned": "N/A",
  Other: "Oth",
  Others: "Oth",
};

export function LocationCardChart({
  rows,
  total,
  maxItems = 5,
}: {
  rows: Array<{ region: string; count: number }>;
  total: number;
  maxItems?: number;
}) {
  const bars = rows
    .map((r, i) => ({
      label:
        REGION_SHORT_MAP[r.region] ??
        (r.region.length <= 4 ? r.region : r.region.slice(0, 4)),
      fullLabel: r.region,
      value: r.count,
      color: REGION_COLOR_MAP[r.region] ?? colorAt(i),
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, maxItems);

  return (
    <CardColumns
      bars={bars}
      total={total}
      emptyMessage="No location data"
    />
  );
}
