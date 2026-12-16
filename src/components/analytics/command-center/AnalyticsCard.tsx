"use client";

import React from "react";
import { Maximize2, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { AnimatedCard } from "./animation/AnimatedCard";
import { AnimatedNumber } from "./animation/AnimatedNumber";
import { EmptyStateIdle } from "./animation/EmptyStateIdle";
import {
  ccAccent,
  ccCard,
  ccCardPremium,
  ccCardSub,
  ccCardTitle,
  ccCardValueLg,
  ccCardValueSm,
} from "./theme";

export type MasonrySize = "sm" | "md" | "lg" | "full";

const chartHeights: Record<MasonrySize, string> = {
  sm: "h-[88px]",
  md: "h-[120px]",
  lg: "h-[148px]",
  full: "h-[112px]",
};

const masonrySpan: Record<MasonrySize, string> = {
  sm: "",
  md: "",
  lg: "",
  full: "[column-span:all]",
};

export type AnalyticsCardProps = {
  id: string;
  title: string;
  icon: LucideIcon;
  accent: keyof typeof ccAccent;
  primaryValue: number | string;
  secondaryLabel?: string;
  pct?: { value: number; label: string } | null;
  trend?: { value: string; positive: boolean };
  chart?: React.ReactNode;
  chartFill?: boolean;
  colSpan?: string;
  masonrySize?: MasonrySize;
  delay?: number;
  compact?: boolean;
  variant?: "default" | "premium";
  emptyIdle?: boolean;
  onExpand: (id: string) => void;
};

function PctChip({
  pct,
  styles,
}: {
  pct: { value: number; label: string };
  styles: { iconBg: string; icon: string };
}) {
  return (
    <span
      title={`${pct.value}% ${pct.label}`}
      className={`inline-flex shrink-0 items-baseline gap-1 rounded-[3px] px-1.5 py-0.5 text-[10px] tabular-nums ${styles.iconBg} ${styles.icon}`}
    >
      <span className="font-semibold">{pct.value}%</span>
      <span className="font-normal opacity-75">{pct.label}</span>
    </span>
  );
}

function ValueDisplay({
  primaryValue,
  valueClass,
  emptyIdle,
}: {
  primaryValue: number | string;
  valueClass: string;
  emptyIdle?: boolean;
}) {
  if (typeof primaryValue === "number") {
    if (emptyIdle && primaryValue === 0) {
      return (
        <EmptyStateIdle className={valueClass}>
          <AnimatedNumber value={0} />
        </EmptyStateIdle>
      );
    }
    return <AnimatedNumber value={primaryValue} className={valueClass} />;
  }
  return <span className={`tabular-nums ${valueClass}`}>{primaryValue}</span>;
}

export function AnalyticsCard({
  id,
  title,
  icon: Icon,
  accent,
  primaryValue,
  secondaryLabel,
  pct,
  trend,
  chart,
  masonrySize = "md",
  delay = 0,
  compact = false,
  variant = "default",
  emptyIdle = false,
  onExpand,
}: AnalyticsCardProps) {
  const styles = ccAccent[accent];
  const size = compact ? "sm" : masonrySize;
  const isPremium = variant === "premium" && !compact;

  if (isPremium) {
    return (
      <AnimatedCard
        delay={delay}
        onClick={() => onExpand(id)}
        aria-label={`Open ${title} details`}
        className={`group flex h-full w-full cursor-pointer flex-col overflow-hidden text-left transition-colors hover:bg-gray-50/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/50 focus-visible:ring-offset-1 dark:hover:bg-white/[0.03] dark:focus-visible:ring-offset-gray-900 ${ccCardPremium} ${styles.cardPremium} ${masonrySpan[size]} p-3`}
      >
        <div className="mb-1 flex shrink-0 items-center gap-2">
          <div
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${styles.iconBg} ${styles.icon}`}
          >
            <Icon className="h-3.5 w-3.5" />
          </div>
          <span className={`min-w-0 flex-1 truncate ${ccCardTitle}`}>{title}</span>
          <ValueDisplay primaryValue={primaryValue} valueClass={`shrink-0 ${ccCardValueLg}`} emptyIdle={emptyIdle} />
          {pct ? <PctChip pct={pct} styles={styles} /> : null}
          {trend ? (
            <span
              className={`inline-flex shrink-0 items-center gap-0.5 text-[10px] font-medium ${
                trend.positive ? "text-success-600 dark:text-success-400" : "text-error-600 dark:text-error-400"
              }`}
            >
              {trend.positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {trend.value}
            </span>
          ) : null}
          <Maximize2 className="h-3 w-3 shrink-0 text-gray-400 opacity-0 transition-opacity duration-200 group-hover:opacity-100 dark:text-gray-500" aria-hidden />
        </div>

        {secondaryLabel ? (
          <p className={`mb-1 line-clamp-1 shrink-0 text-[10px] ${ccCardSub}`}>
            {secondaryLabel}
          </p>
        ) : null}

        {chart ? (
          <div
            aria-hidden="true"
            className={`pointer-events-none min-w-0 overflow-hidden border-t pt-1.5 ${styles.chartDivider} ${chartHeights[size]}`}
          >
            {chart}
          </div>
        ) : null}
      </AnimatedCard>
    );
  }

  const valueClass = compact ? ccCardValueSm : ccCardValueLg;

  return (
    <AnimatedCard
      delay={delay}
      onClick={() => onExpand(id)}
      aria-label={`Open ${title} details`}
      className={`group flex h-full w-full cursor-pointer flex-col overflow-hidden text-left transition-colors hover:bg-gray-50/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/50 focus-visible:ring-offset-1 dark:hover:bg-white/[0.03] dark:focus-visible:ring-offset-gray-900 ${ccCard} ${styles.cardDefault} ${masonrySpan[size]} ${compact ? "p-2" : "p-2.5"}`}
    >
      <div className="mb-1 flex shrink-0 items-center gap-2">
        <div
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${styles.iconBg} ${styles.icon}`}
          aria-hidden
        >
          <Icon className="h-3 w-3" />
        </div>
        <span className={`min-w-0 flex-1 truncate ${ccCardTitle}`}>{title}</span>
        <ValueDisplay primaryValue={primaryValue} valueClass={`shrink-0  ${valueClass}`} emptyIdle={emptyIdle} />
        {pct ? <PctChip pct={pct} styles={styles} /> : null}
        {trend ? (
          <span
            className={`inline-flex shrink-0 items-center gap-0.5 text-[10px]  font-medium  ${
              trend.positive ? "text-success-600 dark:text-success-400" : "text-error-600 dark:text-error-400"
            }`}
          >
            {trend.positive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {trend.value}
          </span>
        ) : null}
        <Maximize2 className="h-3 w-3 shrink-0 text-gray-400 opacity-0 transition-opacity group-hover:opacity-100 dark:text-gray-500" aria-hidden />
      </div>

      {secondaryLabel ? (
        <p className={`mb-1 line-clamp-1 shrink-0 text-[10px]  ${ccCardSub}`}>{secondaryLabel}</p>
      ) : null}

      {chart ? (
        <div
          aria-hidden="true"
          className={`pointer-events-none min-w-0 overflow-hidden border-t pt-1.5  ${styles.chartDivider} ${chartHeights[size]}`}
        >
          {chart}
        </div>
      ) : null}
    </AnimatedCard>
  );
}
