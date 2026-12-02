import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Armchair,
  CalendarDays,
  CheckCircle2,
  Clock,
  IndianRupee,
  MessageCircle,
  Phone,
  ReceiptIndianRupee,
  UserX,
} from "lucide-react";
import { requireLibrary } from "@/lib/session";
import {
  DomainError,
  getStudentDetail,
  slotLabel,
  type FeeDue,
} from "@/lib/domain";
import { formatINR } from "@/lib/money";
import { formatDate, formatDateShort, relativeDay } from "@/lib/utils";
import {
  Avatar,
  Badge,
  Button,
  Card,
  SectionTitle,
} from "@/components/ui/primitives";
import { MotionFade, PageHeader } from "@/components/app-shell";
import { PaymentButton } from "./payment-button";
import { StudentActions } from "./student-actions";

export const dynamic = "force-dynamic";

function dueTone(due: FeeDue): "success" | "warning" | "danger" | "neutral" {
  if (due.status === "paid") return "success";
  if (due.status === "overdue") return "danger";
  return "warning";
}

export default async function StudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { library } = await requireLibrary();
  const { id } = await params;

  let detail;
  try {
    detail = await getStudentDetail(library.id, id);
  } catch (error) {
    if (error instanceof DomainError) notFound();
    throw error;
  }

  const { student, activeMembership, seat, dues, payments, memberships } = detail;
  const outstanding = dues
    .filter((d) => d.status !== "paid")
    .reduce((sum, d) => sum + d.amount, 0);
  const overdue = dues
    .filter((d) => d.status === "overdue")
    .reduce((sum, d) => sum + d.amount, 0);

  const nextDue = dues
    .filter((d) => d.status !== "paid")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

  const whatsappText = nextDue
    ? encodeURIComponent(
        `Namaste ${student.fullName.split(" ")[0]}, this is ${library.name}. ` +
          `Your fee of ${formatINR(nextDue.amount)} was due on ${formatDate(nextDue.dueDate)}. ` +
          `Kindly pay at your convenience. Thank you.`,
      )
    : "";

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={student.fullName}
        subtitle={
          student.status === "active"
            ? `Joined ${formatDate(student.joiningDate)}`
            : `Inactive · joined ${formatDate(student.joiningDate)}`
        }
        back={{ href: "/students", label: "Students" }}
        action={
          <StudentActions
            studentId={student.id}
            fullName={student.fullName}
            mobile={student.mobile}
            isActive={student.status === "active"}
          />
        }
      />

      {/* Identity card */}
      <MotionFade>
        <Card raised className="relative overflow-hidden p-5 sm:p-6">
          <div className="ambient pointer-events-none absolute inset-0 opacity-70" />
          <div className="relative flex items-center gap-4">
            <Avatar name={student.fullName} size={60} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-[14px] text-ink-soft">
                <Phone className="h-3.5 w-3.5 text-muted" />
                <a href={`tel:${student.mobile}`} className="font-medium hover:text-accent">
                  {student.mobile}
                </a>
              </p>
              <p className="mt-1.5 flex items-center gap-2 text-[13px] text-muted">
                <CalendarDays className="h-3.5 w-3.5" />
                {formatDate(student.joiningDate)}
              </p>
            </div>
            {student.status === "inactive" ? (
              <Badge tone="outline">Inactive</Badge>
            ) : (
              <Badge tone="success">
                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                Active
              </Badge>
            )}
          </div>

          {activeMembership ? (
            <div className="relative mt-5 grid grid-cols-3 gap-3 border-t border-line pt-5">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
                  Slot
                </p>
                <p className="mt-1 text-[13px] font-semibold leading-tight text-ink">
                  {slotLabel(activeMembership.slot)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
                  Seat
                </p>
                <p className="mt-1 flex items-center gap-1 text-[15px] font-bold text-ink">
                  <Armchair className="h-4 w-4 text-accent" />
                  {seat ? `#${seat.number}` : "—"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
                  Monthly fee
                </p>
                <p className="mt-1 font-display text-[15px] font-bold tabular text-ink">
                  {formatINR(activeMembership.feeAmount)}
                </p>
              </div>
            </div>
          ) : (
            <div className="relative mt-5 rounded-2xl bg-surface-sunken/70 px-4 py-3 text-[13px] text-muted">
              No active membership. This student&apos;s history is preserved below.
            </div>
          )}
        </Card>
      </MotionFade>

      {/* Money summary */}
      <MotionFade delay={0.05}>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Card className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              Outstanding
            </p>
            <p
              className={`mt-2 font-display text-[24px] font-bold tabular ${
                outstanding > 0 ? "text-warning" : "text-success"
              }`}
            >
              {formatINR(outstanding)}
            </p>
            {overdue > 0 ? (
              <p className="mt-1 text-[12px] font-medium text-danger">
                {formatINR(overdue)} overdue
              </p>
            ) : (
              <p className="mt-1 text-[12px] text-muted">No overdue amount</p>
            )}
          </Card>
          <Card className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
              Lifetime paid
            </p>
            <p className="mt-2 font-display text-[24px] font-bold tabular text-ink">
              {formatINR(payments.reduce((sum, p) => sum + p.amount, 0))}
            </p>
            <p className="mt-1 text-[12px] text-muted">
              {payments.length} payment{payments.length === 1 ? "" : "s"}
            </p>
          </Card>
        </div>
      </MotionFade>

      {/* Actions */}
      {nextDue && student.status === "active" ? (
        <MotionFade delay={0.1}>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <PaymentButton
              dueId={nextDue.id}
              amount={nextDue.amount}
              label="Record payment"
            />
            <Button variant="outline" asChild>
              <a
                href={`https://wa.me/91${student.mobile}?text=${whatsappText}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="h-[17px] w-[17px]" strokeWidth={1.9} />
                Remind
              </a>
            </Button>
          </div>
        </MotionFade>
      ) : null}

      {/* Dues ledger */}
      <MotionFade delay={0.15}>
        <div className="mt-7">
          <SectionTitle
            title="Fee ledger"
            action={
              <span className="text-[12px] text-muted">
                {dues.length} period{dues.length === 1 ? "" : "s"}
              </span>
            }
          />
          <Card className="overflow-hidden">
            {dues.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">
                No fee periods yet.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {dues.map((due) => (
                  <li key={due.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        due.status === "paid"
                          ? "bg-success-soft text-success"
                          : due.status === "overdue"
                            ? "bg-danger-soft text-danger"
                            : "bg-warning-soft text-warning"
                      }`}
                    >
                      {due.status === "paid" ? (
                        <CheckCircle2 className="h-[18px] w-[18px]" strokeWidth={1.9} />
                      ) : (
                        <Clock className="h-[18px] w-[18px]" strokeWidth={1.9} />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-semibold text-ink">
                        {formatDateShort(due.periodStart)} – {formatDateShort(due.periodEnd)}
                      </p>
                      <p className="mt-0.5 text-[12px] text-muted">
                        {due.status === "paid" && due.paidAt
                          ? `Paid ${formatDate(due.paidAt)}`
                          : `Due ${formatDateShort(due.dueDate)} · ${relativeDay(due.dueDate)}`}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <div className="text-right">
                        <p className="text-[14px] font-bold tabular text-ink">
                          {formatINR(due.amount)}
                        </p>
                        <Badge tone={dueTone(due)} className="mt-1 capitalize">
                          {due.status}
                        </Badge>
                      </div>
                      {due.status !== "paid" ? (
                        <PaymentButton dueId={due.id} amount={due.amount} compact />
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </MotionFade>

      {/* Payment history */}
      {payments.length > 0 ? (
        <MotionFade delay={0.2}>
          <div className="mt-7">
            <SectionTitle title="Payment history" />
            <Card className="overflow-hidden">
              <ul className="divide-y divide-line">
                {payments.map((payment) => (
                  <li
                    key={payment.id}
                    className="flex items-center gap-3 px-4 py-3.5 sm:px-5"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-success-soft text-success">
                      <ReceiptIndianRupee className="h-[16px] w-[16px]" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-ink">
                        {payment.method === "upi" ? "UPI payment" : "Cash payment"}
                      </p>
                      <p className="mt-0.5 text-[12px] text-muted">
                        {formatDate(payment.paidAt)}
                        {payment.note ? ` · ${payment.note}` : ""}
                      </p>
                    </div>
                    <p className="font-display text-[15px] font-bold tabular text-ink">
                      {formatINR(payment.amount)}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </MotionFade>
      ) : null}

      {/* Membership history */}
      {memberships.length > 1 ? (
        <MotionFade delay={0.25}>
          <div className="mt-7">
            <SectionTitle title="Membership history" />
            <Card className="overflow-hidden">
              <ul className="divide-y divide-line">
                {memberships.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-semibold text-ink">
                        {slotLabel(m.slot)}
                      </p>
                      <p className="mt-0.5 text-[12px] text-muted">
                        {formatDateShort(m.startedOn)} –{" "}
                        {m.endedOn ? formatDateShort(m.endedOn) : "present"}
                      </p>
                    </div>
                    <Badge tone={m.status === "active" ? "accent" : "outline"}>
                      {m.status === "active" ? "Current" : "Ended"}
                    </Badge>
                    <p className="text-[13px] font-bold tabular text-ink-soft">
                      {formatINR(m.feeAmount)}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </MotionFade>
      ) : null}

      {student.status === "active" ? (
        <p className="mt-8 flex items-center justify-center gap-2 text-[12px] text-faint">
          <UserX className="h-3.5 w-3.5" />
          Slot changes are handled by marking inactive and re-admitting.
        </p>
      ) : null}
    </div>
  );
}
