import { sql } from "@/lib/dbconnect";
import { toAbsoluteEventImageUrl } from "@/lib/uploadsImageUrl";

export type ExternalLeadershipMember = {
  alumniId: number;
  sapId: string | null;
  name: string;
  email: string | null;
  picture: string;
  position: string;
  type: "chapter" | "association";
};

/**
 * JSON column fragment listing a chapter's approved leadership members.
 * Expects the outer query to alias the chapters table as `ch`
 * (references `ch.id` in the correlated subquery).
 *
 * Member shape: { alumniId, sapId, name, email, picture, position,
 * type } — presidents first, then vice presidents, secretaries,
 * coordinators, then everything else alphabetically.
 */
export const chapterLeadershipJson = () => sql/* sql */`
  COALESCE(
    (SELECT json_agg(
       json_build_object(
         'alumniId', a.alumniid,
         'sapId', NULLIF(TRIM(a.sapid), ''),
         'name', TRIM(a.alumniname),
         'email', COALESCE(
           NULLIF(TRIM(a.personalemail), ''),
           NULLIF(TRIM(a.officialemail), ''),
           NULLIF(TRIM(a.universityemail), '')
         ),
         'picture', a.image1,
         'position', TRIM(cl.post),
         'type', 'chapter'
       )
       ORDER BY
         CASE
           WHEN LOWER(TRIM(cl.post)) LIKE 'president%' THEN 0
           WHEN LOWER(TRIM(cl.post)) LIKE 'vice president%' THEN 1
           WHEN LOWER(TRIM(cl.post)) LIKE 'secretary%' THEN 2
           WHEN LOWER(TRIM(cl.post)) LIKE 'coordinator%' THEN 3
           ELSE 4
         END,
         a.alumniname
     )
     FROM public.chapter_leadership cl
     JOIN public.tbl_alumni a ON a.chapter_leadership = cl.id
     WHERE cl.chapter_id = ch.id
       AND cl.status = 'approved'),
    '[]'::json
  )
`;

/**
 * JSON column fragment listing an association's (faculty's) approved
 * leadership members. Expects the outer query to alias the faculties
 * table as `fac` (references `fac.id`).
 *
 * A member belongs to the association recorded on the leadership job
 * row (ass.association_id), falling back to the alumni's own
 * association_id.
 */
export const associationLeadershipJson = () => sql/* sql */`
  COALESCE(
    (SELECT json_agg(
       json_build_object(
         'alumniId', a.alumniid,
         'sapId', NULLIF(TRIM(a.sapid), ''),
         'name', TRIM(a.alumniname),
         'email', COALESCE(
           NULLIF(TRIM(a.personalemail), ''),
           NULLIF(TRIM(a.officialemail), ''),
           NULLIF(TRIM(a.universityemail), '')
         ),
         'picture', a.image1,
         'position', TRIM(ass.q3),
         'type', 'association'
       )
       ORDER BY
         CASE
           WHEN LOWER(TRIM(ass.q3)) LIKE 'president%' THEN 0
           WHEN LOWER(TRIM(ass.q3)) LIKE 'vice president%' THEN 1
           WHEN LOWER(TRIM(ass.q3)) LIKE 'secretary%' THEN 2
           WHEN LOWER(TRIM(ass.q3)) LIKE 'coordinator%' THEN 3
           ELSE 4
         END,
         a.alumniname
     )
     FROM public.tblalumniassociation ass
     JOIN public.tbl_alumni a ON a.association_job = ass.id
     WHERE ass.status = 'approved'
       AND COALESCE(ass.association_id, a.association_id) = fac.id),
    '[]'::json
  )
`;

/**
 * Parse the raw `leadership` JSON column and sanitize each member:
 * resolves `picture` to an absolute URL (empty string when none).
 */
export function mapExternalLeadership(
  request: Request,
  raw: unknown
): ExternalLeadershipMember[] {
  let arr: unknown[] = [];
  if (Array.isArray(raw)) {
    arr = raw;
  } else if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) arr = parsed;
    } catch {
      return [];
    }
  }

  return (arr as Record<string, unknown>[]).map((m) => {
    const rawImage = String(m.picture ?? "").trim();
    const str = (v: unknown): string | null => {
      const s = String(v ?? "").trim();
      return s || null;
    };
    return {
      alumniId: Number(m.alumniId),
      sapId: str(m.sapId),
      name: String(m.name ?? "").trim(),
      email: str(m.email),
      picture:
        rawImage && rawImage !== "null"
          ? toAbsoluteEventImageUrl(request, rawImage)
          : "",
      position: String(m.position ?? "").trim(),
      type: m.type === "association" ? "association" : "chapter",
    };
  });
}
