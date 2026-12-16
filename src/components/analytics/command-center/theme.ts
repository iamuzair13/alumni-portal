/** Light/dark tokens aligned with analytics v2 and admin shell */

export const ccPage =
  "bg-gray-50/80 text-gray-900 selection:bg-accent-500/20 dark:bg-gray-950 dark:text-gray-100 dark:selection:bg-accent-500/30";

/** Section wrappers are deliberately transparent — the page reads as one
    ledger sheet; hierarchy comes from ruled headers, not nested boxes. */
export const ccSection = {
  alumni: "",
  perks: "",
  system: "",
  admins: "",
} as const;

export const ccCard =
  "rounded border border-gray-200/90 bg-white dark:border-gray-800 dark:bg-gray-900/70";

export const ccCardTitle = "text-xs font-semibold text-gray-600 dark:text-gray-400";

export const ccCardValue = "font-semibold tabular-nums text-gray-900 dark:text-gray-100";

export const ccCardValueLg = `${ccCardValue} text-lg`;

export const ccCardValueMd = `${ccCardValue} text-sm`;

export const ccCardValueSm = `${ccCardValue} text-xs`;

export const ccCardSub = "text-[11px] text-gray-500 dark:text-gray-400";

export const ccHeaderBorder = "border-b border-gray-200 dark:border-gray-800";

export const ccSelect =
  "rounded border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:focus:border-accent-400 dark:focus:ring-accent-400/30";

export const ccHeaderShell =
  "rounded border border-gray-200/80 bg-white/80 p-2.5 backdrop-blur-md dark:border-gray-800/80 dark:bg-gray-900/60";

export const ccFilterLabel =
  "text-[11px] font-medium text-gray-500 dark:text-gray-400";

export const ccDateInput =
  "rounded border border-gray-200 bg-white px-2 py-1.5 text-xs font-medium text-gray-700 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:[color-scheme:dark] dark:focus:border-accent-400 dark:focus:ring-accent-400/30";

export const ccPresetChip =
  "rounded border border-gray-200 bg-gray-50 px-2 py-0.5 text-[11px] font-medium text-gray-600 transition-colors hover:border-accent-300 hover:bg-accent-50 hover:text-accent-700 dark:border-gray-700 dark:bg-gray-800/80 dark:text-gray-300 dark:hover:border-accent-400/40 dark:hover:bg-accent-400/10 dark:hover:text-accent-300";

export const ccPresetChipActive =
  "border-accent-300 bg-accent-50 text-accent-700 ring-1 ring-accent-200 dark:border-accent-400/40 dark:bg-accent-500/15 dark:text-accent-300 dark:ring-accent-400/30";

export const ccTabActive =
  "border-accent-500 text-accent-700 dark:border-accent-400 dark:text-accent-300";

export const ccTabInactive =
  "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-800 dark:text-gray-500 dark:hover:border-gray-600 dark:hover:text-gray-200";

export const ccDrawerBackdrop = "bg-gray-900/50 dark:bg-gray-950/70";

export const ccDrawerPanel =
  "border-gray-200 bg-white dark:border-gray-700/60 dark:bg-gray-900";

export const ccDrawerHeader = "border-gray-200 dark:border-gray-700/60";

export const ccDrawerTitle =
  "font-display text-lg font-semibold tracking-tight text-gray-900 dark:text-gray-100";

/** @deprecated Sections are flat now — kept for API compatibility. */
export const ccPerksSubsection = "mt-5";

/** Ledger index tick that precedes each section title. */
export const ccSectionTick = {
  emerald: "bg-emerald-500/70 dark:bg-emerald-400/60",
  violet: "bg-violet-500/70 dark:bg-violet-400/60",
  amber: "bg-amber-500/70 dark:bg-amber-400/60",
} as const;

export const ccCardPremium =
  "rounded antialiased transition-colors duration-200 ease-out";

export const ccAccent = {
  emerald: {
    icon: "text-emerald-600 dark:text-emerald-400",
    ring: "ring-emerald-500/20",
    cardDefault:
      "border-l-2 border-l-emerald-500/70",
    cardPremium:
      "border border-gray-200/90 border-l-2 border-l-emerald-500/70 bg-white dark:border-gray-800 dark:border-l-emerald-500/60 dark:bg-gray-900/70",
    iconBg:
      "bg-emerald-50 dark:bg-emerald-500/12",
    chartDivider: "border-gray-100 dark:border-gray-800",
  },
  violet: {
    icon: "text-violet-600 dark:text-violet-400",
    ring: "ring-violet-500/20",
    cardDefault:
      "border-l-2 border-l-violet-500/70",
    cardPremium:
      "border border-gray-200/90 border-l-2 border-l-violet-500/70 bg-white dark:border-gray-800 dark:border-l-violet-500/60 dark:bg-gray-900/70",
    iconBg:
      "bg-violet-50 dark:bg-violet-500/12",
    chartDivider: "border-gray-100 dark:border-gray-800",
  },
  amber: {
    icon: "text-amber-600 dark:text-amber-400",
    ring: "ring-amber-500/20",
    cardDefault:
      "border-l-2 border-l-amber-500/70",
    cardPremium:
      "border border-gray-200/90 border-l-2 border-l-amber-500/70 bg-white dark:border-gray-800 dark:border-l-amber-500/60 dark:bg-gray-900/70",
    iconBg:
      "bg-amber-50 dark:bg-amber-500/12",
    chartDivider: "border-gray-100 dark:border-gray-800",
  },
} as const;
