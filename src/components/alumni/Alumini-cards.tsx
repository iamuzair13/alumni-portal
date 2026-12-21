"use client";
import React, { useState, useMemo, useEffect } from "react";
import ComponentCard from "@/components/common/ComponentCard";
import { LockIcon, EyeIcon, CheckLineIcon, BoltIcon, TimeIcon, GroupIcon, FileIcon, AlertIcon, BoxIconLine } from "@/icons";
import { AlumniDataTable } from "./AlumniCard";
import { useCardApplicants, useCardCounts, type CardStatusFilter, type CardApplicant, type OverdueType } from "@/app/queries/fetch-card-applicants";
import { useUpdateApplicantStatus } from "@/app/queries/fetch-card-applicants";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { 
  type CardStatus,
  type DbCardStatus,
  CARD_STATUS_CONFIG, 
  mapDbStatusToUI, 
  getStatusLabel 
} from "@/lib/card-status-config";

/**
 * AlumniCards — Enhanced Professional UI
 * Responsive card-based listing with animated tabs, real-time counters,
 * and polished interaction states.
 */

type AlumniCardItem = {
  alumniid?: number;
  id: string;
  name: string;
  email?: string;
  program: string;
  campus: string;
  faculty: string;
  passingYear: number;
  workCountry: string;
  status: CardStatus;
  createdAt: string;
  registrationno?: string | null;
  cardaddress?: string | null;
  deliveryCity?: string | null;
  deliverySocietyName?: string | null;
  deliveryStreetNo?: string | null;
  deliveryHouseNo?: string | null;
  cnicno?: string | null;
  cnicpassport?: string | null;
  contactno?: string | null;
  contactno1?: string | null;
  campusname?: string | null;
  country?: string | null;
  city?: string | null;
  address?: string | null;
  image1?: string | null;
  image2?: string | null;
  cardpicture?: string | null;
  card_image?: string | null;
  reason_onhold?: string | null;
};

type ActionKey = "view" | "verify" | "decline" | "suspend" | "delete";
type ActionDef = {
  key: ActionKey;
  label: string;
  icon: React.FC<{ className?: string }>;
  hoverClass?: string;
};

type AlumniCardsProps = {
  initialStatus?: CardStatus;
  pageSize?: number;
};

type AlumniCardTab = CardStatusFilter | "overdue_by_alumni";

// ─── Animated Counter Hook ───
function useAnimatedCounter(target: number, duration = 600) {
  const [count, setCount] = useState(0);
  const prevRef = React.useRef(0);

  useEffect(() => {
    const start = prevRef.current;
    const diff = target - start;
    if (diff === 0) return;
    
    let startTime: number | null = null;
    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(start + diff * easeOut));
      if (progress < 1) requestAnimationFrame(animate);
      else prevRef.current = target;
    };
    
    requestAnimationFrame(animate);
  }, [target, duration]);

  return count;
}

function convertToAlumniCardItem(applicant: CardApplicant): AlumniCardItem & { department: string; resubmittedAt?: string | null; freshlyResubmitted?: boolean } {
  const rawSapid = applicant.sapid ? String(applicant.sapid).trim() : "";
  const normalizedSapid = rawSapid.toLowerCase() === "null" ? "" : rawSapid;
  const rawRegNo = applicant.registrationno ? String(applicant.registrationno).trim() : "";
  const effectiveId = normalizedSapid || rawRegNo || "";

  return {
    alumniid: applicant.alumniid,
    id: effectiveId,
    name: applicant.alumniname || "Unknown",
    email: applicant.email || undefined,
    program: applicant.degreetitle || "N/A",
    campus: "N/A",
    faculty: applicant.facultyname || "N/A",
    department: applicant.departmentname || "N/A",
    passingYear: applicant.yearofending || 0,
    workCountry: "N/A",
    status: mapDbStatusToUI(applicant.status),
    createdAt: applicant.createdat || new Date().toISOString(),
    registrationno: rawRegNo || null,
    cardaddress: applicant.cardaddress ?? null,
    deliveryCity: applicant.delivery_city ?? null,
    deliverySocietyName: applicant.delivery_society_name ?? null,
    deliveryStreetNo: applicant.delivery_street_no ?? null,
    deliveryHouseNo: applicant.delivery_house_no ?? null,
    cnicno: applicant.cnicno ?? null,
    cnicpassport: applicant.cnicpassport ?? null,
    contactno: applicant.contactno ?? null,
    contactno1: applicant.contactno1 ?? null,
    campusname: applicant.campusname ?? null,
    country: applicant.country ?? null,
    city: applicant.city ?? null,
    address: applicant.address ?? null,
    image1: applicant.image1 ?? null,
    image2: applicant.image2 ?? null,
    cardpicture: applicant.cardpicture ?? null,
    card_image: applicant.card_image ?? null,
    reason_onhold: applicant.reason_onhold ?? null,
    resubmittedAt: applicant.resubmitted_at ?? null,
    freshlyResubmitted: applicant.freshly_resubmitted ?? false,
  };
}

