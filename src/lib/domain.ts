import { and, asc, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db as defaultDb } from "@/db/client";

// Mutable indirection so tests can point the domain layer at an isolated
// database without changing production call sites.
let db = defaultDb;
export function __setDomainDb(testDb: typeof defaultDb) {
  db = testDb;
}
import {
  auditLogs,
  feeDues,
  libraries,
  memberships,
  notifications,
  payments,
  seatAllocations,
  seats,
  students,
  type FeeDue,
  type Library,
  type Payment,
  type Seat,
  type Slot,
  type Student,
} from "@/db/schema";
import type { DbOrTx } from "@/db/types";
import {
  billingPeriods,
  currentPeriodIndex,
  isOverdue,
  parseDateOnly,
  toDateOnly,
} from "./billing";

export class DomainError extends Error {
  constructor(
    message: string,
    readonly code:
      | "DUPLICATE_MOBILE"
      | "SEAT_UNAVAILABLE"
      | "SEAT_NOT_FOUND"
      | "STUDENT_NOT_FOUND"
      | "DUE_NOT_FOUND"
      | "DUE_ALREADY_PAID"
      | "NO_ACTIVE_MEMBERSHIP"
      | "INVALID_INPUT"
      | "NOT_FOUND",
  ) {
    super(message);
    this.name = "DomainError";
  }
}

// ---------------------------------------------------------------------------
// Library
// ---------------------------------------------------------------------------

export async function getLibraryForOwner(ownerUserId: string) {
  const [library] = await db
    .select()
    .from(libraries)
    .where(eq(libraries.ownerUserId, ownerUserId))
    .limit(1);
  return library ?? null;
}

export async function getLibrary(libraryId: string) {
  const [library] = await db
    .select()
    .from(libraries)
    .where(eq(libraries.id, libraryId))
    .limit(1);
  if (!library) throw new DomainError("Library not found", "NOT_FOUND");
  return library;
}

// ---------------------------------------------------------------------------
// Seat availability — the rules, in one place
// ---------------------------------------------------------------------------

export type SeatState =
  | "free"
  | "full_time"
  | "ht_morning"
  | "ht_afternoon"
  | "shared";

export type SeatWithState = Seat & {
  state: SeatState;
  occupants: Array<{ name: string; slot: Slot; membershipId: string }>;
};

export async function listSeatsWithState(libraryId: string): Promise<SeatWithState[]> {
  const seatRows = await db
    .select()
    .from(seats)
    .where(and(eq(seats.libraryId, libraryId), eq(seats.isActive, true)))
    .orderBy(asc(seats.number));

  const allocations = await db
    .select({
      seatId: seatAllocations.seatId,
      slot: seatAllocations.slot,
      membershipId: seatAllocations.membershipId,
      studentName: students.fullName,
    })
    .from(seatAllocations)
    .innerJoin(memberships, eq(memberships.id, seatAllocations.membershipId))
    .innerJoin(students, eq(students.id, memberships.studentId))
    .where(
      and(
        eq(seatAllocations.libraryId, libraryId),
        eq(seatAllocations.isActive, true),
        eq(memberships.status, "active"),
        eq(students.status, "active"),
      ),
    );

  const bySeat = new Map<string, typeof allocations>();
  for (const a of allocations) {
    const list = bySeat.get(a.seatId) ?? [];
    list.push(a);
    bySeat.set(a.seatId, list);
  }

  return seatRows.map((seat) => {
    const occupants = (bySeat.get(seat.id) ?? []).map((a) => ({
      name: a.studentName,
      slot: a.slot,
      membershipId: a.membershipId,
    }));
    const slots = new Set(occupants.map((o) => o.slot));
    let state: SeatState = "free";
    if (slots.has("full_time")) state = "full_time";
    else if (slots.has("ht_morning") && slots.has("ht_afternoon")) state = "shared";
    else if (slots.has("ht_morning")) state = "ht_morning";
    else if (slots.has("ht_afternoon")) state = "ht_afternoon";
    return { ...seat, state, occupants };
  });
}

/** Seats a student may take for a given slot. */
export function isSeatAvailableForSlot(state: SeatState, slot: Slot): boolean {
  if (state === "free") return true;
  if (state === "full_time") return false;
  if (slot === "full_time") return false;
  if (slot === "ht_morning") return state === "ht_afternoon";
  if (slot === "ht_afternoon") return state === "ht_morning";
  return false;
}

