import { sql } from "@/lib/dbconnect";
import { sendAlumniCardResubmittedEmail } from "@/lib/email";
import type { ChangedCardField } from "@/lib/cardResubmissionShared";

export type { ChangedCardField } from "@/lib/cardResubmissionShared";
export { DIFFABLE_CARD_FIELDS, cardFieldLabel, isFreshlyResubmitted } from "@/lib/cardResubmissionShared";

function normalizeFieldValue(v: unknown): string {
  return String(v ?? "").trim();
}

/**
 * Compare submitted values with stored values. Returns only fields whose
 * normalized values actually differ — used to decide whether a save counts as
 * a real resubmission and to build the changed_fields diff for admins.
 */
export function diffCardFields(
  stored: Record<string, unknown>,
  incoming: Record<string, unknown>,
  fields: readonly string[],
): ChangedCardField[] {
  const changed: ChangedCardField[] = [];
  for (const field of fields) {
    const oldValue = normalizeFieldValue(stored[field]);
    const newValue = normalizeFieldValue(incoming[field]);
    if (oldValue !== newValue) {
      changed.push({ field, old: oldValue || null, new: newValue || null });
    }
  }
  return changed;
}

/**
 * Conditional ON HOLD -> UnderReview transition, intended to run inside
 * sql.begin(...) AFTER the application's data update. The WHERE clause makes
 * it idempotent: only the first of two concurrent saves flips the status and
 * writes the history row. Returns true when the transition happened.
 */
export async function transitionOnHoldToUnderReview(
  tx: typeof sql,
  params: {
    alumniid: number;
    changedBy: number | null;
    changedFields: ChangedCardField[];
  },
): Promise<boolean> {
  const updated = await tx/* sql */`
    UPDATE public.tblcard
    SET status = 'UnderReview',
        reason_onhold = NULL,
        resubmitted_at = NOW(),
        admin_acknowledged_at = NULL,
        admin_acknowledged_by = NULL
    WHERE alumniid = ${params.alumniid}
      AND UPPER(TRIM(COALESCE(status, ''))) = 'ONHOLD'
    RETURNING cardid
  ` as Array<{ cardid: number }>;

  const cardid = updated[0]?.cardid;
  if (!cardid) return false;

  await tx/* sql */`
    INSERT INTO public.tblcard_status_history
      (alumniid, cardid, from_status, to_status, changed_by, change_source, changed_fields)
    VALUES
      (${params.alumniid}, ${cardid}, 'Onhold', 'UnderReview', ${params.changedBy},
       'applicant_resubmission', ${JSON.stringify(params.changedFields)})
  `;
  return true;
}

/**
 * Mark a resubmission as seen by an admin. Called when an admin opens the
 * detail view or performs any status action on the application.
 */
export async function acknowledgeResubmission(
  alumniid: number,
  adminUserId: number | null,
): Promise<void> {
  await sql/* sql */`
    UPDATE public.tblcard
    SET admin_acknowledged_at = NOW(),
        admin_acknowledged_by = ${adminUserId}
    WHERE alumniid = ${alumniid}
      AND resubmitted_at IS NOT NULL
      AND (admin_acknowledged_at IS NULL OR resubmitted_at > admin_acknowledged_at)
  `;
}

export function sessionUserId(session: { user?: unknown } | null): number | null {
  const raw = (session?.user as { userId?: number | string | null } | undefined)?.userId;
  const n = raw === null || raw === undefined ? NaN : Number(raw);
  return Number.isFinite(n) ? n : null;
}

/**
 * Best-effort email to admins/reviewers when an ON HOLD application is
 * resubmitted. Must be called AFTER the transaction commits; a failure here
 * must never affect the applicant's save.
 */
export async function notifyAdminsOfResubmission(alumniId: number): Promise<void> {
  try {
    const alumniRows = await sql/* sql */`
      SELECT alumniname, sapid, registrationno
      FROM public.tbl_alumni
      WHERE alumniid = ${alumniId}
      LIMIT 1
    ` as Array<{ alumniname: string | null; sapid: string | null; registrationno: string | null }>;
    const alumni = alumniRows[0];
    const alumniName = alumni?.alumniname || "An alumni";
    const alumniIdLabel = alumni?.sapid || alumni?.registrationno || String(alumniId);

    const adminRows = await sql/* sql */`
      SELECT DISTINCT email
      FROM public.tbl_users
      WHERE email IS NOT NULL AND TRIM(email) <> ''
        AND LOWER(TRIM(COALESCE(type, ''))) IN ('admin', 'superadmin', 'staff')
    ` as Array<{ email: string | null }>;

    const recipients = adminRows
      .map((r) => String(r.email || "").trim())
      .filter(Boolean);

    await Promise.allSettled(
      recipients.map((to) => sendAlumniCardResubmittedEmail(to, alumniName, alumniIdLabel))
    );
  } catch (e) {
    console.error("[alumni-cards] resubmission email notification failed:", e instanceof Error ? e.message : e);
  }
}
