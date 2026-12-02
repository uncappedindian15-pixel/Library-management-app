import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { addDays, subMonths } from "date-fns";
import { eq } from "drizzle-orm";
import * as schema from "../src/db/schema";
import { billingPeriods, parseDateOnly, toDateOnly } from "../src/lib/billing";

/** Deterministic demo library so the UI can be explored without credentials. */
const DEMO_EMAIL = "demo@studyos.app";
const DEMO_LIBRARY_NAME = "Sharma Study Library";

type Db = ReturnType<typeof drizzlePglite<typeof schema>>;

async function main() {
  const url = process.env.DATABASE_URL;
  const db: Db = url
    ? (drizzlePostgres(postgres(url, { max: 1, prepare: false }), {
        schema,
      }) as unknown as Db)
    : drizzlePglite(
        new PGlite(
          (() => {
            const dir = process.env.STUDYOS_PGLITE_DIR ?? ".data/pglite";
            mkdirSync(dir, { recursive: true });
            return dir;
          })(),
        ),
        { schema },
      );

  const existing = await db
    .select({ id: schema.libraries.id })
    .from(schema.libraries)
    .limit(1);

  if (existing.length > 0) {
    console.log("• Database already seeded — skipping");
    process.exit(0);
  }

  const insertedUsers = await db
    .insert(schema.users)
    .values({ email: DEMO_EMAIL, name: "Demo Owner", isDemo: true })
    .onConflictDoNothing()
    .returning();

  const ownerId =
    insertedUsers[0]?.id ??
    (
      await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.email, DEMO_EMAIL))
        .limit(1)
    )[0].id;

  const [library] = await db
    .insert(schema.libraries)
    .values({
      ownerUserId: ownerId,
      name: DEMO_LIBRARY_NAME,
      phone: "9876543210",
      email: DEMO_EMAIL,
      address: "12, Gandhi Nagar",
      city: "Jhunjhunu",
      state: "Rajasthan",
      seatCount: 24,
      fullTimeFee: 150000,
      htMorningFee: 90000,
      htAfternoonFee: 90000,
      onboardingComplete: true,
      planStatus: "trial",
      trialEndsAt: addDays(new Date(), 14),
    })
    .returning();

  await db.insert(schema.seats).values(
    Array.from({ length: 24 }, (_, i) => ({
      libraryId: library.id,
      number: i + 1,
    })),
  );

  const seatRows = await db
    .select()
    .from(schema.seats)
    .where(eq(schema.seats.libraryId, library.id));
  const seatByNumber = new Map(seatRows.map((s) => [s.number, s]));

  const names = [
    "Aarav Sharma", "Diya Verma", "Vivaan Gupta", "Ananya Singh", "Arjun Meena",
    "Ishita Yadav", "Kabir Khan", "Myra Joshi", "Reyansh Saini", "Saanvi Kumari",
    "Aditya Choudhary", "Kiara Rajput", "Ayaan Ali", "Navya Shekhawat", "Dhruv Jangir",
    "Pari Bhardwaj", "Krishna Prajapat", "Anika Dhaka", "Atharv Rathore", "Riya Mahla",
  ];

  const today = new Date();
  let studentIndex = 0;

  const specs: Array<{
    seat: number;
    slot: "full_time" | "ht_morning" | "ht_afternoon";
    joinedMonthsAgo: number;
    paidThrough: number;
    inactive?: boolean;
  }> = [
    { seat: 1, slot: "full_time", joinedMonthsAgo: 8, paidThrough: 8 },
    { seat: 2, slot: "full_time", joinedMonthsAgo: 5, paidThrough: 4 },
    { seat: 3, slot: "ht_morning", joinedMonthsAgo: 3, paidThrough: 3 },
    { seat: 3, slot: "ht_afternoon", joinedMonthsAgo: 2, paidThrough: 1 },
    { seat: 4, slot: "ht_morning", joinedMonthsAgo: 6, paidThrough: 6 },
    { seat: 5, slot: "ht_afternoon", joinedMonthsAgo: 1, paidThrough: 1 },
    { seat: 6, slot: "full_time", joinedMonthsAgo: 11, paidThrough: 9 },
    { seat: 7, slot: "full_time", joinedMonthsAgo: 2, paidThrough: 2 },
    { seat: 8, slot: "ht_morning", joinedMonthsAgo: 4, paidThrough: 4 },
    { seat: 8, slot: "ht_afternoon", joinedMonthsAgo: 4, paidThrough: 3 },
    { seat: 9, slot: "full_time", joinedMonthsAgo: 1, paidThrough: 0 },
    { seat: 10, slot: "ht_morning", joinedMonthsAgo: 7, paidThrough: 7 },
    { seat: 11, slot: "ht_afternoon", joinedMonthsAgo: 3, paidThrough: 2 },
    { seat: 12, slot: "full_time", joinedMonthsAgo: 9, paidThrough: 9 },
    { seat: 13, slot: "full_time", joinedMonthsAgo: 2, paidThrough: 2 },
    { seat: 14, slot: "ht_morning", joinedMonthsAgo: 5, paidThrough: 5 },
    { seat: 15, slot: "ht_afternoon", joinedMonthsAgo: 2, paidThrough: 2 },
    { seat: 16, slot: "full_time", joinedMonthsAgo: 4, paidThrough: 4 },
    { seat: 17, slot: "full_time", joinedMonthsAgo: 6, paidThrough: 5 },
    { seat: 18, slot: "ht_morning", joinedMonthsAgo: 1, paidThrough: 1, inactive: true },
  ];

  for (const spec of specs) {
    const fullName = names[studentIndex % names.length];
    studentIndex++;
    const joined = subMonths(today, spec.joinedMonthsAgo);
    joined.setDate(Math.min(joined.getDate(), 28));
    const joiningDate = toDateOnly(joined);
    const fee =
      spec.slot === "full_time"
        ? library.fullTimeFee
        : spec.slot === "ht_morning"
          ? library.htMorningFee
          : library.htAfternoonFee;

    const [student] = await db
      .insert(schema.students)
      .values({
        libraryId: library.id,
        fullName,
        mobile: `9${String(800000000 + studentIndex * 137).slice(0, 9)}`,
        joiningDate,
        status: spec.inactive ? "inactive" : "active",
      })
      .returning();

    const [membership] = await db
      .insert(schema.memberships)
      .values({
        libraryId: library.id,
        studentId: student.id,
        slot: spec.slot,
        feeAmount: fee,
        startedOn: joiningDate,
        status: spec.inactive ? "ended" : "active",
        endedOn: spec.inactive ? toDateOnly(today) : null,
      })
      .returning();

    if (!spec.inactive) {
      await db.insert(schema.seatAllocations).values({
        libraryId: library.id,
        seatId: seatByNumber.get(spec.seat)!.id,
        membershipId: membership.id,
        slot: spec.slot,
        startedOn: joiningDate,
      });
    }

    const periods = billingPeriods(
      parseDateOnly(joiningDate),
      spec.joinedMonthsAgo + 1,
    );
    let index = 0;
    for (const period of periods) {
      if (parseDateOnly(period.dueDate) > today) continue;
      const paid = index < spec.paidThrough;
      const overdue = !paid && parseDateOnly(period.dueDate) < today;

      const [due] = await db
        .insert(schema.feeDues)
        .values({
          libraryId: library.id,
          studentId: student.id,
          membershipId: membership.id,
          periodStart: period.periodStart,
          periodEnd: period.periodEnd,
          dueDate: period.dueDate,
          amount: fee,
          status: paid ? "paid" : overdue ? "overdue" : "pending",
          paidAt: paid ? parseDateOnly(period.dueDate) : null,
        })
        .returning();

      if (paid) {
        // Most payments land on the due date; the most recent cycle is paid
        // around today so the current-month dashboard is meaningful.
        const isLatestCycle = index === spec.paidThrough - 1;
        const paidAt = isLatestCycle
          ? new Date(
              today.getFullYear(),
              today.getMonth(),
              Math.max(1, today.getDate() - ((studentIndex * 3) % 9)),
              10 + (studentIndex % 8),
              (studentIndex * 7) % 60,
            )
          : parseDateOnly(period.dueDate);
        const [payment] = await db
          .insert(schema.payments)
          .values({
            libraryId: library.id,
            studentId: student.id,
            dueId: due.id,
            amount: fee,
            method: index % 3 === 0 ? "upi" : "cash",
            paidAt,
            recordedBy: ownerId,
          })
          .returning();
        await db
          .update(schema.feeDues)
          .set({ paymentId: payment.id })
          .where(eq(schema.feeDues.id, due.id));
      }
      index++;
    }
  }

  await db.insert(schema.notifications).values({
    libraryId: library.id,
    userId: ownerId,
    type: "system",
    title: "Welcome to STUDY OS",
    body: "Your library is ready. Add a student with Quick Add to begin.",
  });

  console.log(`✓ Seeded "${DEMO_LIBRARY_NAME}" with ${specs.length} students`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