export function getActionsForStatus(status: CardStatus): ActionDef[] {
  return [{ key: "view", label: "View", icon: EyeIcon, hoverClass: "hover:text-blue-600" }];
}

// ─── Design System Tokens ───
const STATUS_THEME: Record<string, {
  active: { border: string; bg: string; text: string; badge: string; badgeText: string; shadow: string; icon: string };
  inactive: { border: string; bg: string; text: string; badge: string; badgeText: string; hover: string };
}> = {
  all: {
    active: { border: "border-blue-500", bg: "bg-blue-50", text: "text-blue-700", badge: "bg-blue-600", badgeText: "text-white", shadow: "shadow-blue-500/20", icon: "text-blue-500" },
    inactive: { border: "border-gray-200", bg: "bg-white", text: "text-gray-600", badge: "bg-gray-100", badgeText: "text-gray-600", hover: "hover:border-blue-300 hover:bg-blue-50/50" },
  },
  "under-review": {
    active: { border: "border-amber-500", bg: "bg-amber-50", text: "text-amber-800", badge: "bg-amber-500", badgeText: "text-white", shadow: "shadow-amber-500/20", icon: "text-amber-500" },
    inactive: { border: "border-gray-200", bg: "bg-white", text: "text-gray-600", badge: "bg-gray-100", badgeText: "text-gray-600", hover: "hover:border-amber-300 hover:bg-amber-50/50" },
  },
  underprinting: {
    active: { border: "border-purple-500", bg: "bg-purple-50", text: "text-purple-800", badge: "bg-purple-500", badgeText: "text-white", shadow: "shadow-purple-500/20", icon: "text-purple-500" },
    inactive: { border: "border-gray-200", bg: "bg-white", text: "text-gray-600", badge: "bg-gray-100", badgeText: "text-gray-600", hover: "hover:border-purple-300 hover:bg-purple-50/50" },
  },
  active: {
    active: { border: "border-success-500", bg: "bg-success-50", text: "text-success-800", badge: "bg-success-500", badgeText: "text-white", shadow: "shadow-success-500/20", icon: "text-success-500" },
    inactive: { border: "border-gray-200", bg: "bg-white", text: "text-gray-600", badge: "bg-gray-100", badgeText: "text-gray-600", hover: "hover:border-success-300 hover:bg-success-50/50" },
  },
  delivered: {
    active: { border: "border-green-500", bg: "bg-green-50", text: "text-green-800", badge: "bg-green-500", badgeText: "text-white", shadow: "shadow-green-500/20", icon: "text-green-500" },
    inactive: { border: "border-gray-200", bg: "bg-white", text: "text-gray-600", badge: "bg-gray-100", badgeText: "text-gray-600", hover: "hover:border-green-300 hover:bg-green-50/50" },
  },
  onhold: {
    active: { border: "border-error-500", bg: "bg-error-50", text: "text-error-800", badge: "bg-error-500", badgeText: "text-white", shadow: "shadow-error-500/20", icon: "text-error-500" },
    inactive: { border: "border-gray-200", bg: "bg-white", text: "text-gray-600", badge: "bg-gray-100", badgeText: "text-gray-600", hover: "hover:border-error-300 hover:bg-error-50/50" },
  },
  returned: {
    active: { border: "border-cyan-500", bg: "bg-cyan-50", text: "text-cyan-800", badge: "bg-cyan-500", badgeText: "text-white", shadow: "shadow-cyan-500/20", icon: "text-cyan-500" },
    inactive: { border: "border-gray-200", bg: "bg-white", text: "text-gray-600", badge: "bg-gray-100", badgeText: "text-gray-600", hover: "hover:border-cyan-300 hover:bg-cyan-50/50" },
  },
  overdue: {
    active: { border: "border-red-500", bg: "bg-red-50", text: "text-red-800", badge: "bg-red-500", badgeText: "text-white", shadow: "shadow-red-500/20", icon: "text-red-500" },
    inactive: { border: "border-gray-200", bg: "bg-white", text: "text-gray-600", badge: "bg-gray-100", badgeText: "text-gray-600", hover: "hover:border-red-300 hover:bg-red-50/50" },
  },
  overdue_by_alumni: {
    active: { border: "border-orange-500", bg: "bg-orange-50", text: "text-orange-800", badge: "bg-orange-500", badgeText: "text-white", shadow: "shadow-orange-500/20", icon: "text-orange-500" },
    inactive: { border: "border-gray-200", bg: "bg-white", text: "text-gray-600", badge: "bg-gray-100", badgeText: "text-gray-600", hover: "hover:border-orange-300 hover:bg-orange-50/50" },
  },
};