async function assertSeatAvailable(
  tx: DbOrTx,
  libraryId: string,
  seatId: string,
  slot: Slot,
) {
  const [seat] = await tx
    .select()
    .from(seats)
    .where(
      and(eq(seats.id, seatId), eq(seats.libraryId, libraryId), eq(seats.isActive, true)),
    )
    .limit(1);
  if (!seat) throw new DomainError("That seat does not exist.", "SEAT_NOT_FOUND");

  const active = await tx
    .select({ slot: seatAllocations.slot })
    .from(seatAllocations)
    .where(
      and(eq(seatAllocations.seatId, seatId), eq(seatAllocations.isActive, true)),
    );

  const taken = new Set(active.map((a) => a.slot));
  const conflict =
    taken.has(slot) ||
    (slot === "full_time" && taken.size > 0) ||
    (taken.has("full_time") && slot !== "full_time");

  if (conflict) {
    throw new DomainError(
      slot === "full_time"
        ? "That seat is occupied. Full Time needs a completely free seat."
        : "That slot is already taken on this seat. Pick another seat.",
      "SEAT_UNAVAILABLE",
    );
  }
}

// ---------------------------------------------------------------------------
// Dues generation (idempotent, safe to run many times per day)
// ---------------------------------------------------------------------------

/**
 * Ensures every active membership has a due for its current billing period
 * (plus the next period inside `lookAheadDays`) and marks stale dues overdue.
 * Returns counts so the caller can log the sweep.
 */
export async function runDueSweep(libraryId: string, today = new Date()) {
  return db.transaction(async (tx) => {
    const todayStr = toDateOnly(today);

    const activeMemberships = await tx
      .select()
      .from(memberships)
      .where(
        and(eq(memberships.libraryId, libraryId), eq(memberships.status, "active")),
      );

    let created = 0;

    for (const membership of activeMemberships) {
      const anchor = parseDateOnly(membership.startedOn);
      const index = currentPeriodIndex(anchor, today);
      // Current period, plus one look-ahead period so owners see what's next.
      for (const period of billingPeriods(anchor, 2, index)) {
        const inserted = await tx
          .insert(feeDues)
          .values({
            libraryId,
            studentId: membership.studentId,
            membershipId: membership.id,
            periodStart: period.periodStart,
            periodEnd: period.periodEnd,
            dueDate: period.dueDate,
            amount: membership.feeAmount,
            status: "pending",
          })
          .onConflictDoNothing({
            target: [feeDues.membershipId, feeDues.periodStart],
          })
          .returning({ id: feeDues.id });
        created += inserted.length;
      }
    }

    const overdue = await tx
      .update(feeDues)
      .set({ status: "overdue" })
      .where(
        and(
          eq(feeDues.libraryId, libraryId),
          eq(feeDues.status, "pending"),
          lt(feeDues.dueDate, todayStr),
        ),
      )
      .returning({ id: feeDues.id });

    return { memberships: activeMemberships.length, created, overdue: overdue.length };
  });
}

