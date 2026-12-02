import Link from "next/link";
import { format } from "date-fns";
import {
  CheckCircle2,
  Clock,
  MessageCircle,
  ReceiptIndianRupee,
  Wallet,
} from "lucide-react";
import { requireLibrary } from "@/lib/session";
import {
  getDashboard,
  listDues,
  runDueSweep,
  type DueRow,
} from "@/lib/domain";
import { formatINR } from "@/lib/money";
import { formatDate, formatDateShort, relativeDay } from "@/lib/utils";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
} from "@/components/ui/primitives";
import { MotionFade, PageHeader } from "@/components/app-shell";
import { PaymentButton } from "@/app/(app)/students/[id]/payment-button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Fees" };

const FILTERS = [
  { id: "overdue", label: "Overdue" },
  { id: "pending", label: "Pending" },
  { id: "paid", label: "Paid" },
  { id: "all", label: "All" },
] as const;

export default async function FeesPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; q?: string }>;
}) {
  const { library } = await requireLibrary();
  const params = await searchParams;
  const filter = (params.filter ?? "overdue") as (typeof FILTERS)[number]["id"];
  const query = (params.q ?? "").trim().toLowerCase();

  await runDueSweep(library.id);

  const [dashboard, allDues] = await Promise.all([
    getDashboard(library.id),
    listDues(library.id),
  ]);

  const counts = {
    overdue: allDues.filter((d) => d.due.status === "overdue").length,
    pending: allDues.filter((d) => d.due.status === "pending").length,
    paid: allDues.filter((d) => d.due.status === "paid").length,
    all: allDues.length,
  };

  let rows: DueRow[] = allDues.filter((d) => {
    if (filter === "all") return true;
    return d.due.status === filter;
  });

  if (query) {
    rows = rows.filter(({ student }) =>
      student.fullName.toLowerCase().includes(query),
    );
  }

  if (filter === "paid") {
    rows = [...rows].sort((a, b) =>
      (b.due.paidAt?.toString() ?? "").localeCompare(a.due.paidAt?.toString() ?? ""),
    );
  }

  return (
    <div>
      <PageHeader
        title="Fees"
        subtitle={`${format(new Date(), "MMMM yyyy")} · ${formatINR(dashboard.monthCollection)} collected`}
      />

      {/* Summary */}
      <MotionFade>
        <div className="mb-5 grid grid-cols-3 gap-2.5">
          <Card className="p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
              Collected
            </p>
            <p className="mt-1.5 font-display text-[18px] font-bold tabular text-success sm:text-[20px]">
              {formatINR(dashboard.monthCollection)}
            </p>
            <p className="mt-0.5 text-[10px] text-faint">This month</p>
          </Card>
          <Card className="p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
              Pending
            </p>
            <p className="mt-1.5 font-display text-[18px] font-bold tabular text-warning sm:text-[20px]">
              {formatINR(
                allDues
                  .filter((d) => d.due.status === "pending")
                  .reduce((sum, d) => sum + d.due.amount, 0),
              )}
            </p>
            <p className="mt-0.5 text-[10px] text-faint">{counts.pending} dues</p>
          </Card>
          <Card className="p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
              Overdue
            </p>
            <p className="mt-1.5 font-display text-[18px] font-bold tabular text-danger sm:text-[20px]">
              {formatINR(dashboard.overdue)}
            </p>
            <p className="mt-0.5 text-[10px] text-faint">{counts.overdue} dues</p>
          </Card>
        </div>
      </MotionFade>

      {/* Filters */}
      <MotionFade delay={0.05}>
        <div
          className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1"
          role="group"
          aria-label="Fee status filters"
        >
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <Link
                key={f.id}
                href={`/fees?filter=${f.id}`}
                className={`shrink-0 rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors ${
                  active
                    ? "border-ink bg-ink text-background dark:border-accent dark:bg-accent dark:text-accent-ink"
                    : "border-line-strong bg-surface text-ink-soft hover:bg-surface-sunken"
                }`}
              >
                {f.label} · {counts[f.id]}
              </Link>
            );
          })}
        </div>
      </MotionFade>

      {/* List */}
      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={
              filter === "overdue" ? (
                <CheckCircle2 className="h-6 w-6 text-success" />
              ) : (
                <ReceiptIndianRupee className="h-6 w-6" />
              )
            }
            title={
              filter === "overdue"
                ? "Nothing overdue"
                : filter === "pending"
                  ? "No pending dues"
                  : filter === "paid"
                    ? "No payments yet"
                    : "No fee records"
            }
            description={
              filter === "overdue"
                ? "Every student is on track. Your collection discipline is working."
                : "Fee dues appear here automatically on each student's billing date."
            }
          />
        </Card>
      ) : (
        <div className="space-y-2.5">
          {rows.map(({ due, student }, index) => {
            const reminder = encodeURIComponent(
              `Namaste ${student.fullName.split(" ")[0]}, this is ${library.name}. ` +
                `Your fee of ${formatINR(due.amount)} was due on ${formatDate(due.dueDate)}. ` +
                `Kindly pay at your convenience. Thank you.`,
            );
            return (
              <MotionFade key={due.id} delay={Math.min(index * 0.025, 0.25)}>
                <Card className="p-4">
                  <div className="flex items-center gap-3">
                    <Link
                      href={`/students/${student.id}`}
                      className="shrink-0"
                      aria-label={`View ${student.fullName}`}
                    >
                      <Avatar name={student.fullName} size={42} />
                    </Link>
                    <Link href={`/students/${student.id}`} className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-ink">
                        {student.fullName}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted">
                        <Clock className="h-3 w-3" />
                        {due.status === "paid"
                          ? `Paid ${due.paidAt ? formatDateShort(due.paidAt) : ""}`
                          : `${relativeDay(due.dueDate)} · ${formatDateShort(due.dueDate)}`}
                      </p>
                    </Link>
                    <div className="shrink-0 text-right">
                      <p className="font-display text-[16px] font-bold tabular text-ink">
                        {formatINR(due.amount)}
                      </p>
                      <Badge
                        tone={
                          due.status === "paid"
                            ? "success"
                            : due.status === "overdue"
                              ? "danger"
                              : "warning"
                        }
                        className="mt-1 capitalize"
                      >
                        {due.status}
                      </Badge>
                    </div>
                  </div>

                  {due.status !== "paid" ? (
                    <div className="mt-3 flex gap-2 border-t border-line pt-3">
                      <div className="flex-1">
                        <PaymentButton dueId={due.id} amount={due.amount} compact />
                      </div>
                      <a
                        href={`https://wa.me/91${student.mobile}?text=${reminder}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-[13px] font-medium text-ink transition-colors hover:bg-surface-sunken"
                      >
                        <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.9} />
                        WhatsApp
                      </a>
                    </div>
                  ) : null}
                </Card>
              </MotionFade>
            );
          })}
        </div>
      )}

      <MotionFade delay={0.2}>
        <Card className="mt-6 flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <Wallet className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </span>
          <p className="text-[13px] leading-relaxed text-muted">
            Dues are generated automatically on each student&apos;s joining-date
            anniversary and become overdue the day after. Reminders open WhatsApp
            with a prepared message — you stay in control of sending.
          </p>
        </Card>
      </MotionFade>
    </div>
  );
}