const STATUS_TABS: { key: AlumniCardTab; label: string; icon: React.FC<{ className?: string }>; desc: string }[] = [
  { key: "all", label: "All Cards", icon: GroupIcon, desc: "" },
  { key: "under-review", label: "Under Review", icon: TimeIcon, desc: "" },
  { key: "underprinting", label: "Under Printing", icon: FileIcon, desc: "" },
  { key: "active", label: "Collect from Campus", icon: CheckLineIcon, desc: "" },
  { key: "onhold", label: "On Hold", icon: LockIcon, desc: "" },
  { key: "returned", label: "Returned", icon: BoxIconLine, desc: "" },
  { key: "delivered", label: "Delivered", icon: CheckLineIcon, desc: "" },
  { key: "overdue", label: "Overdue (Admin)", icon: AlertIcon, desc: "" },
  { key: "overdue_by_alumni", label: "Overdue (Alumni)", icon: AlertIcon, desc: "" },
];

// ─── Data Issue Filters (driven by distinct on hold reasons from DB) ───
export type DataIssueKey = string; // reason_onhold value from tblcard

function normalizeReason(v: string | null | undefined): string {
  return String(v ?? "").trim();
}

function hasDataIssue(item: AlumniCardItem, reason: DataIssueKey): boolean {
  return normalizeReason(item.reason_onhold) === reason;
}

// ─── Sub-Components ───

function TabCounter({ count, isLoading, theme }: { count: number; isLoading: boolean; theme: any }) {
  const animated = useAnimatedCounter(isLoading ? 0 : count);
  
  if (isLoading) {
    return (
      <span className={`inline-flex h-5 w-8 items-center justify-center rounded-md ${theme.badge} ${theme.badgeText}`}>
        <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
      </span>
    );
  }
  
  return (
    <span className={`inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-md px-1.5 text-[10px] font-bold tabular-nums transition-all duration-300 ${theme.badge} ${theme.badgeText}`}>
      {animated.toLocaleString()}
    </span>
  );
}