export async function admitStudent(input: {
  libraryId: string;
  actorUserId: string;
  fullName: string;
  mobile: string;
  joiningDate: string; // yyyy-MM-dd
  slot: Slot;
  seatId: string;
  today?: Date;
}) {
  const fullName = input.fullName.trim().replace(/\s+/g, " ");
  const mobile = input.mobile.replace(/\D/g, "");

  if (fullName.length < 2) {
    throw new DomainError("Please enter the student's full name.", "INVALID_INPUT");
  }
  if (mobile.length < 10 || mobile.length > 15) {
    throw new DomainError("Please enter a valid mobile number.", "INVALID_INPUT");
  }

  return db.transaction(async (tx) => {
    const [duplicate] = await tx
      .select({ id: students.id })
      .from(students)
      .where(
        and(
          eq(students.libraryId, input.libraryId),
          eq(students.mobile, mobile),
          eq(students.status, "active"),
        ),
      )
      .limit(1);
    if (duplicate) {
      throw new DomainError(
        "An active student already uses this mobile number.",
        "DUPLICATE_MOBILE",
      );
    }

    await assertSeatAvailable(tx, input.libraryId, input.seatId, input.slot);

    const [library] = await tx
      .select()
      .from(libraries)
      .where(eq(libraries.id, input.libraryId))
      .limit(1);
    if (!library) throw new DomainError("Library not found", "NOT_FOUND");

    const fee =
      input.slot === "full_time"
        ? library.fullTimeFee
        : input.slot === "ht_morning"
          ? library.htMorningFee
          : library.htAfternoonFee;

    const [student] = await tx
      .insert(students)
      .values({
        libraryId: input.libraryId,
        fullName,
        mobile,
        joiningDate: input.joiningDate,
      })
      .returning();

    const [membership] = await tx
      .insert(memberships)
      .values({
        libraryId: input.libraryId,
        studentId: student.id,
        slot: input.slot,
        feeAmount: fee,
        startedOn: input.joiningDate,
      })
      .returning();

    await tx.insert(seatAllocations).values({
      libraryId: input.libraryId,
      seatId: input.seatId,
      membershipId: membership.id,
      slot: input.slot,
      startedOn: input.joiningDate,
    });

    // First due immediately: fees are collected in advance.
    const [firstPeriod] = billingPeriods(parseDateOnly(input.joiningDate), 1);
    const [due] = await tx
      .insert(feeDues)
      .values({
        libraryId: input.libraryId,
        studentId: student.id,
        membershipId: membership.id,
        periodStart: firstPeriod.periodStart,
        periodEnd: firstPeriod.periodEnd,
        dueDate: firstPeriod.dueDate,
        amount: fee,
      })
      .returning();

    await tx.insert(notifications).values({
      libraryId: input.libraryId,
      userId: library.ownerUserId,
      type: "admission",
      title: "New admission",
      body: `${student.fullName} joined · Seat ${await seatNumber(tx, input.seatId)} · ${slotLabel(input.slot)}`,
    });

    await tx.insert(auditLogs).values({
      libraryId: input.libraryId,
      actorUserId: input.actorUserId,
      action: "student.admitted",
      entity: "student",
      entityId: student.id,
      metadata: { slot: input.slot, seatId: input.seatId, fee },
    });

    return { student, membership, due };
  });
}

async function seatNumber(tx: DbOrTx, seatId: string) {
  const [seat] = await tx
    .select({ number: seats.number })
    .from(seats)
    .where(eq(seats.id, seatId))
    .limit(1);
  return seat?.number ?? "?";
}

export function slotLabel(slot: Slot): string {
  return slot === "full_time"
    ? "Full Time"
    : slot === "ht_morning"
      ? "Half Time · Morning"
      : "Half Time · Afternoon";
}

export async function setStudentInactive(input: {
  libraryId: string;
  actorUserId: string;
  studentId: string;
}) {
  return db.transaction(async (tx) => {
    const [student] = await tx
      .select()
      .from(students)
      .where(
        and(
          eq(students.id, input.studentId),
          eq(students.libraryId, input.libraryId),
        ),
      )
      .limit(1);
    if (!student) throw new DomainError("Student not found", "STUDENT_NOT_FOUND");

    const today = toDateOnly(new Date());

    await tx
      .update(students)
      .set({ status: "inactive", updatedAt: new Date() })
      .where(eq(students.id, student.id));

    const activeMemberships = await tx
      .select({ id: memberships.id })
      .from(memberships)
      .where(
        and(
          eq(memberships.studentId, student.id),
          eq(memberships.status, "active"),
        ),
      );

    for (const m of activeMemberships) {
      await tx
        .update(memberships)
        .set({ status: "ended", endedOn: today })
        .where(eq(memberships.id, m.id));
      await tx
        .update(seatAllocations)
        .set({ isActive: false, endedOn: today })
        .where(
          and(
            eq(seatAllocations.membershipId, m.id),
            eq(seatAllocations.isActive, true),
          ),
        );
    }

    // Stop FUTURE billing only. Dues for periods that have already begun are
    // earned receivables and must never be erased by inactivation — otherwise
    // an owner could silently write off debt and corrupt their own ledger.
    await tx
      .delete(feeDues)
      .where(
        and(
          eq(feeDues.studentId, student.id),
          inArray(feeDues.status, ["pending"]),
          sql`${feeDues.periodStart} > ${today}`,
        ),
      );

    await tx.insert(auditLogs).values({
      libraryId: input.libraryId,
      actorUserId: input.actorUserId,
      action: "student.inactivated",
      entity: "student",
      entityId: student.id,
    });

    return { ok: true };
  });
}

