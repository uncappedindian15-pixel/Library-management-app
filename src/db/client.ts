import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { mkdirSync } from "node:fs";
import * as schema from "./schema";

/**
 * One database interface for both environments:
 * - production / staging: Supabase Postgres via DATABASE_URL
 * - local development + tests: embedded PGlite persisted under .data/
 *
 * PGlite is a real PostgreSQL build, so constraints, partial unique indexes
 * and transactions behave exactly as they will in production.
 */

export type DB = ReturnType<typeof drizzlePglite<typeof schema>>;

const globalForDb = globalThis as unknown as {
  __studyosDb?: DB;
  __studyosPglite?: PGlite;
};

function createDb(): DB {
  const url = process.env.DATABASE_URL;

  if (url) {
    const client = postgres(url, {
      max: 1,
      prepare: false, // required for Supabase transaction pooler
      idle_timeout: 20,
    });
    return drizzlePostgres(client, { schema }) as unknown as DB;
  }

  const dataDir = process.env.STUDYOS_PGLITE_DIR ?? ".data/pglite";
  mkdirSync(dataDir, { recursive: true });
  const client = globalForDb.__studyosPglite ?? new PGlite(dataDir);
  globalForDb.__studyosPglite = client;
  return drizzlePglite(client, { schema });
}

export const db = globalForDb.__studyosDb ?? createDb();
if (process.env.NODE_ENV !== "production") globalForDb.__studyosDb = db;

/** Test-only: point the shared client at an isolated database. */
export function __setDbForTesting(testDb: DB) {
  globalForDb.__studyosDb = testDb;
}

export { schema };
