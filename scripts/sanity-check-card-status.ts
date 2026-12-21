import postgres from "postgres";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

async function main() {
  const sql = postgres(process.env.DATABASE_URL!, { connect_timeout: 8, max: 1 });

  const byStatus = await sql`
    SELECT status, COUNT(*)::int AS n
    FROM public.tblcard
    GROUP BY status
    ORDER BY n DESC
  `;
  console.log("Status distribution:");
  console.table(byStatus);

  const onhold = await sql`
    SELECT COUNT(*)::int AS n
    FROM public.tblcard
    WHERE UPPER(TRIM(COALESCE(status, ''))) = 'ONHOLD'
  `;
  console.log("Rows matching ONHOLD (case/whitespace-insensitive):", onhold[0].n);

  const variants = await sql`
    SELECT status, COUNT(*)::int AS n
    FROM public.tblcard
    WHERE UPPER(TRIM(COALESCE(status, ''))) = 'ONHOLD'
    GROUP BY status
  `;
  console.log("Exact spellings among on-hold rows:");
  console.table(variants);

  // Check whether migration 079 objects exist yet
  const cols = await sql`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'tblcard'
      AND column_name IN ('resubmitted_at', 'admin_acknowledged_at', 'admin_acknowledged_by')
  `;
  const hist = await sql`
    SELECT to_regclass('public.tblcard_status_history') AS t
  `;
  console.log("079 columns present:", cols.map((c) => c.column_name));
  console.log("tblcard_status_history exists:", hist[0].t !== null);

  await sql.end();
}

main().catch((e) => {
  console.error("ERROR:", e);
  process.exit(1);
});
