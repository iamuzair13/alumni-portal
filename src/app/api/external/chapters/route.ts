import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/dbconnect';
import { handleCorsPreflight, addCorsHeaders } from '@/lib/cors';
import { chapterLeadershipJson, mapExternalLeadership } from '@/lib/externalLeadership';

export async function OPTIONS(request: NextRequest) {
  return handleCorsPreflight(request);
}

/**
 * GET /api/external/chapters
 * Public chapter list for external consumers. Each chapter includes a
 * `leadership` array of approved leadership members (presidents first).
 *
 * Query Parameters:
 * - type: national | international
 * - isActive: true | false
 */

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get('type');
    const isActive = searchParams.get('isActive');

    // Build WHERE conditions dynamically
    let whereConditions = sql``;

    if (type === 'national' && isActive !== null) {
      const isActiveBool = isActive === 'true';
      whereConditions = sql`national_chapter IS NOT NULL AND is_active = ${isActiveBool}`;
    } else if (type === 'national') {
      whereConditions = sql`national_chapter IS NOT NULL`;
    } else if (type === 'international' && isActive !== null) {
      const isActiveBool = isActive === 'true';
      whereConditions = sql`international_chapter IS NOT NULL AND is_active = ${isActiveBool}`;
    } else if (type === 'international') {
      whereConditions = sql`international_chapter IS NOT NULL`;
    } else if (isActive !== null) {
      const isActiveBool = isActive === 'true';
      whereConditions = sql`is_active = ${isActiveBool}`;
    } else {
      whereConditions = sql`1=1`;
    }

    const result = await sql/* sql */`
      SELECT ch.*, ${chapterLeadershipJson()} AS leadership
      FROM public.tblchapters ch
      WHERE ${whereConditions}
      ORDER BY ch.id ASC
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