function StatusTab({
  tab,
  isSelected,
  count,
  isLoading,
  onClick,
}: {
  tab: typeof STATUS_TABS[0];
  isSelected: boolean;
  count: number;
  isLoading: boolean;
  onClick: () => void;
}) {
  const activeTheme = STATUS_THEME[tab.key].active;
  const inactiveTheme = STATUS_THEME[tab.key].inactive;
  const theme = isSelected ? activeTheme : inactiveTheme;
  const Icon = tab.icon;

  return (
    <button
      onClick={onClick}
      role="tab"
      aria-selected={isSelected}
      className={`
        group relative flex items-center gap-2.5 rounded-xl border px-4 py-3
        transition-all duration-300 ease-out
        ${isSelected 
          ? `${activeTheme.border} ${activeTheme.bg} ${activeTheme.text} shadow-lg ${activeTheme.shadow} ring-1 ring-inset ring-white/20 scale-[1.02]` 
          : `${inactiveTheme.border} ${inactiveTheme.bg} ${inactiveTheme.text} ${inactiveTheme.hover} hover:shadow-md hover:-translate-y-0.5`
        }
      `}
    >
      {/* Active indicator dot */}
      {isSelected && (
        <span className="absolute -top-1 -right-1 flex h-3 w-3">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${theme.badge}`} />
          <span className={`relative inline-flex rounded-full h-3 w-3 ${theme.badge}`} />
        </span>
      )}
      
      <Icon className={`h-4 w-4 transition-transform duration-300 ${isSelected ? 'scale-110' : 'group-hover:scale-105'} ${isSelected ? activeTheme.icon : ''}`} />
      
      <div className="flex flex-col items-start">
        <span className={`text-sm font-semibold leading-tight ${isSelected ? '' : 'group-hover:text-gray-900'}`}>
          {tab.label}
        </span>
        <span className={`text-[10px] font-medium opacity-70 leading-tight ${isSelected ? '' : 'hidden sm:block'}`}>
          {tab.desc}
        </span>
      </div>
      
      <TabCounter count={count} isLoading={isLoading} theme={theme} />
    </button>
  );
}

function OverdueSelector({
  value,
  onChange,
  counts,
  isLoading,
}: {
  value: OverdueType;
  onChange: (v: OverdueType) => void;
  counts: Record<string, number>;
  isLoading: boolean;
}) {
  const options: { value: OverdueType; label: string; countKey: string }[] = [
    { value: "under-review", label: "Under Review", countKey: "overdue-under-review" },
    { value: "under-printing", label: "Under Printing", countKey: "overdue-under-printing" },
  ];

  return (
    <div className="flex items-center gap-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-1.5 shadow-sm">
      {options.map((opt) => {
        const isActive = value === opt.value;
        const count = counts[opt.countKey] || 0;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={`
              relative flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200
              ${isActive 
                ? "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300 shadow-sm" 
                : "text-gray-600 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-700/50"
              }
            `}
          >
            <span className={`h-2 w-2 rounded-full ${isActive ? 'bg-red-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
            {opt.label}
            <span className={`ml-1 text-xs font-bold tabular-nums ${isActive ? 'text-red-600' : 'text-gray-400'}`}>
              {isLoading ? "—" : count.toLocaleString()}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function EmptyState({ status }: { status: AlumniCardTab }) {
  const themes: Record<string, { icon: string; title: string; desc: string }> = {
    all: { icon: "📋", title: "No cards yet", desc: "Alumni cards will appear here once submitted" },
    "under-review": { icon: "⏳", title: "Nothing under review", desc: "All cards have been processed" },
    underprinting: { icon: "🖨️", title: "Nothing in production", desc: "No cards are currently being printed" },
    active: { icon: "✅", title: "Nothing ready for collection", desc: "No cards are ready for campus collection" },
    onhold: { icon: "🔒", title: "No holds", desc: "No cards require attention" },
    returned: { icon: "📦", title: "No returned cards", desc: "No cards have been marked as returned" },
    delivered: { icon: "🎉", title: "No deliveries yet", desc: "Cards will appear here once delivered" },
    overdue: { icon: "⚠️", title: "No overdue cards", desc: "All cards are within schedule" },
    overdue_by_alumni: { icon: "👤", title: "No alumni flags", desc: "No cards flagged by alumni" },
  };

  const t = themes[status] || themes.all;

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <div className="h-20 w-20 rounded-2xl bg-gray-50 dark:bg-gray-800 flex items-center justify-center mb-4 shadow-inner">
        <span className="text-3xl">{t.icon}</span>
      </div>
      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">{t.title}</h3>
      <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-sm">{t.desc}</p>
    </div>
  );
}

function LoadingState({ pageSize }: { pageSize: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: Math.min(pageSize, 6) }).map((_, i) => (
        <div 
          key={i} 
          className="animate-pulse rounded-xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-800/30 p-5"
        >
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-gray-100 dark:bg-gray-700" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/3 bg-gray-100 dark:bg-gray-700 rounded" />
              <div className="h-3 w-1/4 bg-gray-100 dark:bg-gray-700 rounded" />
            </div>
            <div className="h-8 w-24 bg-gray-100 dark:bg-gray-700 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

function DataIssuesFilter({
  selected,
  onChange,
  options,
  counts,
  isLoading,
}: {
  selected: DataIssueKey[];
  onChange: (issues: DataIssueKey[]) => void;
  options: { key: DataIssueKey; label: string }[];
  counts: Record<string, number>;
  isLoading?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const toggle = (key: DataIssueKey) => {
    onChange(selected.includes(key) ? selected.filter((k) => k !== key) : [...selected, key]);
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold shadow-sm transition-all duration-200 ${
          selected.length > 0
            ? "border-amber-400 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-600 dark:bg-amber-900/20 dark:text-amber-300"
            : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700/50"
        }`}
      >
        <AlertIcon className="h-4 w-4" />
        <span>Data Issues</span>
        {selected.length > 0 && (
          <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white">
            {selected.length}
          </span>
        )}
        <svg
          className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-72 rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-800">
          <div className="border-b border-gray-100 px-4 py-3 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-gray-900 dark:text-white">Filter by Data Issues</span>
              {selected.length > 0 && (
                <button
                  onClick={() => onChange([])}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
                >
                  Clear all
                </button>
              )}
            </div>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">On hold reasons in this status</p>
          </div>
          <div className="max-h-72 overflow-y-auto p-2">
            {isLoading ? (
              <div className="px-3 py-6 text-center text-xs text-gray-400">Loading reasons...</div>
            ) : options.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-gray-400">No on hold reasons found</div>
            ) : (
              options.map((opt) => {
                const isSelected = selected.includes(opt.key);
                const count = counts[opt.key] ?? 0;
                return (
                  <label
                    key={opt.key}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${
                      isSelected
                        ? "bg-amber-50 dark:bg-amber-900/20"
                        : "hover:bg-gray-50 dark:hover:bg-gray-700/50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggle(opt.key)}
                      className="h-4 w-4 rounded border-gray-300 text-amber-500 focus:ring-amber-500/30 dark:border-gray-600 dark:bg-gray-700"
                    />
                    <span className="flex-1 text-sm font-medium text-gray-700 dark:text-gray-300">{opt.label}</span>
                    <span className={`inline-flex h-5 min-w-[1.5rem] items-center justify-center rounded-full px-1.5 text-[10px] font-bold tabular-nums ${
                      count > 0
                        ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
                        : "bg-gray-100 text-gray-400 dark:bg-gray-700 dark:text-gray-500"
                    }`}>
                      {count}
                    </span>
                  </label>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export const AlumniCards: React.FC<AlumniCardsProps> = ({ initialStatus = "all", pageSize = 12 }) => {
  const [selectedStatus, setSelectedStatus] = useState<AlumniCardTab>(initialStatus as CardStatusFilter);
  const [selectedOverdueType, setSelectedOverdueType] = useState<OverdueType>("under-review");
  const [overdueByAlumniIds, setOverdueByAlumniIds] = useState<string[]>([]);
  const [selectedDataIssues, setSelectedDataIssues] = useState<DataIssueKey[]>([]);
  const [resubmittedOnly, setResubmittedOnly] = useState(false);
  const [resubmittedBannerDismissed, setResubmittedBannerDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("alumni-card-overdue-by-alumni");
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        setOverdueByAlumniIds(parsed.map((x) => String(x)).filter(Boolean));
      }
    } catch {
      // ignore malformed local storage
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("alumni-card-overdue-by-alumni", JSON.stringify(overdueByAlumniIds));
  }, [overdueByAlumniIds]);
  
  const apiStatusForFetch: CardStatusFilter = selectedStatus === "overdue_by_alumni" ? "all" : selectedStatus;
  const { data, isLoading, isError, error } = useCardApplicants(
    apiStatusForFetch,
    apiStatusForFetch === "overdue" ? { overdueType: selectedOverdueType } : undefined
  );
  
  // Use the lightweight counts-only endpoint so tab clicks don't recalculate counts.
  // The counts query is completely independent of the selected status tab.
  const { data: countsData, isLoading: countsLoading } = useCardCounts();

  const counts = useMemo(() => {
    return countsData || {
      all: 0, "under-review": 0, underprinting: 0, active: 0, onhold: 0, returned: 0, delivered: 0,
      "overdue-under-review": 0, "overdue-under-printing": 0, resubmitted: 0,
    };
  }, [countsData]);
  
  const updateStatusMutation = useUpdateApplicantStatus();
  const queryClient = useQueryClient();

  const cards = useMemo(() => {
    if (!data?.items) return [];
    return data.items.map(convertToAlumniCardItem).map((item) => ({
      ...item,
      mobile: undefined,
      verified: item.status === "active" || item.status === "delivered",
      organization: undefined,
      designation: undefined,
      workCity: undefined,
    }));
  }, [data]);

  // Build filter options from distinct on hold reasons present in the
  // currently loaded cards (already filtered by the selected status tab).
  // This keeps the dropdown in sync with the status tabs.
  const dataIssueOptions = useMemo(() => {
    const reasonMap = new Map<string, number>();
    for (const item of cards) {
      const reason = normalizeReason(item.reason_onhold);
      if (!reason) continue;
      reasonMap.set(reason, (reasonMap.get(reason) ?? 0) + 1);
    }
    // Sort by count descending so the most common reasons appear first
    return Array.from(reasonMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([reason, count]) => ({ key: reason as DataIssueKey, label: reason, count }));
  }, [cards]);

  // Count how many cards in the current view match each on hold reason
  const dataIssueCounts = useMemo(() => {
    const result: Record<string, number> = {};
    for (const opt of dataIssueOptions) {
      result[opt.key] = opt.count;
    }
    return result;
  }, [dataIssueOptions]);

  // Apply data issue filters to cards (OR logic across selected reasons).
  // Each card has a single reason_onhold value, so matching ANY selected
  // reason is the correct semantic — AND would always return empty.
  const filteredCards = useMemo(() => {
    let result = cards;
    if (resubmittedOnly) {
      result = result.filter((item) => item.freshlyResubmitted);
    }
    if (selectedDataIssues.length === 0) return result;
    return result.filter((item) =>
      selectedDataIssues.some((issue) => hasDataIssue(item, issue))
    );
  }, [cards, selectedDataIssues, resubmittedOnly]);

  const getTabCount = (key: AlumniCardTab): number => {
    if (key === "all") return counts.all || 0;
    if (key === "under-review") return counts["under-review"] || 0;
    if (key === "underprinting") return counts.underprinting || 0;
    if (key === "active") return counts.active || 0;
    if (key === "delivered") return counts.delivered || 0;
    if (key === "onhold") return counts.onhold || 0;
    if (key === "returned") return counts.returned || 0;
    if (key === "overdue") return (counts["overdue-under-review"] || 0) + (counts["overdue-under-printing"] || 0);
    if (key === "overdue_by_alumni") return overdueByAlumniIds.length;
    return 0;
  };

  const handleAction = async (alumni: AlumniCardItem, key: ActionKey) => {
    try {
      if (key === "view") {
        if (typeof window !== "undefined") {
          window.open(`/alumni-profile?sapid=${encodeURIComponent(alumni.id)}`, "_blank", "noopener,noreferrer");
        }
        return;
      }
      if (key === "delete") {
        const res = await fetch(`/api/alumni-cards/by-sap/${encodeURIComponent(alumni.id)}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => ({ error: "Failed to delete card" }));
          throw new Error(errData.error || `Failed (${res.status})`);
        }
        // Invalidate queries to refresh the list
        queryClient.invalidateQueries({ queryKey: ["alumni", "card", "applicants"], exact: false });
        queryClient.invalidateQueries({ queryKey: ["alumni-cards", "counts"] });
        toast.success("Alumni card deleted successfully");
        return;
      }
      let newDbStatus: DbCardStatus | null = null;
      if (key === "verify") {
        if (alumni.status === "under-review") newDbStatus = "UnderPrinting";
        else if (alumni.status === "underprinting") newDbStatus = "Active";
        else if (alumni.status === "active") newDbStatus = "Delivered";
      }
      if (newDbStatus) {
        await updateStatusMutation.mutateAsync({ sapId: alumni.id, status: newDbStatus });
        toast.success("Status updated successfully");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  const total = filteredCards.length;
  const loading = isLoading;

  return (
    <ComponentCard className="p-0 overflow-hidden border-0 shadow-xl shadow-gray-200/50 dark:shadow-none dark:bg-gray-900">
      {/* ─── Header Section ─── */}
      {/* <div className="border-b border-gray-200 px-6 py-5 dark:border-gray-700 dark:bg-gray-900">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600">
            <GroupIcon className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-gray-900 dark:text-white">Alumni Cards</h1>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Manage and track alumni card applications</p>
          </div>
          {(counts["overdue-under-review"] || 0) + (counts["overdue-under-printing"] || 0) > 0 && (
            <div className="ml-auto flex items-center gap-2 rounded-lg border border-error-200 bg-error-50 px-3 py-1.5 dark:border-error-800/50 dark:bg-error-900/20">
              <AlertIcon className="h-3.5 w-3.5 text-error-500" />
              <span className="text-xs font-semibold text-error-700 dark:text-error-400">
                {((counts["overdue-under-review"] || 0) + (counts["overdue-under-printing"] || 0)).toLocaleString()} overdue
              </span>
            </div>
          )}
        </div>
      </div> */}

      {/* ─── Resubmission Banner ─── */}
      {!resubmittedBannerDismissed && (counts.resubmitted || 0) > 0 && (
        <div
          role="alert"
          className="mx-6 mt-4 flex items-center gap-3 rounded-xl border border-amber-300/70 bg-amber-50/90 px-4 py-3 text-sm text-amber-900 shadow-sm dark:border-amber-700/50 dark:bg-amber-900/25 dark:text-amber-200"
        >
          <AlertIcon className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
          <p className="flex-1">
            <b>{counts.resubmitted}</b> application{(counts.resubmitted || 0) !== 1 ? "s were" : " was"} updated by
            applicants and moved to Under Review.
          </p>
          <button
            type="button"
            onClick={() => {
              setResubmittedBannerDismissed(true);
              setSelectedStatus("under-review");
              setResubmittedOnly(true);
            }}
            className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:bg-amber-600 dark:hover:bg-amber-500"
          >
            Review now
          </button>
          <button
            type="button"
            onClick={() => setResubmittedBannerDismissed(true)}
            className="rounded-lg p-1.5 text-amber-700 transition-colors hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-amber-300 dark:hover:bg-amber-800/40"
            aria-label="Dismiss resubmission notification"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* ─── Tabs Navigation ─── */}
      <div className="px-6 pt-4">
        <div 
          className="scrollbar-hide flex gap-2 overflow-x-auto p-2"
          role="tablist" 
          aria-label="Card status tabs"
        >
          {STATUS_TABS.map((tab) => (
            <StatusTab
              key={tab.key}
              tab={tab}
              isSelected={selectedStatus === tab.key}
              count={getTabCount(tab.key)}
              isLoading={countsLoading}
              onClick={() => {
                if (tab.key === "overdue") {
                  setSelectedStatus("overdue");
                  setSelectedOverdueType("under-review");
                } else {
                  setSelectedStatus(tab.key);
                }
                // Clear data issue filters when switching tabs so stale
                // selections from a previous status don't persist
                setSelectedDataIssues([]);
              }}
            />
          ))}
        </div>
      </div>

      {/* ─── Overdue Sub-Selector ─── */}
      {selectedStatus === "overdue" && (
        <div className="px-6 py-4 bg-amber-50/50 dark:bg-amber-900/10 border-y border-amber-100 dark:border-amber-900/20">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
              <AlertIcon className="h-4 w-4" />
              <span className="text-sm font-semibold">Overdue Filter</span>
            </div>
            <OverdueSelector
              value={selectedOverdueType}
              onChange={setSelectedOverdueType}
              counts={counts}
              isLoading={countsLoading}
            />
          </div>
        </div>
      )}

      {/* ─── Data Issues Filter ─── */}
      <div className="flex items-center justify-between gap-4 border-b border-gray-100 px-6 py-2 dark:border-gray-800">
        <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
          <button
            type="button"
            onClick={() => setResubmittedOnly((v) => !v)}
            aria-pressed={resubmittedOnly}
            aria-label={`Filter to resubmitted applications, ${counts.resubmitted || 0} pending review`}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
              resubmittedOnly
                ? "border-amber-500 bg-amber-100 text-amber-800 dark:border-amber-500 dark:bg-amber-500/25 dark:text-amber-300"
                : "border-gray-300 bg-white text-gray-600 hover:border-amber-300 hover:text-amber-700 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:border-amber-600"
            }`}
          >
            <TimeIcon className="h-3.5 w-3.5" aria-hidden />
            Resubmitted ({counts.resubmitted || 0})
          </button>
          <span className="font-medium">Need Correction:</span>
          {selectedDataIssues.length > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
              {selectedDataIssues.length} filter{selectedDataIssues.length !== 1 ? "s" : ""} active
            </span>
          )}
        </div>
        <DataIssuesFilter
          selected={selectedDataIssues}
          onChange={setSelectedDataIssues}
          options={dataIssueOptions}
          counts={dataIssueCounts}
        />
      </div>

      {/* ─── Content Area ─── */}
      <div className="px-6 py-4">
        {isError && (
          <div role="alert" className="mb-4 rounded-xl border border-red-200/80 bg-red-50/80 dark:bg-red-900/20 dark:border-red-800/50 px-4 py-3 text-sm font-medium text-red-800 dark:text-red-200 shadow-sm flex items-center gap-2">
            <svg className="h-4 w-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error instanceof Error ? error.message : "Failed to load alumni cards"}
          </div>
        )}

        {loading ? (
          <LoadingState pageSize={pageSize} />
        ) : filteredCards.length === 0 ? (
          <div className="rounded-2xl border border-gray-200/80 bg-white dark:border-gray-700/80 dark:bg-gray-800/30 shadow-sm">
            {cards.length === 0 ? (
              <EmptyState status={selectedStatus} />
            ) : (
              <div className="flex flex-col items-center justify-center py-16 px-4">
                <div className="h-20 w-20 rounded-2xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center mb-4 shadow-inner">
                  <AlertIcon className="h-8 w-8 text-amber-500" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">No matching records</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-sm">
                  No cards match the selected data issue filters. Try clearing some filters.
                </p>
                {selectedDataIssues.length > 0 && (
                  <button
                    onClick={() => setSelectedDataIssues([])}
                    className="mt-4 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-amber-600"
                  >
                    Clear all filters
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-gray-200/80 bg-white shadow-lg dark:border-gray-700/80 dark:bg-gray-800/50 overflow-hidden">
            <AlumniDataTable
              items={filteredCards}
              loading={loading}
              error={isError ? (error instanceof Error ? error.message : "Failed to load") : null}
              defaultPageSize={pageSize}
              selectedStatus={selectedStatus}
              selectedOverdueType={selectedOverdueType}
              overdueByAlumniIds={overdueByAlumniIds}
              onToggleOverdueByAlumni={(item, checked) => {
                const key = String(item.id || "").trim();
                if (!key) return;
                setOverdueByAlumniIds((prev) => 
                  checked ? (prev.includes(key) ? prev : [...prev, key]) : prev.filter((id) => id !== key)
                );
              }}
              onRowAction={(item, key) => handleAction(item, key)}
            />
          </div>
        )}
      </div>

      {/* ─── Footer ─── */}
      {!loading && total > 0 && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-6 py-4 bg-gray-50/80 dark:bg-gray-900/50 border-t border-gray-200 dark:border-gray-800">
          <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
            Showing <span className="font-bold text-gray-900 dark:text-white">{total.toLocaleString()}</span> {total === 1 ? "record" : "records"}
            {selectedDataIssues.length > 0 && cards.length !== filteredCards.length && (
              <span className="text-gray-400 dark:text-gray-500"> of <span className="font-semibold">{cards.length.toLocaleString()}</span></span>
            )}
          </span>
          <div className="flex items-center gap-2 text-xs text-gray-400 dark:text-gray-500">
            <span className="h-1.5 w-1.5 rounded-full bg-success-500" />
            Last updated just now
          </div>
        </div>
      )}
    </ComponentCard>
  );
};