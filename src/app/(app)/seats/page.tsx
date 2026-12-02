import Link from "next/link";
import { Armchair, LayoutGrid, List, Users } from "lucide-react";
import { requireLibrary } from "@/lib/session";
import { listSeatsWithState, slotLabel } from "@/lib/domain";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { MotionFade, PageHeader } from "@/components/app-shell";

export const dynamic = "force-dynamic";
export const metadata = { title: "Seats" };

const STATE_META: Record<
  string,
  { label: string; className: string; dot: string }
> = {
  free: {
    label: "Free",
    className: "border-line-strong bg-surface text-ink hover:border-accent/50",
    dot: "bg-line-strong",
  },
  full_time: {
    label: "Full Time",
    className: "border-ink/80 bg-ink text-background dark:border-accent dark:bg-accent dark:text-accent-ink",
    dot: "bg-ink dark:bg-accent",
  },
  ht_morning: {
    label: "Morning",
    className: "border-warning/40 bg-warning-soft text-warning",
    dot: "bg-warning",
  },
  ht_afternoon: {
    label: "Afternoon",
    className: "border-accent/40 bg-accent-soft text-accent-ink",
    dot: "bg-accent",
  },
  shared: {
    label: "Shared M+A",
    className: "border-success/40 bg-success-soft text-success",
    dot: "bg-success",
  },
};

