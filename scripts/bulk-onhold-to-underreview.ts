import postgres from "postgres";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

async function main() {
  const sql = postgres(process.env.DATABASE_URL!, { connect_timeout: 8, max: 1 });

  const before = await sql`
    SELECT COUNT(*)::int AS n FROM public.tblcard
    WHERE UPPER(TRIM(COALESCE(status, ''))) = 'ONHOLD'
  `;
  console.log("On-hold rows before:", before[0].n);

  // Single statement: UPDATE ... RETURNING feeds the history INSERT, so the
  // transition and its audit trail are atomic.
  const inserted = await sql`
    WITH updated AS (
      UPDATE public.tblcard
      SET status = 'UnderReview'
      WHERE UPPER(TRIM(COALESCE(status, ''))) = 'ONHOLD'
      RETURNING alumniid, cardid
    )
    INSERT INTO public.tblcard_status_history
      (alumniid, cardid, from_status, to_status, changed_by, change_source, changed_fields)
    SELECT alumniid, cardid, 'Onhold', 'UnderReview', NULL, 'admin', NULL
    FROM updated
    RETURNING id
  `;

  console.log("Rows transitioned + history rows written:", inserted.length);

  const after = await sql`
    SELECT status, COUNT(*)::int AS n FROM public.tblcard GROUP BY status ORDER BY n DESC
  `;
  console.log("Status distribution after:");
  console.table(after);

  const hist = await sql`
    SELECT COUNT(*)::int AS n FROM public.tblcard_status_history
    WHERE change_source = 'admin' AND from_status = 'Onhold' AND to_status = 'UnderReview'
  `;
  console.log("History rows (admin bulk transition):", hist[0].n);

  await sql.end();
}

main().catch((e) => {
  console.error("ERROR:", e);
  process.exit(1);
});
