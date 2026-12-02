import { beforeAll, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { and, eq, sql } from "drizzle-orm";
import { rmSync, mkdirSync } from "node:fs";
import * as schema from "@/db/schema";
import { billingPeriods, parseDateOnly } from "@/lib/billing";

// Isolated PGlite instance per test run; the domain module is pointed at it
// through the same env the app uses.
const DIR = ".data/test-pglite";

let db: ReturnType<typeof drizzle<typeof schema>>;
let libraryId: string;
let ownerId: string;
let seatIds: string[] = [];

beforeAll(async () => {
  rmSync(DIR, { recursive: true, force: true });
  mkdirSync(DIR, { recursive: true });
  const client = new PGlite(DIR);
  db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });

  const { __setDomainDb } = await import("@/lib/domain");
  __setDomainDb(db as never);

  const [owner] = await db
    .insert(schema.users)
    .values({ email: "test@studyos.app", name: "Test Owner" })
    .returning();
  ownerId = owner.id;

  const [library] = await db
    .insert(schema.libraries)
    .values({
      ownerUserId: owner.id,
      name: "Test Library",
      seatCount: 4,
      fullTimeFee: 150000,
      htMorningFee: 90000,
      htAfternoonFee: 90000,
      onboardingComplete: true,
    })
    .returning();
  libraryId = library.id;

  const seatRows = await db
    .insert(schema.seats)
    .values(
      Array.from({ length: 4 }, (_, i) => ({
        libraryId,
        number: i + 1,
      })),
    )
    .returning();
  seatIds = seatRows.sort((a, b) => a.number - b.number).map((s) => s.id);

  // Point the shared client at this test database before domain imports run.
  process.env.STUDYOS_PGLITE_DIR = DIR;
});

describe("anniversary billing", () => {
  it("bills on the same date each month", () => {
    const periods = billingPeriods(parseDateOnly("2026-01-12"), 3);
    expect(periods.map((p) => p.periodStart)).toEqual([
      "2026-01-12",
      "2026-02-12",
      "2026-03-12",
    ]);
  });

  it("clamps 31st joiners to month end, then returns to the 31st", () => {
    const periods = billingPeriods(parseDateOnly("2026-01-31"), 4);
    expect(periods.map((p) => p.periodStart)).toEqual([
      "2026-01-31",
      "2026-02-28",
      "2026-03-31",
      "2026-04-30",
    ]);
  });

  it("handles leap-year February", () => {
    const periods = billingPeriods(parseDateOnly("2028-01-31"), 2);
    expect(periods[1].periodStart).toBe("2028-02-29");
  });

  it("period end is the day before the next anniversary", () => {
    const [period] = billingPeriods(parseDateOnly("2026-05-10"), 1);
    expect(period.periodEnd).toBe("2026-06-09");
  });
});

