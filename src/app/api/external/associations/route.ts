import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/dbconnect';
import { handleCorsPreflight, addCorsHeaders } from '@/lib/cors';
import { associationLeadershipJson, mapExternalLeadership } from '@/lib/externalLeadership';

export async function OPTIONS(request: NextRequest) {
  return handleCorsPreflight(request);
}

/**
 * GET /api/external/associations
 * Public association (faculty) list for external consumers. Each
 * association includes a `leadership` array of approved leadership
 * members (presidents first).
 */
export async function GET(request: NextRequest) {
  try {
    const result = await sql/* sql */`
      SELECT
        fac.id,
        fac.faculty_name AS title,
        NULL::text AS description,
        NULL::text AS dean,
        NULL::text AS phone,
        NULL::text AS email,
        NULL::text AS address,
        fac.created_at,
        ${associationLeadershipJson()} AS leadership
      FROM public.tbl_faculties fac
      ORDER BY fac.id ASC
    `;

    const data = (result as Record<string, unknown>[]).map((row) => ({
      ...row,
      leadership: mapExternalLeadership(request, row.leadership),
    }));

    const response = NextResponse.json({ data, error: null });
    return addCorsHeaders(response, request);
  } catch (error) {
    const response = NextResponse.json(
      {
        data: null,
        error: error instanceof Error ? error.message : 'Internal server error'
      },
      { status: 500 }
    );
    return addCorsHeaders(response, request);
  }
}

