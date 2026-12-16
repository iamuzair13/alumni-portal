"use client";

import React from "react";
import { KPI_COLOR_HEX } from "@/components/analytics/v2/charts/chartColors";
import { CardColumns } from "./CardColumns";

const OCCUPATION_META = [
  { status: "Employed", short: "Emp", color: KPI_COLOR_HEX.emerald },
  { status: "Self-employed", short: "Self", color: KPI_COLOR_HEX.sky },
  { status: "Unemployed (searching)", short: "UE(s)", color: KPI_COLOR_HEX.amber },
  { status: "Unemployed (by choice)", short: "UE(c)", color: KPI_COLOR_HEX.orange },
  { status: "Pursuing higher education", short: "HiEd", color: KPI_COLOR_HEX.slate },
] as const;

export function OccupationCardChart({
  rows,
  total,
}: {
  rows: Array<{ status: string; count: number }>;
  total: number;
}) {
  const bars = OCCUPATION_META.map(({ status, short, color }) => ({
    label: short,
    fullLabel: status,
    value: rows.find((r) => r.status === status)?.count ?? 0,
    color,
  }));

  return (
    <CardColumns
      bars={bars}
      total={total}
      emptyMessage="No occupation data"
    />
  );
}
