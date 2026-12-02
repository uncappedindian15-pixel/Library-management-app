import Link from "next/link";
import { Armchair, ChevronRight, Search, UserPlus, Users } from "lucide-react";
import { requireLibrary } from "@/lib/session";
import { listStudentsWithDues, slotLabel } from "@/lib/domain";
import { formatINR } from "@/lib/money";
import { Avatar, Badge, Card, EmptyState } from "@/components/ui/primitives";
import { MotionFade, PageHeader } from "@/components/app-shell";
import { StudentsSearch } from "./students-search";

export const dynamic = "force-dynamic";

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filter?: string }>;
}) {
  const { library } = await requireLibrary();
  const params = await searchParams;
  const students = await listStudentsWithDues(library.id);

  const query = (params.q ?? "").trim().toLowerCase();
  const filter = params.filter ?? "active";

  const filtered = students.filter((s) => {
    if (filter === "active" && s.status !== "active") return false;
    if (filter === "inactive" && s.status !== "inactive") return false;
    if (filter === "due" && s.outstanding === 0) return false;
    if (!query) return true;
    return (
      s.fullName.toLowerCase().includes(query) ||
      s.mobile.includes(query) ||
      String(s.seatNumber ?? "").includes(query)
    );
  });

  const activeCount = students.filter((s) => s.status === "active").length;
  const dueCount = students.filter(
    (s) => s.status === "active" && s.outstanding > 0,
  ).length;

  const filters = [
    { id: "active", label: `Active · ${activeCount}` },
    { id: "due", label: `With dues · ${dueCount}` },
    { id: "inactive", label: "Inactive" },
    { id: "all", label: "All" },
  ];

  return (
    <div>
      <PageHeader
        title="Students"
        subtitle={`${activeCount} active · ${students.length} total`}
        action={
          <Link
            href="/students/new"
            className="hidden h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-semibold text-background transition-transform active:scale-95 dark:bg-accent dark:text-accent-ink sm:flex"
          >
            <UserPlus className="h-[17px] w-[17px]" strokeWidth={2} />
            Add student
          </Link>
        }
      />

      <MotionFade>
        <StudentsSearch initialQuery={params.q ?? ""} />
      </MotionFade>

      <MotionFade delay={0.05}>
        <div
          className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1"
          role="group"
          aria-label="Student filters"
        >
          {filters.map((f) => {
            const active = filter === f.id;
            return (
              <Link
                key={f.id}
                href={`/students?filter=${f.id}${params.q ? `&q=${encodeURIComponent(params.q)}` : ""}`}
                className={`shrink-0 rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors ${
                  active
                    ? "border-ink bg-ink text-background dark:border-accent dark:bg-accent dark:text-accent-ink"
                    : "border-line-strong bg-surface text-ink-soft hover:bg-surface-sunken"
                }`}
              >
                {f.label}
              </Link>
            );
          })}
        </div>
      </MotionFade>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={query ? <Search className="h-6 w-6" /> : <Users className="h-6 w-6" />}
            title={query ? "No matches found" : "No students here yet"}
            description={
              query
                ? "Try a different name, mobile number, or seat number."
                : "Admit your first student with Quick Add — it takes less than 30 seconds."
            }
          />
        </Card>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((student, index) => (
            <MotionFade key={student.id} delay={Math.min(index * 0.03, 0.3)}>
              <Link
                href={`/students/${student.id}`}
                className="block"
                aria-label={`${student.fullName} — view profile`}
              >
                <Card className="flex items-center gap-3.5 p-3.5 transition-all active:scale-[0.99] hover:border-accent/35 hover:shadow-md">
                  <Avatar name={student.fullName} size={46} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-[15px] font-semibold text-ink">
                        {student.fullName}
                      </p>
                      {student.status === "inactive" ? (
                        <Badge tone="outline">Inactive</Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 flex items-center gap-2 truncate text-[12px] text-muted">
                      {student.membership ? (
                        <>
                          <span>{slotLabel(student.membership.slot)}</span>
                          {student.seatNumber ? (
                            <>
                              <span className="text-faint">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Armchair className="h-3 w-3" />#{student.seatNumber}
                              </span>
                            </>
                          ) : null}
                        </>
                      ) : (
                        <span>No active membership</span>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {student.outstanding > 0 ? (
                      <div className="text-right">
                        <p
                          className={`text-[14px] font-bold tabular ${
                            student.overdue > 0 ? "text-danger" : "text-warning"
                          }`}
                        >
                          {formatINR(student.outstanding)}
                        </p>
                        <p className="text-[10px] font-medium uppercase tracking-wide text-muted">
                          {student.overdue > 0 ? "Overdue" : "Due"}
                        </p>
                      </div>
                    ) : (
                      <Badge tone="success">Clear</Badge>
                    )}
                    <ChevronRight className="h-4 w-4 text-faint" />
                  </div>
                </Card>
              </Link>
            </MotionFade>
          ))}
        </div>
      )}

      <div className="mt-6 sm:hidden">
        <Link
          href="/students/new"
          className="flex h-[52px] items-center justify-center gap-2 rounded-2xl bg-ink text-[15px] font-semibold text-background transition-transform active:scale-[0.98] dark:bg-accent dark:text-accent-ink"
        >
          <UserPlus className="h-[18px] w-[18px]" strokeWidth={2} />
          Add student
        </Link>
      </div>
    </div>
  );
}
