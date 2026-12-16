"use client";

import React from "react";
import { motion } from "motion/react";
import { CHART } from "../animation/config";
import { useReducedMotion } from "../animation/useReducedMotion";
import { ChartEmpty } from "./ChartEmpty";

export type CardColumnDatum = {
  /** Short axis label rendered under the baseline */
  label: string;
  /** Full name shown in the tooltip (falls back to `label`) */
  fullLabel?: string;
  value: number;
  color: string;
  /** Optional paired column (e.g. applied next to approved) */
  secondary?: { value: number; color: string };
};

export type CardColumnsLegend = Array<{ label: string; color: string }>;

function MiniBar({
  value,
  maxBar,
  color,
  index,
  reduced,
  className = "",
}: {
  value: number;
  maxBar: number;
  color: string;
  index: number;
  reduced: boolean;
  className?: string;
}) {
  const height = value === 0 ? 0 : Math.max(7, (value / maxBar) * 100);
  const stagger = index * (CHART.progress.staggerMs / 1000);
  return (
    <motion.div
      initial={{ height: reduced ? `${height}%` : 0 }}
      animate={{ height: `${height}%` }}
      transition={{
        delay: reduced ? 0 : stagger,
        duration: reduced ? 0 : CHART.progress.duration,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={`w-full rounded-t-[3px] ${className}`}
      style={{ background: `linear-gradient(180deg, ${color}, ${color}cc)` }}
    />
  );
}

function Column({
  bar,
  maxBar,
  isLeader,
  index,
  reduced,
  pct,
}: {
  bar: CardColumnDatum;
  maxBar: number;
  isLeader: boolean;
  index: number;
  reduced: boolean;
  pct: number;
}) {
  const secondaryText = bar.secondary
    ? ` · ${bar.secondary.value.toLocaleString()}`
    : "";
  const ratePct =
    bar.secondary && bar.secondary.value > 0
      ? Math.round((bar.value / bar.secondary.value) * 100)
      : null;
  const statText = bar.secondary
    ? ratePct != null
      ? `${ratePct}% rate`
      : "no applications"
    : `${pct}%`;
  const pctText = bar.secondary ? (ratePct != null ? `${ratePct}%` : "—") : `${pct}%`;

  return (
    <div
      className="flex h-full min-h-0 min-w-0 flex-1 flex-col items-center justify-end"
      title={`${bar.fullLabel ?? bar.label}: ${bar.value.toLocaleString()}${secondaryText} — ${statText}`}
    >
      <div className="mb-1 flex shrink-0 flex-col items-center gap-0.5 leading-none">
        {bar.secondary ? (
          <div className="flex w-full items-end justify-center gap-1.5">
            <span className="text-[10px] font-semibold tabular-nums leading-none text-gray-500 dark:text-gray-400">
              {bar.value.toLocaleString()}
            </span>
            <span className="text-[10px] font-semibold tabular-nums leading-none text-gray-400 dark:text-gray-500">
              {bar.secondary.value.toLocaleString()}
            </span>
          </div>
        ) : (
          <span
            className={`shrink-0 text-[10px] font-semibold tabular-nums leading-none ${
              isLeader && bar.value > 0
                ? "text-gray-900 dark:text-gray-100"
                : "text-gray-500 dark:text-gray-400"
            }`}
          >
            {bar.value.toLocaleString()}
          </span>
        )}
        <span className="text-[8px] font-medium tabular-nums leading-none text-gray-400 dark:text-gray-500">
          {pctText}
        </span>
      </div>

      <div className="flex min-h-0 w-full flex-1 items-end justify-center gap-1">
        <div className="flex h-full w-full max-w-[1.6rem] items-end">
          <MiniBar
            value={bar.value}
            maxBar={maxBar}
            color={bar.color}
            index={index}
            reduced={reduced}
          />
        </div>
        {bar.secondary ? (
          <div className="flex h-full w-full max-w-[1.1rem] items-end">
            <MiniBar
              value={bar.secondary.value}
              maxBar={maxBar}
              color={bar.secondary.color}
              index={index + 0.5}
              reduced={reduced}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Shared card-level column chart: value labels, baseline hairline, axis
 * labels. One visual language for every bespoke card chart. Supports an
 * optional paired (secondary) column per category for applied-vs-approved
 * style data, and an optional legend row.
 */
export function CardColumns({
  bars,
  total,
  emptyHeight = 88,
  emptyMessage = "No data",
  legend,
}: {
  bars: CardColumnDatum[];
  total: number;
  emptyHeight?: number;
  emptyMessage?: string;
  legend?: CardColumnsLegend;
}) {
  const reduced = useReducedMotion();

  const allZero = bars.every((b) => b.value === 0 && !b.secondary?.value);
  if (bars.length === 0 || (total === 0 && allZero)) {
    return <ChartEmpty height={emptyHeight} message={emptyMessage} />;
  }

  const maxBar = Math.max(
    ...bars.flatMap((b) => [b.value, b.secondary?.value ?? 0]),
    1,
  );
  const topBar = [...bars].sort((a, b) => b.value - a.value)[0];

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div
        role="img"
        aria-label="Column chart"
        className="flex min-h-0 flex-1 items-end gap-1.5 border-b border-gray-200 dark:border-gray-700"
      >
        {bars.map((bar, i) => (
          <Column
            key={bar.label}
            bar={bar}
            maxBar={maxBar}
            isLeader={topBar?.label === bar.label}
            index={i}
            reduced={reduced}
            pct={total > 0 ? Math.round((bar.value / total) * 100) : 0}
          />
        ))}
      </div>
      <div className="flex gap-1.5 pt-1">
        {bars.map((bar) => {
          const isLeader = topBar?.label === bar.label && bar.value > 0;
          return (
            <span
              key={bar.label}
              className={`min-w-0 flex-1 truncate text-center text-[9px] font-semibold leading-none ${
                isLeader ? "text-gray-800 dark:text-gray-200" : "text-gray-500 dark:text-gray-400"
              }`}
            >
              {bar.label}
            </span>
          );
        })}
      </div>
      {legend?.length ? (
        <div className="flex items-center justify-center gap-3 pt-1.5">
          {legend.map((l) => (
            <span key={l.label} className="flex items-center gap-1">
              <span
                className="h-1.5 w-1.5 rounded-[1px]"
                style={{ backgroundColor: l.color }}
                aria-hidden
              />
              <span className="text-[9px] font-medium text-gray-500 dark:text-gray-400">
                {l.label}
              </span>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