// ---------------------------------------------------------------------------
// Payments
// ---------------------------------------------------------------------------

export async function recordPayment(input: {
  libraryId: string;
  actorUserId: string;
  dueId: string;
  method: "cash" | "upi";
  note?: string;
}) {
  return db.transaction(async (tx) => {
    const [due] = await tx
      .select()
      .from(feeDues)
      .where(
        and(eq(feeDues.id, input.dueId), eq(feeDues.libraryId, input.libraryId)),
      )
      .limit(1);

    if (!due) throw new DomainError("Due not found", "DUE_NOT_FOUND");
    if (due.status === "paid") {
      throw new DomainError("This due is already paid.", "DUE_ALREADY_PAID");
    }

    const [payment] = await tx
      .insert(payments)
      .values({
        libraryId: input.libraryId,
        studentId: due.studentId,
        dueId: due.id,
        amount: due.amount,
        method: input.method,
        note: input.note?.trim() || null,
        recordedBy: input.actorUserId,
      })
      .returning();

    await tx
      .update(feeDues)
      .set({ status: "paid", paidAt: new Date(), paymentId: payment.id })
      .where(eq(feeDues.id, due.id));

    const [student] = await tx
      .select({ fullName: students.fullName })
      .from(students)
      .where(eq(students.id, due.studentId))
      .limit(1);

    const [library] = await tx
      .select({ ownerUserId: libraries.ownerUserId })
      .from(libraries)
      .where(eq(libraries.id, input.libraryId))
      .limit(1);

    await tx.insert(notifications).values({
      libraryId: input.libraryId,
      userId: library?.ownerUserId,
      type: "payment",
      title: "Payment received",
      body: `${student?.fullName ?? "Student"} paid ${due.amount / 100} (${input.method.toUpperCase()})`,
    });

    await tx.insert(auditLogs).values({
      libraryId: input.libraryId,
      actorUserId: input.actorUserId,
      action: "payment.recorded",
      entity: "payment",
      entityId: payment.id,
      metadata: { dueId: due.id, amount: due.amount, method: input.method },
    });

    return payment;
  });
}

// ---------------------------------------------------------------------------
// Read models
// ---------------------------------------------------------------------------

export async function listStudentsWithDues(libraryId: string) {
  const rows = await db
    .select({
      student: students,
      membership: memberships,
      seatNumber: seats.number,
    })
    .from(students)
    .leftJoin(
      memberships,
      and(eq(memberships.studentId, students.id), eq(memberships.status, "active")),
    )
    .leftJoin(
      seatAllocations,
      and(
        eq(seatAllocations.membershipId, memberships.id),
        eq(seatAllocations.isActive, true),
      ),
    )
    .leftJoin(seats, eq(seats.id, seatAllocations.seatId))
    .where(eq(students.libraryId, libraryId))
    .orderBy(desc(students.createdAt));

  const dueRows = await db
    .select()
    .from(feeDues)
    .where(
      and(
        eq(feeDues.libraryId, libraryId),
        inArray(feeDues.status, ["pending", "overdue"]),
      ),
    );

  const outstandingByStudent = new Map<string, { amount: number; overdue: number }>();
  for (const due of dueRows) {
    const entry = outstandingByStudent.get(due.studentId) ?? { amount: 0, overdue: 0 };
    entry.amount += due.amount;
    if (due.status === "overdue") entry.overdue += due.amount;
    outstandingByStudent.set(due.studentId, entry);
  }

  return rows.map((r) => ({
    ...r.student,
    membership: r.membership,
    seatNumber: r.seatNumber,
    outstanding: outstandingByStudent.get(r.student.id)?.amount ?? 0,
    overdue: outstandingByStudent.get(r.student.id)?.overdue ?? 0,
  }));
}

