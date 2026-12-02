import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { migrate as migratePostgres } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Applies generated Drizzle migrations, then enables Row-Level Security on
 * every tenant table as a defense-in-depth backstop. All application queries
 * additionally scope by library_id in the data-access layer.
 */
const RLS_TABLES = [
  "libraries",
  "seats",
  "students",
  "memberships",
  "seat_allocations",
  "fee_dues",
  "payments",
  "notifications",
  "audit_logs",
];

async function main() {
  const url = process.env.DATABASE_URL;

  if (url) {
    const client = postgres(url, { max: 1, prepare: false });
    const db = drizzlePostgres(client);
    await migratePostgres(db, { migrationsFolder: "./drizzle" });
    for (const table of RLS_TABLES) {
      await client.unsafe(`alter table ${table} enable row level security;`);
    }
    // The application connects with the service role, which bypasses RLS.
    // These restrictive policies protect any direct anon/authenticated access
    // through Supabase's Data API: nothing is visible without an explicit
    // per-request library claim.
    for (const table of RLS_TABLES) {
      await client.unsafe(`
        drop policy if exists ${table}_deny_all on ${table};
        create policy ${table}_deny_all on ${table}
          for all to anon, authenticated using (false) with check (false);
      `);
    }
    await client.end();
  } else {
    const dataDir = process.env.STUDYOS_PGLITE_DIR ?? ".data/pglite";
    require("node:fs").mkdirSync(dataDir, { recursive: true });
    const client = new PGlite(dataDir);
    const db = drizzlePglite(client);
    await migratePglite(db, { migrationsFolder: "./drizzle" });
    await client.close();
  }

  console.log("✓ Migrations applied");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
