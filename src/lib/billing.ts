import { addMonths, differenceInCalendarDays, format } from "date-fns";

/**
 * Anniversary billing, computed on pure calendar dates.
 *
 * A student who joins on the 31st is billed on the last day of shorter
 * months (28/29 Feb, 30 Apr …) and back on the 31st when the month has one.
 * This is the standard "clamp to month end" rule used by card networks.
 */

export const toDateOnly = (d: Date): string => format(d, "yyyy-MM-dd");

export const parseDateOnly = (s: string): Date => {
  const [y, m, day] = s.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, day ?? 1);
};

const daysInMonth = (year: number, monthIndex: number) =>
  new Date(year, monthIndex + 1, 0).getDate();

/** The billing date in the month `monthsAhead` months after `anchor`. */
export function anniversaryDate(anchor: Date, monthsAhead: number): Date {
  const target = addMonths(new Date(anchor.getFullYear(), anchor.getMonth(), 1), monthsAhead);
  const day = Math.min(
    anchor.getDate(),
    daysInMonth(target.getFullYear(), target.getMonth()),
  );
  return new Date(target.getFullYear(), target.getMonth(), day);
}

/**
 * The first `count` billing periods for a membership starting on `anchor`.
 * Period N runs [anniversary(N), anniversary(N+1) - 1 day]; the due date is
 * the first day of the period (fees are collected in advance).
 */
export function billingPeriods(
  anchor: Date,
  count: number,
  fromIndex = 0,
): Array<{ periodStart: string; periodEnd: string; dueDate: string; index: number }> {
  const periods = [];
  for (let i = fromIndex; i < fromIndex + count; i++) {
    const start = anniversaryDate(anchor, i);
    const next = anniversaryDate(anchor, i + 1);
    const end = new Date(next.getTime() - 24 * 60 * 60 * 1000);
    periods.push({
      index: i,
      periodStart: toDateOnly(start),
      periodEnd: toDateOnly(end),
      dueDate: toDateOnly(start),
    });
  }
  return periods;
}

/** Index of the period that contains `today` for a membership anchored at `anchor`. */
export function currentPeriodIndex(anchor: Date, today: Date): number {
  let i = 0;
  // Bounded loop: memberships are monthly; 1200 iterations = 100 years.
  while (i < 1200) {
    const next = anniversaryDate(anchor, i + 1);
    if (differenceInCalendarDays(today, next) < 0) return i;
    i++;
  }
  return i;
}

export function isOverdue(dueDate: string, today: Date): boolean {
  return differenceInCalendarDays(today, parseDateOnly(dueDate)) > 0;
}
