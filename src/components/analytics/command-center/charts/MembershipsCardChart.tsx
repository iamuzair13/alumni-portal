"use client";

import React from "react";
import { CardColumns } from "./CardColumns";

const FACILITY_META = [
  { key: "gym",      label: "Gym",      color: "#1c8353" },
  { key: "pool",     label: "Pool",     color: "#0ea5e9" },
  { key: "qalander", label: "Qalandars", color: "#f59e0b" },
] as const;

const APPLIED_COLOR = "#cbd5e1";

export function MembershipsCardChart({
  gymApproved,
  gymApplied,
  poolApproved,
  poolApplied,
  qalanderApproved,
  qalanderApplied,
}: {
  gymApproved: number;
  gymApplied: number;
  poolApproved: number;
  poolApplied: number;
  qalanderApproved: number;
  qalanderApplied: number;
}) {
  const appliedByKey = {
    gym: gymApplied,
    pool: poolApplied,
    qalander: qalanderApplied,
  } as const;
  const approvedByKey = {
    gym: gymApproved,
    pool: poolApproved,
    qalander: qalanderApproved,
  } as const;

  const totalApplied = gymApplied + poolApplied + qalanderApplied;

  const bars = FACILITY_META.map(({ key, label, color }) => ({
    label,
    value: approvedByKey[key],
    color,
    secondary: { value: appliedByKey[key], color: APPLIED_COLOR },
  }));

  return (
    <CardColumns
      bars={bars}
      total={totalApplied}
      emptyMessage="No applications received yet"
      legend={[
        { label: "Approved", color: "#475569" },
        { label: "Applied", color: APPLIED_COLOR },
      ]}
    />
  );
}
