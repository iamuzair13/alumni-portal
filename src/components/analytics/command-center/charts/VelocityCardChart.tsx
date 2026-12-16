"use client";

import React from "react";
import { CardColumns } from "./CardColumns";

export function VelocityCardChart({
  rows,
  total,
}: {
  rows: Array<{ label: string; short: string; count: number; color: string }>;
  total: number;
}) {
  const bars = rows.map((r) => ({
    label: r.short,
    fullLabel: r.label,
    value: r.count,
    color: r.color,
  }));

  return (
    <CardColumns
      bars={bars}
      total={total}
      emptyMessage="No transition timing data"
    />
  );
}
