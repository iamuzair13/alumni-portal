"use client";

import React from "react";
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartEmpty } from "./ChartEmpty";

const UOL_COLOR = "#6366F1";
const OTHER_COLOR = "#14B8A6";

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}k`;
  return n.toLocaleString();
}

export function CareerCardChart({
  total,
  uol,
  other,
  quarter = 0,
  ytd = 0,
  companyRows = [],
}: {
  total: number;
  uol: number;
  other: number;
  quarter?: number;
  ytd?: number;
  companyRows?: Array<{ company: string; total: number }>;
}) {
  if (total === 0 && uol === 0 && other === 0) {
    return <ChartEmpty height={96} variant="premium" message="No jobs posted yet" />;
  }

  const topCompany = [...companyRows]
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total)[0];

  const denom = Math.max(uol + other, 1);

  const chartData = [
    { label: "UOL", value: uol, pct: Math.round((uol / denom) * 100), color: UOL_COLOR },
    { label: "Other", value: other, pct: Math.round((other / denom) * 100), color: OTHER_COLOR },
  ].map((d) => ({ ...d, display: `${formatCompact(d.value)} · ${d.pct}%` }));

  return (
    <div className="flex h-full min-h-0 w-full flex-col gap-2">
      {/* Vertical bar chart — UOL vs Other */}
      <div className="w-full" style={{ height: 100 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 18, right: 6, bottom: 0, left: 6 }}
            barCategoryGap="30%"
            maxBarSize={36}
          >
            <defs>
              <linearGradient id="jobs-uol-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#818CF8" />
                <stop offset="100%" stopColor="#6366F1" />
              </linearGradient>
              <linearGradient id="jobs-other-grad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2DD4BF" />
                <stop offset="100%" stopColor="#14B8A6" />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="label"
              tick={{ fontSize: 10, fill: "#64748B" }}
              axisLine={false}
              tickLine={false}
              interval={0}
            />
            <YAxis hide />
            <Tooltip
              cursor={{ fill: "rgba(99,102,241,0.06)" }}
              contentStyle={{
                fontSize: 11,
                borderRadius: 8,
                border: "1px solid #E2E8F0",
                background: "#fff",
              }}
              formatter={(value: number, name: string, entry: { payload?: { pct?: number } }) => [
                `${value.toLocaleString()} jobs (${entry?.payload?.pct ?? 0}%)`,
                name,
              ]}
            />
            <Bar dataKey="value" radius={[4, 4, 0, 0]} isAnimationActive>
              {chartData.map((entry, i) => (
                <Cell
                  key={entry.label}
                  fill={i === 0 ? "url(#jobs-uol-grad)" : "url(#jobs-other-grad)"}
                />
              ))}
              <LabelList
                dataKey="display"
                position="top"
                style={{ fontSize: 9, fontWeight: 700, fill: "#334155" }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Period stats + top employer — different information than the chart */}
      <div className="grid grid-cols-3 divide-x divide-gray-100 border-t border-gray-100 pt-2 dark:divide-gray-800 dark:border-gray-800">
        <div className="px-1">
          <p className="text-[9px] font-medium text-gray-400 dark:text-gray-500">This quarter</p>
          <p className="text-xs font-bold tabular-nums text-gray-900 dark:text-white">
            {quarter.toLocaleString()}
          </p>
        </div>
        <div className="px-2">
          <p className="text-[9px] font-medium text-gray-400 dark:text-gray-500">Year to date</p>
          <p className="text-xs font-bold tabular-nums text-gray-900 dark:text-white">
            {ytd.toLocaleString()}
          </p>
        </div>
        <div className="min-w-0 px-2">
          <p className="text-[9px] font-medium text-gray-400 dark:text-gray-500">Top employer</p>
          <p
            className="truncate text-xs font-bold text-gray-900 dark:text-white"
            title={topCompany ? `${topCompany.company} — ${topCompany.total.toLocaleString()} jobs` : undefined}
          >
            {topCompany ? topCompany.company : "—"}
          </p>
        </div>
      </div>
    </div>
  );
}