describe("seat allocation invariants", () => {
  it("allows HT Morning + HT Afternoon to share one seat", async () => {
    const { admitStudent } = await import("@/lib/domain");
    await admitStudent({
      libraryId,
      actorUserId: ownerId,
      fullName: "Share One",
      mobile: "9000000001",
      joiningDate: "2026-11-01",
      slot: "ht_morning",
      seatId: seatIds[0],
    });
    await expect(
      admitStudent({
        libraryId,
        actorUserId: ownerId,
        fullName: "Share Two",
        mobile: "9000000002",
        joiningDate: "2026-11-01",
        slot: "ht_afternoon",
        seatId: seatIds[0],
      }),
    ).resolves.toBeTruthy();
  });

  it("rejects a second student in the same slot on a shared seat", async () => {
    const { admitStudent, DomainError } = await import("@/lib/domain");
    await expect(
      admitStudent({
        libraryId,
        actorUserId: ownerId,
        fullName: "Share Three",
        mobile: "9000000003",
        joiningDate: "2026-11-01",
        slot: "ht_morning",
        seatId: seatIds[0],
      }),
    ).rejects.toThrow(DomainError);
  });

  it("rejects Full Time on an occupied seat", async () => {
    const { admitStudent } = await import("@/lib/domain");
    await expect(
      admitStudent({
        libraryId,
        actorUserId: ownerId,
        fullName: "Full Timer",
        mobile: "9000000004",
        joiningDate: "2026-11-01",
        slot: "full_time",
        seatId: seatIds[0],
      }),
    ).rejects.toThrow(/Full Time needs a completely free seat/);
  });

  it("rejects any half-time student on a Full Time seat", async () => {
    const { admitStudent } = await import("@/lib/domain");
    await admitStudent({
      libraryId,
      actorUserId: ownerId,
      fullName: "Exclusive",
      mobile: "9000000005",
      joiningDate: "2026-11-01",
      slot: "full_time",
      seatId: seatIds[1],
    });
    await expect(
      admitStudent({
        libraryId,
        actorUserId: ownerId,
        fullName: "Intruder",
        mobile: "9000000006",
        joiningDate: "2026-11-01",
        slot: "ht_afternoon",
        seatId: seatIds[1],
      }),
    ).rejects.toThrow();
  });

  it("blocks duplicate active mobile numbers", async () => {
    const { admitStudent } = await import("@/lib/domain");
    await expect(
      admitStudent({
        libraryId,
        actorUserId: ownerId,
        fullName: "Duplicate",
        mobile: "9000000001",
        joiningDate: "2026-11-02",
        slot: "ht_morning",
        seatId: seatIds[2],
      }),
    ).rejects.toThrow(/already uses this mobile number/);
  });

  it("frees a seat and stops billing when a student is inactivated", async () => {
    const { admitStudent, setStudentInactive, listSeatsWithState } = await import(
      "@/lib/domain"
    );
    const { student } = await admitStudent({
      libraryId,
      actorUserId: ownerId,
      fullName: "Leaving Soon",
      mobile: "9000000007",
      joiningDate: "2026-11-01",
      slot: "full_time",
      seatId: seatIds[2],
    });
    await setStudentInactive({ libraryId, actorUserId: ownerId, studentId: student.id });

    const seatsAfter = await listSeatsWithState(libraryId);
    expect(seatsAfter.find((s) => s.id === seatIds[2])?.state).toBe("free");

    const today = new Date().toISOString().slice(0, 10);
    const futureDues = await db
      .select()
      .from(schema.feeDues)
      .where(
        and(
          eq(schema.feeDues.studentId, student.id),
          sql`${schema.feeDues.periodStart} > ${today}`,
        ),
      );
    expect(futureDues).toHaveLength(0);

    // The earned admission-period due remains as a valid receivable.
    const earned = await db
      .select()
      .from(schema.feeDues)
      .where(eq(schema.feeDues.studentId, student.id));
    expect(earned.length).toBeGreaterThan(0);
  });
});

