import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { sql } from "@/lib/dbconnect";
import { logAdminAction } from "@/lib/adminActivityLog";
import { transitionOnHoldToUnderReview, notifyAdminsOfResubmission } from "@/lib/cardResubmission";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as { sapId?: string };
    const sapId = String(body?.sapId || "").trim();
    if (!sapId) {
      return NextResponse.json({ error: "sapId is required" }, { status: 400 });
    }

    const sessionSapid = (session.user as { sapid?: string | null })?.sapid ? String((session.user as { sapid?: string | null }).sapid).trim() : "";
    const sessionRegNo = (session.user as { registrationno?: string | null })?.registrationno ? String((session.user as { registrationno?: string | null }).registrationno).trim() : "";

    const sessionAlumniIdRaw = (session.user as { userId?: number | string | null; alumniid?: number | string | null })?.userId ??
      (session.user as { userId?: number | string | null; alumniid?: number | string | null })?.alumniid ??
      null;
    const sessionAlumniId = sessionAlumniIdRaw !== null && sessionAlumniIdRaw !== undefined && String(sessionAlumniIdRaw).trim() !== ""
      ? Number(sessionAlumniIdRaw)
      : null;

    // Ownership check:
    // - Alumni sessions often carry alumniid as userId. Prefer verifying by alumniid.
    // - Fallback to sapid/registrationno string match for older sessions.
    let isOwner = (sessionSapid && sessionSapid === sapId) || (sessionRegNo && sessionRegNo === sapId);
    if (!isOwner && sessionAlumniId && Number.isFinite(sessionAlumniId) && sessionAlumniId > 0) {
      const ownerRows = await sql/* sql */`
        SELECT alumniid
        FROM public.tbl_alumni
        WHERE alumniid = ${sessionAlumniId}
          AND (
            TRIM(COALESCE(sapid, '')) = ${sapId}
            OR TRIM(COALESCE(registrationno, '')) = ${sapId}
          )
        LIMIT 1
      ` as Array<{ alumniid: number }>;
      isOwner = !!ownerRows[0];
    }

    if (!isOwner) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const alumniRows = await sql/* sql */`
      SELECT c.alumniid
      FROM public.tblcard c
      JOIN public.tbl_alumni a ON a.alumniid = c.alumniid
      WHERE (
        TRIM(COALESCE(a.sapid, '')) = ${sapId}
        OR TRIM(COALESCE(a.registrationno, '')) = ${sapId}
      )
      LIMIT 1
    ` as Array<{ alumniid: number }>;

    const alumniid = alumniRows[0]?.alumniid;
    if (!alumniid) {
      return NextResponse.json(
        { error: "Revision can only be submitted when the card is On Hold." },
        { status: 400 }
      );
    }

    // The applicant explicitly resubmits: profile/field edits happened outside
    // this endpoint, so changed_fields is empty — the transition itself is what
    // admins need to see.
    const transitioned = await sql.begin(async (tx) =>
      transitionOnHoldToUnderReview(tx, {
        alumniid,
        changedBy: sessionAlumniId,
        changedFields: [],
      })
    );

    if (!transitioned) {
      return NextResponse.json(
        { error: "Revision can only be submitted when the card is On Hold." },
        { status: 400 }
      );
    }

    const cardIdRows = await sql/* sql */`
      SELECT cardid FROM public.tblcard WHERE alumniid = ${alumniid} LIMIT 1
    ` as Array<{ cardid: number }>;

    await logAdminAction({
      session,
      req,
      input: {
        action: "alumni_cards.submit_revision",
        entityType: "tblcard",
        entityId: cardIdRows[0]?.cardid ?? alumniid,
        metadata: {
          sapid: sapId,
          previousStatus: "Onhold",
          newStatus: "UnderReview",
        },
      },
    });

    notifyAdminsOfResubmission(alumniid).catch(() => {});

    return NextResponse.json({ ok: true, cardid: cardIdRows[0]?.cardid, resubmitted: true }, { status: 200 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed" }, { status: 500 });
  }
}
