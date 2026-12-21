import postgres from "postgres";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

async function main() {
  const sql = postgres(process.env.DATABASE_URL!, { connect_timeout: 8, max: 1 });
  const sapid = process.argv[2] || "HGKJ356";

  const rows = await sql`
    SELECT alumniid, sapid, registrationno, alumniname,
           contactno, contactno1, contactno1show,
           personalemail, personalemailshow, officialemail, universityemail,
           change_approval
    FROM public.tbl_alumni
    WHERE TRIM(COALESCE(sapid,'')) = ${sapid}
       OR TRIM(COALESCE(registrationno,'')) = ${sapid}
    LIMIT 1
  `;
  console.log(JSON.stringify(rows[0] ?? "NOT FOUND", null, 2));

  // Pending change-approval row?
  const pending = await sql`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name ILIKE '%pending%'
  `;
  if (pending.length) console.log("pending-like tables:", pending.map(r => r.table_name));

  await sql.end();
}

main().catch((e) => { console.error("ERROR:", e); process.exit(1); });