export default async function SeatsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; q?: string }>;
}) {
  const { library } = await requireLibrary();
  const params = await searchParams;
  const view = params.view === "list" ? "list" : "grid";
  const query = (params.q ?? "").trim();

  const seats = await listSeatsWithState(library.id);
  const filtered = query
    ? seats.filter(
        (s) =>
          String(s.number) === query ||
          s.occupants.some((o) =>
            o.name.toLowerCase().includes(query.toLowerCase()),
          ),
      )
    : seats;

  const counts = {
    free: seats.filter((s) => s.state === "free").length,
    full: seats.filter((s) => s.state === "full_time").length,
    shared: seats.filter((s) => s.state === "shared").length,
    half: seats.filter(
      (s) => s.state === "ht_morning" || s.state === "ht_afternoon",
    ).length,
  };

  const viewLink = (v: string, q?: string) =>
    `/seats?view=${v}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <div>
      <PageHeader
        title="Seats"
        subtitle={`${seats.length} seats · ${counts.free} free · ${seats.length - counts.free} in use`}
        action={
          <div className="flex rounded-full border border-line bg-surface p-1">
            <Link
              href={viewLink("grid", query)}
              aria-label="Grid view"
              className={`flex h-9 w-10 items-center justify-center rounded-full transition-colors ${
                view === "grid" ? "bg-ink text-background dark:bg-accent dark:text-accent-ink" : "text-muted"
              }`}
            >
              <LayoutGrid className="h-[17px] w-[17px]" strokeWidth={1.9} />
            </Link>
            <Link
              href={viewLink("list", query)}
              aria-label="List view"
              className={`flex h-9 w-10 items-center justify-center rounded-full transition-colors ${
                view === "list" ? "bg-ink text-background dark:bg-accent dark:text-accent-ink" : "text-muted"
              }`}
            >
              <List className="h-[17px] w-[17px]" strokeWidth={1.9} />
            </Link>
          </div>
        }
      />

      <MotionFade>
        <form className="relative mb-5">
          <input type="hidden" name="view" value={view} />
          <input
            name="q"
            defaultValue={query}
            inputMode="search"
            placeholder="Find seat number or student…"
            className="h-[50px] w-full rounded-2xl border border-line bg-surface px-4 text-[15px] text-ink placeholder:text-faint focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/12"
          />
        </form>
      </MotionFade>

      {/* Legend */}
      <MotionFade delay={0.05}>
        <div
          className="no-scrollbar -mx-4 mb-5 flex gap-3 overflow-x-auto px-4 pb-1"
          role="group"
          aria-label="Seat status legend"
          tabIndex={0}
        >
          {[
            { key: "free", label: `Free · ${counts.free}` },
            { key: "full_time", label: `Full Time · ${counts.full}` },
            { key: "ht_morning", label: "Morning" },
            { key: "ht_afternoon", label: "Afternoon" },
            { key: "shared", label: `Shared · ${counts.shared}` },
          ].map((item) => (
            <span
              key={item.key}
              className="flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-muted"
            >
              <span className={`h-2.5 w-2.5 rounded-full ${STATE_META[item.key].dot}`} />
              {item.label}
            </span>
          ))}
        </div>
      </MotionFade>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Armchair className="h-6 w-6" />}
            title="No seats match"
            description="Try a different seat number or student name."
          />
        </Card>
      ) : view === "grid" ? (
        <MotionFade delay={0.1}>
          <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">
            {filtered.map((seat, index) => {
              return (
                <MotionFade key={seat.id} delay={Math.min(index * 0.012, 0.25)}>
                  <div
                    className={`group relative flex aspect-square flex-col items-center justify-center rounded-2xl border transition-transform active:scale-95 ${
                      seat.state === "free"
                        ? "border-line-strong bg-surface"
                        : seat.state === "full_time"
                          ? "border-ink/80 bg-ink text-background dark:border-accent dark:bg-accent dark:text-accent-ink"
                          : seat.state === "ht_morning"
                            ? "border-warning/40 bg-warning-soft text-warning"
                            : seat.state === "ht_afternoon"
                              ? "border-accent/40 bg-accent-soft text-accent-ink"
                              : "border-success/40 bg-success-soft text-success"
                    }`}
                    title={
                      seat.occupants.length
                        ? seat.occupants
                            .map((o) => `${o.name} · ${slotLabel(o.slot)}`)
                            .join("\n")
                        : `Seat ${seat.number} — Free`
                    }
                  >
                    <span className="font-display text-[17px] font-bold tabular">
                      {seat.number}
                    </span>
                    {seat.occupants.length > 0 ? (
                      <span className="mt-1 max-w-[90%] truncate text-[9px] font-semibold">
                        {seat.state === "shared"
                          ? "M + A"
                          : seat.occupants[0].name.split(" ")[0]}
                      </span>
                    ) : (
                      <span className="mt-1 text-[9px] font-medium uppercase tracking-wider text-faint">
                        Free
                      </span>
                    )}
                  </div>
                </MotionFade>
              );
            })}
          </div>
        </MotionFade>
      ) : (
        <MotionFade delay={0.1}>
          <Card className="overflow-hidden">
            <ul className="divide-y divide-line">
              {filtered.map((seat) => (
                <li key={seat.id} className="flex items-center gap-3.5 px-4 py-3.5 sm:px-5">
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border font-display text-[15px] font-bold tabular ${
                      seat.state === "free"
                        ? "border-line-strong bg-surface text-ink"
                        : seat.state === "full_time"
                          ? "border-ink bg-ink text-background dark:border-accent dark:bg-accent dark:text-accent-ink"
                          : seat.state === "ht_morning"
                            ? "border-warning/40 bg-warning-soft text-warning"
                            : seat.state === "ht_afternoon"
                              ? "border-accent/40 bg-accent-soft text-accent-ink"
                              : "border-success/40 bg-success-soft text-success"
                    }`}
                  >
                    {seat.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    {seat.occupants.length === 0 ? (
                      <>
                        <p className="text-[14px] font-semibold text-ink">Available</p>
                        <p className="mt-0.5 text-[12px] text-muted">
                          Any slot can be assigned
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="truncate text-[14px] font-semibold text-ink">
                          {seat.occupants.map((o) => o.name).join(" · ")}
                        </p>
                        <p className="mt-0.5 truncate text-[12px] text-muted">
                          {seat.occupants.map((o) => slotLabel(o.slot)).join(" + ")}
                        </p>
                      </>
                    )}
                  </div>
                  <Badge
                    tone={
                      seat.state === "free"
                        ? "outline"
                        : seat.state === "shared"
                          ? "success"
                          : seat.state === "full_time"
                            ? "neutral"
                            : "accent"
                    }
                  >
                    {STATE_META[seat.state].label}
                  </Badge>
                </li>
              ))}
            </ul>
          </Card>
        </MotionFade>
      )}

      <MotionFade delay={0.15}>
        <Card className="mt-6 flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <Users className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </span>
          <p className="text-[13px] leading-relaxed text-muted">
            Morning and Afternoon students can share a seat. Full Time always needs
            an exclusive seat.
          </p>
        </Card>
      </MotionFade>
    </div>
  );
}
