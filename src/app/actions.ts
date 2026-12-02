"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { libraries, seats, students } from "@/db/schema";
import {
  DomainError,
  admitStudent,
  markAllNotificationsRead,
  recordPayment,
  runDueSweep,
  setStudentInactive,
} from "@/lib/domain";
import { requireLibrary, requireSession } from "@/lib/session";
import { rupeesToPaise } from "@/lib/money";

type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function toError(error: unknown): ActionResult<never> {
  if (error instanceof DomainError) {
    return { ok: false, error: error.message };
  }
  console.error(error);
  return { ok: false, error: "Something went wrong. Please try again." };
}

// ---------------------------------------------------------------------------
// Admission
// ---------------------------------------------------------------------------

const admitSchema = z.object({
  fullName: z.string().min(2).max(120),
  mobile: z.string().min(10).max(16),
  joiningDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot: z.enum(["full_time", "ht_morning", "ht_afternoon"]),
  seatId: z.string().uuid(),
});

export async function admitStudentAction(
  input: z.input<typeof admitSchema>,
): Promise<ActionResult<{ studentId: string }>> {
  try {
    const { user, library } = await requireLibrary();
    const parsed = admitSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Please check the details and try again." };
    }
    const { student } = await admitStudent({
      libraryId: library.id,
      actorUserId: user.id,
      ...parsed.data,
    });
    revalidatePath("/dashboard");
    revalidatePath("/students");
    revalidatePath("/seats");
    revalidatePath("/fees");
    return { ok: true, data: { studentId: student.id } };
  } catch (error) {
    return toError(error);
  }
}

export async function setStudentInactiveAction(
  studentId: string,
): Promise<ActionResult> {
  try {
    const { user, library } = await requireLibrary();
    await setStudentInactive({
      libraryId: library.id,
      actorUserId: user.id,
      studentId,
    });
    revalidatePath("/students");
    revalidatePath(`/students/${studentId}`);
    revalidatePath("/seats");
    revalidatePath("/dashboard");
    return { ok: true, data: undefined };
  } catch (error) {
    return toError(error);
  }
}

// ---------------------------------------------------------------------------
// Payments
// ---------------------------------------------------------------------------

const paymentSchema = z.object({
  dueId: z.string().uuid(),
  method: z.enum(["cash", "upi"]),
  note: z.string().max(300).optional(),
});

export async function recordPaymentAction(
  input: z.input<typeof paymentSchema>,
): Promise<ActionResult<{ paymentId: string }>> {
  try {
    const { user, library } = await requireLibrary();
    const parsed = paymentSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Invalid payment details." };
    }
    const payment = await recordPayment({
      libraryId: library.id,
      actorUserId: user.id,
      ...parsed.data,
    });
    revalidatePath("/dashboard");
    revalidatePath("/fees");
    revalidatePath("/students");
    return { ok: true, data: { paymentId: payment.id } };
  } catch (error) {
    return toError(error);
  }
}

export async function markNotificationsReadAction(): Promise<ActionResult> {
  try {
    const { library } = await requireLibrary();
    await markAllNotificationsRead(library.id);
    revalidatePath("/notifications");
    revalidatePath("/dashboard");
    return { ok: true, data: undefined };
  } catch (error) {
    return toError(error);
  }
}

// ---------------------------------------------------------------------------
// Onboarding & settings
// ---------------------------------------------------------------------------

const onboardingSchema = z.object({
  name: z.string().min(2).max(120),
  phone: z.string().min(10).max(16),
  email: z.string().email().max(160).optional().or(z.literal("")),
  address: z.string().max(300).optional().or(z.literal("")),
  city: z.string().max(80).optional().or(z.literal("")),
  state: z.string().max(80).optional().or(z.literal("")),
  seatCount: z.coerce.number().int().min(1).max(2000),
  fullTimeFee: z.coerce.number().min(0).max(1_000_000),
  htMorningFee: z.coerce.number().min(0).max(1_000_000),
  htAfternoonFee: z.coerce.number().min(0).max(1_000_000),
});