describe("fees and payments", () => {
  it("creates the first due at admission using the slot fee", async () => {
    const { admitStudent } = await import("@/lib/domain");
    const { due } = await admitStudent({
      libraryId,
      actorUserId: ownerId,
      fullName: "Fee Check",
      mobile: "9000000008",
      joiningDate: "2026-11-01",
      slot: "ht_morning",
      seatId: seatIds[3],
    });
    expect(due.amount).toBe(90000);
    expect(due.dueDate).toBe("2026-11-01");
  });

  it("is idempotent: repeated sweeps never duplicate a due", async () => {
    const { runDueSweep } = await import("@/lib/domain");
    const today = parseDateOnly("2026-11-01");
    await runDueSweep(libraryId, today);
    await runDueSweep(libraryId, today);
    const dues = await db
      .select()
      .from(schema.feeDues)
      .where(eq(schema.feeDues.libraryId, libraryId));
    const keys = dues.map((d) => `${d.membershipId}:${d.periodStart}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("marks unpaid dues overdue after the due date", async () => {
    const { runDueSweep } = await import("@/lib/domain");
    await runDueSweep(libraryId, parseDateOnly("2026-12-15"));
    const dues = await db
      .select()
      .from(schema.feeDues)
      .where(eq(schema.feeDues.libraryId, libraryId));
    expect(dues.some((d) => d.status === "overdue")).toBe(true);
  });

  it("records a full payment atomically and refuses a second one", async () => {
    const { recordPayment, DomainError } = await import("@/lib/domain");
    const [due] = await db
      .select()
      .from(schema.feeDues)
      .where(eq(schema.feeDues.libraryId, libraryId))
      .limit(1);

    const payment = await recordPayment({
      libraryId,
      actorUserId: ownerId,
      dueId: due.id,
      method: "upi",
    });
    expect(payment.amount).toBe(due.amount);

    const [updated] = await db
      .select()
      .from(schema.feeDues)
      .where(eq(schema.feeDues.id, due.id));
    expect(updated.status).toBe("paid");

    await expect(
      recordPayment({
        libraryId,
        actorUserId: ownerId,
        dueId: due.id,
        method: "cash",
      }),
    ).rejects.toThrow(DomainError);
  });
});

describe("tenant isolation across two libraries", () => {
  let otherLibraryId: string;
  let otherOwnerId: string;
  let otherStudentId: string;
  let otherDueId: string;

  beforeAll(async () => {
    const [owner] = await db.insert(schema.users).values({ email: "second-owner@studyos.app" }).returning();
    otherOwnerId = owner.id;
    const [library] = await db.insert(schema.libraries).values({
      ownerUserId: owner.id, name: "Unrelated Library", seatCount: 1,
      fullTimeFee: 120000, htMorningFee: 70000, htAfternoonFee: 70000,
      onboardingComplete: true,
    }).returning();
    otherLibraryId = library.id;
    const [seat] = await db.insert(schema.seats).values({ libraryId: library.id, number: 1 }).returning();
    const { admitStudent } = await import("@/lib/domain");
    const result = await admitStudent({
      libraryId: library.id, actorUserId: owner.id, fullName: "Private Student",
      mobile: "9555555555", joiningDate: "2026-12-01", slot: "full_time",
      seatId: seat.id, today: parseDateOnly("2026-12-01"),
    });
    otherStudentId = result.student.id;
    otherDueId = result.due.id;
  });

  it("hides another library's student profile", async () => {
    const { getStudentDetail } = await import("@/lib/domain");
    await expect(getStudentDetail(libraryId, otherStudentId)).rejects.toMatchObject({ code: "STUDENT_NOT_FOUND" });
    expect((await getStudentDetail(otherLibraryId, otherStudentId)).student.id).toBe(otherStudentId);
  });

  it("cannot inactivate another library's student", async () => {
    const { setStudentInactive } = await import("@/lib/domain");
    await expect(setStudentInactive({ libraryId, actorUserId: ownerId, studentId: otherStudentId })).rejects.toMatchObject({ code: "STUDENT_NOT_FOUND" });
    const [student] = await db.select().from(schema.students).where(eq(schema.students.id, otherStudentId));
    expect(student.status).toBe("active");
  });

  it("cannot pay another library's due or create side effects", async () => {
    const { recordPayment } = await import("@/lib/domain");
    const before = await db.select().from(schema.auditLogs);
    await expect(recordPayment({ libraryId, actorUserId: ownerId, dueId: otherDueId, method: "cash" })).rejects.toMatchObject({ code: "DUE_NOT_FOUND" });
    const payments = await db.select().from(schema.payments).where(eq(schema.payments.dueId, otherDueId));
    expect(payments).toHaveLength(0);
    const [due] = await db.select().from(schema.feeDues).where(eq(schema.feeDues.id, otherDueId));
    expect(due.status).not.toBe("paid");
    expect(await db.select().from(schema.auditLogs)).toHaveLength(before.length);
  });

  it("scopes student, due and seat lists to their library", async () => {
    const { listStudentsWithDues, listDues, listSeatsWithState } = await import("@/lib/domain");
    expect((await listStudentsWithDues(libraryId)).some((r) => r.id === otherStudentId)).toBe(false);
    expect((await listDues(libraryId)).some((r) => r.due.id === otherDueId)).toBe(false);
    expect(await listSeatsWithState(otherLibraryId)).toHaveLength(1);
    expect((await listSeatsWithState(libraryId)).every((r) => r.libraryId === libraryId)).toBe(true);
  });

  it("rejects admission to another library's seat", async () => {
    const { admitStudent } = await import("@/lib/domain");
    await expect(admitStudent({
      libraryId: otherLibraryId, actorUserId: otherOwnerId, fullName: "Wrong Seat",
      mobile: "9666666666", joiningDate: "2026-12-01", slot: "full_time", seatId: seatIds[0],
    })).rejects.toMatchObject({ code: "SEAT_NOT_FOUND" });
    expect(await db.select().from(schema.students).where(eq(schema.students.mobile, "9666666666"))).toHaveLength(0);
  });
});
