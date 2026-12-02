import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { libraries } from "@/db/schema";
import { runDueSweep } from "@/lib/domain";

/**
 * Nightly due generation + overdue sweep for every library.
 * Scheduled by vercel.json. Protected by CRON_SECRET when set.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const rows = await db.select({ id: libraries.id }).from(libraries);
  const results = [];
  for (const library of rows) {
    const result = await runDueSweep(library.id);
    results.push({ libraryId: library.id, ...result });
  }

  return NextResponse.json({
    ok: true,
    libraries: rows.length,
    created: results.reduce((sum, r) => sum + r.created, 0),
    overdue: results.reduce((sum, r) => sum + r.overdue, 0),
  });
}
