import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/dbconnect';
import { handleCorsPreflight, addCorsHeaders } from '@/lib/cors';
import { chapterLeadershipJson, mapExternalLeadership } from '@/lib/externalLeadership';

export async function OPTIONS(request: NextRequest) {
  return handleCorsPreflight(request);
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const chapterId = parseInt(id, 10);

    if (isNaN(chapterId) || chapterId < 1) {
      const response = NextResponse.json(
        { data: null, error: 'Invalid chapter ID' },
        { status: 400 }
      );
      return addCorsHeaders(response, request);
    }

    // Try tblchapters first
    let result = await sql/* sql */`
      SELECT ch.*, ${chapterLeadershipJson()} AS leadership
      FROM public.tblchapters ch
      WHERE ch.id = ${chapterId}
      LIMIT 1
    `;

    // Fallback to alumnichapterslocation for backward compatibility
    if (result.length === 0) {
      result = await sql/* sql */`
        SELECT *
        FROM public.alumnichapterslocation
        WHERE chapterid = ${chapterId}
        LIMIT 1
      `;

      if (result.length > 0) {
        const locationChapter = result[0] as Record<string, unknown>;
        // chapter_leadership.chapter_id references tblchapters.id; using the
        // same id keeps the correlated subquery unchanged.
        const leadershipRows = await sql/* sql */`
          SELECT ${chapterLeadershipJson()} AS leadership
          FROM (SELECT ${chapterId}::int AS id) ch
        `;
        const response = NextResponse.json({
          data: {
            id: locationChapter.chapterid,
            national_chapter: locationChapter.chaptertitle,
            international_chapter: null,
            chapter_whatsapp: locationChapter.chapterwhatsapp,
            chapter_image: null,
            is_active: true,
            description: `Chapter located in ${locationChapter.chapterlocation}`,
            cities: locationChapter.chapterlocation,
            leadership: mapExternalLeadership(
              request,
              (leadershipRows?.[0] as Record<string, unknown> | undefined)?.leadership
            ),
          },
          error: null
        });
        return addCorsHeaders(response, request);
      }
    }

    if (result.length === 0) {
      const response = NextResponse.json(
        { data: null, error: 'Chapter not found' },
        { status: 404 }
      );
      return addCorsHeaders(response, request);
    }

    const chapter = result[0] as Record<string, unknown>;
    const response = NextResponse.json({
      data: {
        ...chapter,
        leadership: mapExternalLeadership(request, chapter.leadership),
      },
      error: null,
    });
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

