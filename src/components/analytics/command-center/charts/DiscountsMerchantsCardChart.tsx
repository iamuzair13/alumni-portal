"use client";

import React from "react";
import { CardColumns } from "./CardColumns";
import { colorAt } from "@/components/analytics/v2/charts/chartColors";

export function DiscountsMerchantsCardChart({
  categories,
  total,
  activeMerchants = 0,
  merchantCount = 0,
}: {
  categories: Array<{ key: string; label: string; value: number }>;
  total: number;
  activeMerchants?: number;
  merchantCount?: number;
}) {
  const categoryBars = categories
    .filter((c) => c.value > 0)
    .map((c, i) => ({
      label: c.label.length <= 6 ? c.label : c.label.slice(0, 5),
      fullLabel: c.label,
      value: c.value,
      color: colorAt(i),
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  const categoryTotal = categories.reduce((s, c) => s + c.value, 0);

  // Categories unpopulated → fall back to merchant status split
  const bars =
    categoryBars.length > 0
      ? categoryBars
      : [
          { label: "Active", value: activeMerchants, color: "#8b5cf6" },
          {
            label: "Expired",
            value: Math.max(0, merchantCount - activeMerchants),
            color: "#c4b5fd",
          },
        ];

  return (
    <CardColumns
      bars={bars}
      total={categoryBars.length > 0 ? categoryTotal || total : merchantCount}
      emptyHeight={100}
      emptyMessage="No discount data"
    />
  );
}
