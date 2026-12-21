import { NextResponse } from "next/server";
import { sql } from "@/lib/dbconnect";
import { auth } from "@/lib/auth";
import { canModify } from "@/lib/alumniProfile";
import { acknowledgeResubmission, sessionUserId } from "@/lib/cardResubmission";

/**
 * POST /api/alumni-cards/by-sap/[sapid]/acknowledge
 * Admin-only: marks a fresh applicant resubmission as seen. Clears the
 * highlighted state in the admin list; a later resubmission re-highlights.
 */
export async function POST(_: Request, ctx: { params: Promise<{ sapid: string }> }) {
  try {
    const { sapid } = await ctx.params;
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!canModify(session.user)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const normalizedSapid = String(sapid || "").trim();
    if (!normalizedSapid) {
      return NextResponse.json({ error: "Invalid SAP ID" }, { status: 400 });
    }

    const rows = await sql/* sql */`
      SELECT c.alumniid
      FROM public.tblcard c
      JOIN public.tbl_alumni a ON a.alumniid = c.alumniid
      WHERE TRIM(COALESCE(a.sapid, '')) = ${normalizedSapid}
         OR TRIM(COALESCE(a.registrationno, '')) = ${normalizedSapid}
      LIMIT 1
    ` as Array<{ alumniid: number }>;

    const alumniid = rows[0]?.alumniid;
    if (!alumniid) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    await acknowledgeResubmission(alumniid, sessionUserId(session));

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
