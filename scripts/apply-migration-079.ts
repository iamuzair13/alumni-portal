import postgres from "postgres";
import * as dotenv from "dotenv";
import path from "path";
import fs from "fs";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
const sql = postgres(process.env.DATABASE_URL!, { prepare: false });

(async () => {
  try {
    const file = path.resolve(process.cwd(), "migrations/079_card_resubmission_tracking.sql");
    const text = fs.readFileSync(file, "utf8");
    await sql.unsafe(text);
    console.log("migration applied");

    const cols = await sql`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'tblcard'
        AND column_name IN ('resubmitted_at', 'admin_acknowledged_at', 'admin_acknowledged_by')
      ORDER BY column_name
    `;
    console.table(cols);

    const history = await sql`
      SELECT table_name FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'tblcard_status_history'
    `;
    console.log("history table:", history);
  } catch (e) {
    console.error("ERROR:", JSON.stringify(e, Object.getOwnPropertyNames(e)));
  }
  await sql.end();
  process.exit(0);
})();
