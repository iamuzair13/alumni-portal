"use client";

import React, { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useCardStatus } from "@/app/queries/fetch-card-status";
import { cardFieldLabel, isFreshlyResubmitted } from "@/lib/cardResubmissionShared";
import { RefreshCw, AlertTriangle, CheckCircle2 } from "lucide-react";

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * Admin-side alert shown in the expanded application detail: "The applicant
 * updated this application on <date>. Status changed from On Hold to Under
 * Review automatically." plus the changed-fields diff.
 *
 * Also performs acknowledgement: mounting while the row is freshly
 * resubmitted records admin_acknowledged_at/by (per spec, opening the detail
 * clears the highlight).
 */
export default function CardResubmissionAlert({
  sapId,
  canAcknowledge,
}: {
  sapId: string;
  canAcknowledge: boolean;
}) {
  const { data: card } = useCardStatus(sapId);
  const queryClient = useQueryClient();
  const ackFiredRef = useRef(false);

  const resubmittedAt = card?.resubmitted_at ?? null;
  const acknowledgedAt = card?.admin_acknowledged_at ?? null;
  const fresh = isFreshlyResubmitted(resubmittedAt, acknowledgedAt);

  // Acknowledge once per mount when the admin opens a fresh resubmission.
  useEffect(() => {
    if (!fresh || !canAcknowledge || ackFiredRef.current || !sapId) return;
    ackFiredRef.current = true;
    fetch(`/api/alumni-cards/by-sap/${encodeURIComponent(sapId)}/acknowledge`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    })
      .then(() => {
        queryClient.invalidateQueries({ queryKey: ["alumni", "card", "applicants"] });
        queryClient.invalidateQueries({ queryKey: ["alumni", "card", "counts"] });
      })
      .catch(() => {
        ackFiredRef.current = false;
      });
  }, [fresh, canAcknowledge, sapId, queryClient]);

  if (!resubmittedAt) return null;

  const changedFields = Array.isArray(card?.resubmission_changed_fields)
    ? card!.resubmission_changed_fields!
    : [];

  return (
    <div
      role="alert"
      aria-live="polite"
      className={`mb-4 w-full rounded-xl border px-4 py-3 text-sm shadow-sm ${
        fresh
          ? "border-amber-300/80 bg-amber-50/90 text-amber-900 dark:border-amber-700/60 dark:bg-amber-900/25 dark:text-amber-200"
          : "border-gray-200 bg-gray-50/80 text-gray-700 dark:border-gray-700 dark:bg-gray-800/40 dark:text-gray-300"
      }`}
    >
      <div className="flex items-start gap-3">
        {fresh ? (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
        ) : (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gray-400 dark:text-gray-500" aria-hidden />
        )}
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            <RefreshCw className="mr-1 inline h-3.5 w-3.5 align-[-2px]" aria-hidden />
            Resubmitted by applicant
          </p>
          <p className="mt-1">
            The applicant updated this application on {formatDateTime(resubmittedAt)}. Status changed
            from <b>On Hold</b> to <b>Under Review</b> automatically.
          </p>
          {changedFields.length > 0 && (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <caption className="sr-only">Changed fields</caption>
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide opacity-70">
                    <th className="pb-1 pr-4 font-semibold">Field</th>
                    <th className="pb-1 pr-4 font-semibold">Before</th>
                    <th className="pb-1 font-semibold">After</th>
                  </tr>
                </thead>
                <tbody>
                  {changedFields.map((f) => (
                    <tr key={f.field} className="border-t border-current/10 align-top">
                      <td className="py-1 pr-4 font-medium whitespace-nowrap">{cardFieldLabel(f.field)}</td>
                      <td className="py-1 pr-4 break-words opacity-80">{f.old ?? "—"}</td>
                      <td className="py-1 break-words">{f.new ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!fresh && acknowledgedAt && (
            <p className="mt-1 text-xs opacity-75">
              Acknowledged by admin on {formatDateTime(acknowledgedAt)}.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
