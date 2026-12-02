import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * Library Manager data model.
 *
 * Money is always integer minor units (paise). Dates that represent a
 * library's calendar day are `date`, never timestamps. Every business row
 * carries `library_id` for tenant isolation.
 */

export const slotEnum = pgEnum("slot", [
  "full_time",
  "ht_morning",
  "ht_afternoon",
]);
export const studentStatusEnum = pgEnum("student_status", [
  "active",
  "inactive",
]);
export const membershipStatusEnum = pgEnum("membership_status", [
  "active",
  "ended",
]);
export const dueStatusEnum = pgEnum("due_status", [
  "pending",
  "paid",
  "overdue",
]);
export const paymentMethodEnum = pgEnum("payment_method", [
  "cash",
  "upi",
  "gateway",
]);
export const planStatusEnum = pgEnum("plan_status", [
  "trial",
  "active",
  "expired",
]);

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable(
  "users",
  {
    id: id(),
    googleSub: text("google_sub"),
    email: text("email").notNull(),
    name: text("name"),
    avatarUrl: text("avatar_url"),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("users_google_sub_key").on(t.googleSub),
    uniqueIndex("users_email_key").on(t.email),
  ],
);

export const libraries = pgTable(
  "libraries",
  {
    id: id(),
    ownerUserId: uuid("owner_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    logoUrl: text("logo_url"),
    phone: text("phone"),
    email: text("email"),
    address: text("address"),
    city: text("city"),
    state: text("state"),
    timezone: text("timezone").notNull().default("Asia/Calcutta"),
    currency: text("currency").notNull().default("INR"),
    seatCount: integer("seat_count").notNull().default(0),
    fullTimeFee: integer("full_time_fee").notNull().default(0),
    htMorningFee: integer("ht_morning_fee").notNull().default(0),
    htAfternoonFee: integer("ht_afternoon_fee").notNull().default(0),
    onboardingComplete: boolean("onboarding_complete").notNull().default(false),
    planStatus: planStatusEnum("plan_status").notNull().default("trial"),
    trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("libraries_owner_key").on(t.ownerUserId)],
);

export const seats = pgTable(
  "seats",
  {
    id: id(),
    libraryId: uuid("library_id")
      .notNull()
      .references(() => libraries.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("seats_library_number_key").on(t.libraryId, t.number),
    index("seats_library_idx").on(t.libraryId),
  ],
);

export const students = pgTable(
  "students",
  {
    id: id(),
    libraryId: uuid("library_id")
      .notNull()
      .references(() => libraries.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    mobile: text("mobile").notNull(),
    joiningDate: date("joining_date").notNull(),
    status: studentStatusEnum("status").notNull().default("active"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    // A mobile number can belong to at most one ACTIVE student per library.
    uniqueIndex("students_active_mobile_key")
      .on(t.libraryId, t.mobile)
      .where(sql`status = 'active'`),
    index("students_library_status_idx").on(t.libraryId, t.status),
    index("students_library_name_idx").on(t.libraryId, t.fullName),
  ],
);

export const memberships = pgTable(
  "memberships",
  {
    id: id(),
    libraryId: uuid("library_id")
      .notNull()
      .references(() => libraries.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    slot: slotEnum("slot").notNull(),
    // Fee locked at admission/re-admission time; library fee edits never
    // retroactively change an existing membership.
    feeAmount: integer("fee_amount").notNull(),
    startedOn: date("started_on").notNull(),
    endedOn: date("ended_on"),
    status: membershipStatusEnum("status").notNull().default("active"),
    createdAt: createdAt(),
  },
  (t) => [
    // One active membership per student.
    uniqueIndex("memberships_active_student_key")
      .on(t.studentId)
      .where(sql`status = 'active'`),
    index("memberships_library_status_idx").on(t.libraryId, t.status),
  ],
);

export const seatAllocations = pgTable(
  "seat_allocations",
  {
    id: id(),
    libraryId: uuid("library_id")
      .notNull()
      .references(() => libraries.id, { onDelete: "cascade" }),
    seatId: uuid("seat_id")
      .notNull()
      .references(() => seats.id, { onDelete: "cascade" }),
    membershipId: uuid("membership_id")
      .notNull()
      .references(() => memberships.id, { onDelete: "cascade" }),
    slot: slotEnum("slot").notNull(),
    startedOn: date("started_on").notNull(),
    endedOn: date("ended_on"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [
    // Same-slot double booking is impossible.
    uniqueIndex("seat_allocations_seat_slot_active_key")
      .on(t.seatId, t.slot)
      .where(sql`is_active`),
    // Full Time excludes any other active allocation on that seat.
    uniqueIndex("seat_allocations_seat_fulltime_active_key")
      .on(t.seatId)
      .where(sql`is_active and slot = 'full_time'`),
    index("seat_allocations_library_active_idx").on(t.libraryId, t.isActive),
    index("seat_allocations_membership_idx").on(t.membershipId),
  ],
);

export const feeDues = pgTable(
  "fee_dues",
  {
    id: id(),
    libraryId: uuid("library_id")
      .notNull()
      .references(() => libraries.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    membershipId: uuid("membership_id")
      .notNull()
      .references(() => memberships.id, { onDelete: "cascade" }),
    periodStart: date("period_start").notNull(),
    periodEnd: date("period_end").notNull(),
    dueDate: date("due_date").notNull(),
    amount: integer("amount").notNull(),
    status: dueStatusEnum("status").notNull().default("pending"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    paymentId: uuid("payment_id"),
    createdAt: createdAt(),
  },
  (t) => [
    // A due is generated at most once per membership per billing period.
    uniqueIndex("fee_dues_membership_period_key").on(
      t.membershipId,
      t.periodStart,
    ),
    index("fee_dues_library_status_idx").on(t.libraryId, t.status),
    index("fee_dues_library_due_date_idx").on(t.libraryId, t.dueDate),
    index("fee_dues_student_idx").on(t.studentId),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: id(),
    libraryId: uuid("library_id")
      .notNull()
      .references(() => libraries.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    dueId: uuid("due_id")
      .notNull()
      .references(() => feeDues.id, { onDelete: "restrict" }),
    amount: integer("amount").notNull(),
    method: paymentMethodEnum("method").notNull(),
    gatewayRef: text("gateway_ref"),
    note: text("note"),
    paidAt: timestamp("paid_at", { withTimezone: true }).notNull().defaultNow(),
    recordedBy: uuid("recorded_by").references(() => users.id),
    createdAt: createdAt(),
  },
  (t) => [
    // A due can be paid at most once.
    uniqueIndex("payments_due_key").on(t.dueId),
    uniqueIndex("payments_gateway_ref_key")
      .on(t.gatewayRef)
      .where(sql`gateway_ref is not null`),
    index("payments_library_paid_at_idx").on(t.libraryId, t.paidAt),
    index("payments_student_idx").on(t.studentId),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    libraryId: uuid("library_id")
      .notNull()
      .references(() => libraries.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    body: text("body"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    index("notifications_library_created_idx").on(t.libraryId, t.createdAt),
  ],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: id(),
    libraryId: uuid("library_id")
      .notNull()
      .references(() => libraries.id, { onDelete: "cascade" }),
    actorUserId: uuid("actor_user_id").references(() => users.id),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: uuid("entity_id"),
    metadata: jsonb("metadata"),
    createdAt: createdAt(),
  },
  (t) => [index("audit_logs_library_created_idx").on(t.libraryId, t.createdAt)],
);

export type Slot = (typeof slotEnum.enumValues)[number];
export type User = typeof users.$inferSelect;
export type Library = typeof libraries.$inferSelect;
export type Seat = typeof seats.$inferSelect;
export type Student = typeof students.$inferSelect;
export type Membership = typeof memberships.$inferSelect;
export type SeatAllocation = typeof seatAllocations.$inferSelect;
export type FeeDue = typeof feeDues.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