export async function getStudentDetail(libraryId: string, studentId: string) {
  const [student] = await db
    .select()
    .from(students)
    .where(and(eq(students.id, studentId), eq(students.libraryId, libraryId)))
    .limit(1);
  if (!student) throw new DomainError("Student not found", "STUDENT_NOT_FOUND");

  const membershipRows = await db
    .select()
    .from(memberships)
    .where(eq(memberships.studentId, studentId))
    .orderBy(desc(memberships.createdAt));

  const activeMembership = membershipRows.find((m) => m.status === "active") ?? null;

  const [allocation] = activeMembership
    ? await db
        .select({ seat: seats, allocation: seatAllocations })
        .from(seatAllocations)
        .innerJoin(seats, eq(seats.id, seatAllocations.seatId))
        .where(
          and(
            eq(seatAllocations.membershipId, activeMembership.id),
            eq(seatAllocations.isActive, true),
          ),
        )
        .limit(1)
    : [];

  const dues = await db
    .select()
    .from(feeDues)
    .where(eq(feeDues.studentId, studentId))
    .orderBy(desc(feeDues.dueDate));

  const paymentRows = await db
    .select()
    .from(payments)
    .where(eq(payments.studentId, studentId))
    .orderBy(desc(payments.paidAt));

  return {
    student,
    memberships: membershipRows,
    activeMembership,
    seat: allocation?.seat ?? null,
    dues,
    payments: paymentRows,
  };
}

export async function listDues(libraryId: string, status?: FeeDue["status"]) {
  return db
    .select({ due: feeDues, student: students })
    .from(feeDues)
    .innerJoin(students, eq(students.id, feeDues.studentId))
    .where(
      status
        ? and(eq(feeDues.libraryId, libraryId), eq(feeDues.status, status))
        : eq(feeDues.libraryId, libraryId),
    )
    .orderBy(asc(feeDues.dueDate));
}

export async function getDashboard(libraryId: string) {
  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);

  const [activeStudents] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(students)
    .where(and(eq(students.libraryId, libraryId), eq(students.status, "active")));

  const [seatTotals] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(seats)
    .where(and(eq(seats.libraryId, libraryId), eq(seats.isActive, true)));

  const activeAllocations = await db
    .select({ seatId: seatAllocations.seatId, slot: seatAllocations.slot })
    .from(seatAllocations)
    .where(
      and(
        eq(seatAllocations.libraryId, libraryId),
        eq(seatAllocations.isActive, true),
      ),
    );

  const occupiedSeatIds = new Set(activeAllocations.map((a) => a.seatId));

  const [collected] = await db
    .select({ total: sql<number>`coalesce(sum(${payments.amount}),0)::int` })
    .from(payments)
    .where(
      and(
        eq(payments.libraryId, libraryId),
        gte(payments.paidAt, monthStart),
        lt(payments.paidAt, nextMonth),
      ),
    );

  const outstandingRows = await db
    .select({ amount: feeDues.amount, status: feeDues.status })
    .from(feeDues)
    .where(
      and(
        eq(feeDues.libraryId, libraryId),
        inArray(feeDues.status, ["pending", "overdue"]),
      ),
    );

  const totalDues = outstandingRows.reduce((sum, d) => sum + d.amount, 0);
  const overdue = outstandingRows
    .filter((d) => d.status === "overdue")
    .reduce((sum, d) => sum + d.amount, 0);

  const recentPayments = await db
    .select({ payment: payments, studentName: students.fullName })
    .from(payments)
    .innerJoin(students, eq(students.id, payments.studentId))
    .where(eq(payments.libraryId, libraryId))
    .orderBy(desc(payments.paidAt))
    .limit(6);

  return {
    activeStudents: activeStudents?.count ?? 0,
    totalSeats: seatTotals?.count ?? 0,
    occupiedSeats: occupiedSeatIds.size,
    monthCollection: collected?.total ?? 0,
    totalDues,
    overdue,
    recentPayments,
  };
}

export async function listNotifications(libraryId: string, limit = 30) {
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.libraryId, libraryId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function unreadNotificationCount(libraryId: string) {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(
      and(
        eq(notifications.libraryId, libraryId),
        sql`${notifications.readAt} is null`,
      ),
    );
  return row?.count ?? 0;
}

export async function markAllNotificationsRead(libraryId: string) {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.libraryId, libraryId),
        sql`${notifications.readAt} is null`,
      ),
    );
}

export type DashboardData = Awaited<ReturnType<typeof getDashboard>>;
export type StudentListItem = Awaited<ReturnType<typeof listStudentsWithDues>>[number];
export type StudentDetail = Awaited<ReturnType<typeof getStudentDetail>>;
export type DueRow = Awaited<ReturnType<typeof listDues>>[number];
export type { FeeDue, Library, Payment, Seat, Slot, Student };
export { isOverdue };
