"use client";

import React from "react";
import { KPI_COLOR_HEX } from "@/components/analytics/v2/charts/chartColors";
import { CardColumns } from "./CardColumns";

const TIER_META = [
  { tier: "A+", color: KPI_COLOR_HEX.violet },
  { tier: "A", color: KPI_COLOR_HEX.sky },
  { tier: "B", color: KPI_COLOR_HEX.orange },
  { tier: "C", color: KPI_COLOR_HEX.slate },
  { tier: "D", color: KPI_COLOR_HEX.rose },
] as const;

export function CategoriesCardChart({
  rows,
  total,
}: {
  rows: Array<{ tier: string; count: number }>;
  total: number;
}) {
  const bars = TIER_META.map(({ tier, color }) => ({
    label: tier,
    value: rows.find((r) => r.tier === tier)?.count ?? 0,
    color,
  }));

  return (
    <CardColumns
      bars={bars}
      total={total}
      emptyMessage="No category data"
    />
  );
}
