import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import {
  AlertCircle,
  ArrowDownLeft,
  Armchair,
  ArrowRight,
  Banknote,
  IndianRupee,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { requireLibrary } from "@/lib/session";
import {
  getDashboard,
  listDues,
  runDueSweep,
  unreadNotificationCount,
} from "@/lib/domain";
import { formatINR } from "@/lib/money";
import { formatDateShort } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  SectionTitle,
} from "@/components/ui/primitives";
import { MotionFade, NotificationBell, PageHeader } from "@/components/app-shell";
import { CountUp } from "@/components/motion";
import { ProgressBar } from "@/components/progress-bar";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { library } = await requireLibrary();

  // Self-healing sweep: dues and overdue states are always current, even if a
  // scheduled job was missed. Idempotent and cheap.
  await runDueSweep(library.id);

  const [data, overdueDues, unreadCount] = await Promise.all([
    getDashboard(library.id),
    listDues(library.id, "overdue"),
    unreadNotificationCount(library.id),
  ]);

  const occupancy = data.totalSeats
    ? Math.round((data.occupiedSeats / data.totalSeats) * 100)
    : 0;

  const trialDays = library.trialEndsAt
    ? Math.max(
        0,
        Math.ceil(
          // Server-rendered request-time trial calculation, not client render state.
          // eslint-disable-next-line react-hooks/purity
          (new Date(library.trialEndsAt).getTime() - Date.now()) / 86_400_000,
        ),
      )
    : null;

  const metrics = [
    {
      label: "Active students",
      value: data.activeStudents,
      format: "number" as const,
      icon: Users,
      href: "/students",
      tone: "text-accent",
    },
    {
      label: "Seat occupancy",
      value: occupancy,
      format: "percent" as const,
      icon: Armchair,
      href: "/seats",
      sub: `${data.occupiedSeats} of ${data.totalSeats} seats`,
      tone: "text-accent",
    },
    {
      label: "Collected this month",
      value: data.monthCollection,
      format: "inr" as const,
      icon: TrendingUp,
      href: "/fees",
      tone: "text-success",
    },
    {
      label: "Total outstanding",
      value: data.totalDues,
      format: "inr" as const,
      icon: Wallet,
      href: "/fees?filter=pending",
      tone: "text-warning",
    },
  ];

  return (
    <div>
      <PageHeader
        title={`Namaste, ${library.name.split(" ")[0]}`}
        subtitle="Here's how your library is doing today."
        action={<NotificationBell unreadCount={unreadCount} />}
      />

      {library.planStatus === "trial" && trialDays !== null ? (
        <MotionFade>
          <div className="mb-5 flex items-center gap-3 rounded-2xl border border-accent/25 bg-accent-soft px-4 py-3">
            <Sparkles className="h-[18px] w-[18px] shrink-0 text-accent" />
            <p className="text-[13px] leading-snug text-accent-ink">
              <span className="font-semibold">{trialDays} days left</span> in your
              free trial. Every feature is unlocked.
            </p>
          </div>
        </MotionFade>
      ) : null}

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map((metric, i) => (
          <MotionFade key={metric.label} delay={i * 0.05}>
            <Link href={metric.href} className="block h-full">
              <Card className="group h-full p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-sunken text-muted transition-colors group-hover:text-accent">
                    <metric.icon className="h-[17px] w-[17px]" strokeWidth={1.8} />
                  </span>
                  <ArrowRight className="h-4 w-4 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
                </div>
                <p className="font-display text-[23px] font-bold leading-none tracking-tight tabular sm:text-[26px]">
                  <CountUp value={metric.value} format={metric.format} />
                </p>
                <p className="mt-2 text-[12px] font-medium text-muted">
                  {metric.label}
                </p>
                {metric.sub ? (
                  <p className="mt-0.5 text-[11px] text-faint">{metric.sub}</p>
                ) : null}
              </Card>
            </Link>
          </MotionFade>
        ))}
      </div>

      {/* Overdue banner */}
      {data.overdue > 0 ? (
        <MotionFade delay={0.2}>
          <Link href="/fees?filter=overdue" className="mt-4 block">
            <Card className="flex items-center gap-4 border-danger/20 bg-danger-soft/60 p-4 transition-transform active:scale-[0.99]">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-danger/12 text-danger">
                <AlertCircle className="h-5 w-5" strokeWidth={1.9} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-ink">
                  {formatINR(data.overdue)} overdue
                </p>
                <p className="mt-0.5 truncate text-[12px] text-muted">
                  {overdueDues.length} student{overdueDues.length === 1 ? "" : "s"}{" "}
                  need a fee reminder
                </p>
              </div>
              <Button size="sm" variant="outline" className="shrink-0">
                View
              </Button>
            </Card>
          </Link>
        </MotionFade>
      ) : null}

      <div className="mt-7 grid gap-6 lg:grid-cols-5">
        {/* Recent payments */}
        <MotionFade delay={0.25} className="lg:col-span-3">
          <SectionTitle
            title="Recent payments"
            action={
              <Link
                href="/fees"
                className="text-[12px] font-semibold text-accent hover:underline"
              >
                View all
              </Link>
            }
          />
          <Card className="overflow-hidden">
            {data.recentPayments.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <Banknote className="mx-auto mb-3 h-6 w-6 text-faint" />
                <p className="text-sm text-muted">
                  No payments recorded yet. They&apos;ll appear here instantly.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {data.recentPayments.map(({ payment, studentName }) => (
                  <li
                    key={payment.id}
                    className="flex items-center gap-3 px-4 py-3.5 sm:px-5"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
                      <ArrowDownLeft className="h-[17px] w-[17px]" strokeWidth={2} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-ink">
                        {studentName}
                      </p>
                      <p className="mt-0.5 text-[12px] text-muted">
                        {payment.method === "upi" ? "UPI" : "Cash"} ·{" "}
                        {formatDistanceToNow(new Date(payment.paidAt), {
                          addSuffix: true,
                        })}
                      </p>
                    </div>
                    <p className="font-display text-[15px] font-bold tabular text-ink">
                      {formatINR(payment.amount)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </MotionFade>

        {/* Occupancy panel */}
        <MotionFade delay={0.3} className="lg:col-span-2">
          <SectionTitle title="Seat occupancy" />
          <Card className="p-5">
            <div className="flex items-end justify-between">
              <div>
                <p className="font-display text-[36px] font-bold leading-none tabular">
                  {occupancy}%
                </p>
                <p className="mt-1.5 text-[12px] text-muted">
                  {data.occupiedSeats} occupied · {data.totalSeats - data.occupiedSeats}{" "}
                  free
                </p>
              </div>
              <Armchair className="h-8 w-8 text-accent/70" strokeWidth={1.5} />
            </div>
            <ProgressBar value={occupancy} className="mt-5" />
            <div className="mt-5 space-y-2.5">
              {overdueDues.slice(0, 3).map(({ due, student }) => (
                <Link
                  key={due.id}
                  href={`/students/${student.id}`}
                  className="flex items-center justify-between rounded-xl bg-surface-sunken/70 px-3 py-2.5 transition-colors hover:bg-surface-sunken"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-ink">
                      {student.fullName}
                    </p>
                    <p className="text-[11px] text-danger">
                      Due {formatDateShort(due.dueDate)}
                    </p>
                  </div>
                  <Badge tone="danger">{formatINR(due.amount)}</Badge>
                </Link>
              ))}
              {overdueDues.length === 0 ? (
                <p className="rounded-xl bg-success-soft/70 px-3 py-3 text-center text-[13px] font-medium text-success">
                  Every fee is on track. Beautiful.
                </p>
              ) : null}
            </div>
          </Card>
        </MotionFade>
      </div>

      {/* Quick links */}
      <MotionFade delay={0.35}>
        <div className="mt-7 grid grid-cols-3 gap-3">
          {[
            { href: "/students", icon: Users, label: "Students" },
            { href: "/seats", icon: Armchair, label: "Seats" },
            { href: "/fees", icon: IndianRupee, label: "Collect fee" },
          ].map((link) => (
            <Link key={link.href} href={link.href}>
              <Card className="flex flex-col items-center gap-2 p-4 text-center transition-all active:scale-[0.97] hover:border-accent/40">
                <link.icon className="h-5 w-5 text-accent" strokeWidth={1.7} />
                <span className="text-[12px] font-semibold text-ink-soft">
                  {link.label}
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </MotionFade>
    </div>
  );
}