export async function saveOnboardingAction(
  input: z.input<typeof onboardingSchema>,
): Promise<ActionResult> {
  try {
    const { user } = await requireSession();
    const parsed = onboardingSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Please check the details.",
      };
    }
    const data = parsed.data;

    const existing = await db
      .select()
      .from(libraries)
      .where(eq(libraries.ownerUserId, user.id))
      .limit(1);

    if (existing.length === 0) {
      const [library] = await db
        .insert(libraries)
        .values({
          ownerUserId: user.id,
          name: data.name.trim(),
          phone: data.phone.replace(/\D/g, ""),
          email: data.email || null,
          address: data.address || null,
          city: data.city || null,
          state: data.state || null,
          seatCount: data.seatCount,
          fullTimeFee: rupeesToPaise(data.fullTimeFee),
          htMorningFee: rupeesToPaise(data.htMorningFee),
          htAfternoonFee: rupeesToPaise(data.htAfternoonFee),
          onboardingComplete: true,
          trialEndsAt: new Date(Date.now() + 14 * 86_400_000),
        })
        .returning();

      await db.insert(seats).values(
        Array.from({ length: data.seatCount }, (_, i) => ({
          libraryId: library.id,
          number: i + 1,
        })),
      );
    } else {
      await db
        .update(libraries)
        .set({
          name: data.name.trim(),
          phone: data.phone.replace(/\D/g, ""),
          email: data.email || null,
          address: data.address || null,
          city: data.city || null,
          state: data.state || null,
          fullTimeFee: rupeesToPaise(data.fullTimeFee),
          htMorningFee: rupeesToPaise(data.htMorningFee),
          htAfternoonFee: rupeesToPaise(data.htAfternoonFee),
        })
        .where(eq(libraries.ownerUserId, user.id));
    }

    revalidatePath("/dashboard");
    revalidatePath("/settings");
    return { ok: true, data: undefined };
  } catch (error) {
    return toError(error);
  }
}

export async function updateLibraryProfileAction(
  input: z.input<typeof onboardingSchema>,
): Promise<ActionResult> {
  return saveOnboardingAction(input);
}

export async function addSeatsAction(count: number): Promise<ActionResult> {
  try {
    const { library } = await requireLibrary();
    const next = Math.floor(count);
    if (!Number.isFinite(next) || next < 1 || next > 500) {
      return { ok: false, error: "Enter a number between 1 and 500." };
    }
    const current = await db
      .select({ number: seats.number })
      .from(seats)
      .where(eq(seats.libraryId, library.id));
    const maxNumber = current.reduce((max, s) => Math.max(max, s.number), 0);

    await db.insert(seats).values(
      Array.from({ length: next }, (_, i) => ({
        libraryId: library.id,
        number: maxNumber + i + 1,
      })),
    );
    await db
      .update(libraries)
      .set({ seatCount: maxNumber + next })
      .where(eq(libraries.id, library.id));

    revalidatePath("/seats");
    revalidatePath("/settings");
    return { ok: true, data: undefined };
  } catch (error) {
    return toError(error);
  }
}

export async function updateStudentAction(input: {
  studentId: string;
  fullName: string;
  mobile: string;
}): Promise<ActionResult> {
  try {
    const { library } = await requireLibrary();
    const fullName = input.fullName.trim();
    const mobile = input.mobile.replace(/\D/g, "");
    if (fullName.length < 2) {
      return { ok: false, error: "Please enter the student's full name." };
    }
    if (mobile.length < 10 || mobile.length > 15) {
      return { ok: false, error: "Please enter a valid mobile number." };
    }

    const [duplicate] = await db
      .select({ id: students.id })
      .from(students)
      .where(
        and(
          eq(students.libraryId, library.id),
          eq(students.mobile, mobile),
          eq(students.status, "active"),
        ),
      )
      .limit(1);
    if (duplicate && duplicate.id !== input.studentId) {
      return {
        ok: false,
        error: "An active student already uses this mobile number.",
      };
    }

    await db
      .update(students)
      .set({ fullName, mobile, updatedAt: new Date() })
      .where(
        and(
          eq(students.id, input.studentId),
          eq(students.libraryId, library.id),
        ),
      );

    revalidatePath(`/students/${input.studentId}`);
    revalidatePath("/students");
    return { ok: true, data: undefined };
  } catch (error) {
    return toError(error);
  }
}

export async function sweepDuesAction(): Promise<ActionResult> {
  try {
    const { library } = await requireLibrary();
    await runDueSweep(library.id);
    revalidatePath("/dashboard");
    revalidatePath("/fees");
    return { ok: true, data: undefined };
  } catch (error) {
    return toError(error);
  }
}
