import type { db } from "./client";

/** A database handle or an open transaction — both accept the same queries. */
export type DbOrTx = Parameters<Parameters<typeof db.transaction>[0]>[0] | typeof db;
