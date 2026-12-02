"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Armchair, Check, CheckCircle2, IndianRupee, UserRound } from "lucide-react";
import { Button, Card, FieldError, Input, Label } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/money";
import { admitStudentAction } from "@/app/actions";

type Slot = "full_time" | "ht_morning" | "ht_afternoon";

type Seat = {
  id: string;
  number: number;
  state: string;
  occupants: Array<{ name: string; slot: Slot }>;
};

const SLOT_META: Record<Slot, { title: string; subtitle: string }> = {
  full_time: { title: "Full Time", subtitle: "Exclusive seat · all day" },
  ht_morning: { title: "Half Time · Morning", subtitle: "Shareable seat · morning" },
  ht_afternoon: {
    title: "Half Time · Afternoon",
    subtitle: "Shareable seat · afternoon",
  },
};

function availableForSlot(state: string, slot: Slot) {
  if (state === "free") return true;
  if (state === "full_time") return false;
  if (slot === "full_time") return false;
  if (slot === "ht_morning") return state === "ht_afternoon";
  if (slot === "ht_afternoon") return state === "ht_morning";
  return false;
}

export function AdmissionForm({
  fees,
  seats,
  feeLabels,
}: {
  fees: Record<Slot, number>;
  seats: Seat[];
  feeLabels: Record<Slot, string>;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const [fullName, setFullName] = React.useState("");
  const [mobile, setMobile] = React.useState("");
  const [joiningDate, setJoiningDate] = React.useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [slot, setSlot] = React.useState<Slot>("full_time");
  const [seatId, setSeatId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState<{
    name: string;
    seat: number;
    fee: number;
    studentId: string;
  } | null>(null);

  const available = seats.filter((s) => availableForSlot(s.state, slot));
  const selectedSeat = seats.find((s) => s.id === seatId) ?? null;

  React.useEffect(() => {
    if (seatId && !available.some((s) => s.id === seatId)) setSeatId(null);
  }, [slot]); // eslint-disable-line react-hooks/exhaustive-deps

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (!seatId) {
      setError("Choose a seat to complete the admission.");
      return;
    }
    startTransition(async () => {
      const result = await admitStudentAction({
        fullName,
        mobile,
        joiningDate,
        slot,
        seatId,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDone({
        name: fullName.trim(),
        seat: selectedSeat?.number ?? 0,
        fee: fees[slot],
        studentId: result.data.studentId,
      });
      router.refresh();
    });
  }

  if (done) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <Card raised className="flex flex-col items-center px-6 py-12 text-center">
          <motion.div
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 17, delay: 0.1 }}
            className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-success-soft"
          >
            <Check className="h-10 w-10 text-success" strokeWidth={2.4} />
          </motion.div>
          <h2 className="font-display text-[26px] font-bold tracking-tight">
            Admission complete
          </h2>
          <p className="mt-2 max-w-[38ch] text-[15px] leading-relaxed text-muted">
            <span className="font-semibold text-ink">{done.name}</span> is now on
            seat <span className="font-semibold text-ink">#{done.seat}</span>.
            The first fee of {formatINR(done.fee)} is due.
          </p>
          <div className="mt-8 flex w-full max-w-sm flex-col gap-3 sm:flex-row">
            <Button variant="outline" className="flex-1" asChild>
              <Link href={`/students/${done.studentId}`}>View profile</Link>
            </Button>
            <Button className="flex-1" onClick={() => setDone(null)}>
              Add another
            </Button>
          </div>
        </Card>
      </motion.div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {/* Step 1 */}
      <Card className="p-5 sm:p-6">
        <StepHeading number={1} title="Student details" icon={UserRound} />
        <div className="mt-5 space-y-4">
          <div>
            <Label htmlFor="fullName">Full name</Label>
            <Input
              id="fullName"
              placeholder="e.g. Aarav Sharma"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="off"
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="mobile">Mobile / WhatsApp</Label>
              <Input
                id="mobile"
                inputMode="numeric"
                placeholder="98765 43210"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                autoComplete="off"
                required
              />
            </div>
            <div>
              <Label htmlFor="joiningDate">Joining date</Label>
              <Input
                id="joiningDate"
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                required
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Step 2 */}
      <Card className="p-5 sm:p-6">
        <StepHeading number={2} title="Membership slot" icon={IndianRupee} />
        <div className="mt-5 grid gap-3">
          {(Object.keys(SLOT_META) as Slot[]).map((id) => {
            const active = slot === id;
            const meta = SLOT_META[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSlot(id)}
                className={cn(
                  "flex items-center gap-4 rounded-2xl border p-4 text-left transition-all active:scale-[0.99]",
                  active
                    ? "border-accent bg-accent-soft ring-1 ring-accent/25"
                    : "border-line-strong bg-surface hover:bg-surface-sunken",
                )}
              >
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                    active ? "border-accent bg-accent" : "border-line-strong",
                  )}
                >
                  {active ? (
                    <Check className="h-3 w-3 text-white dark:text-accent-ink" strokeWidth={3.5} />
                  ) : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "block text-[15px] font-semibold",
                      active ? "text-accent-ink" : "text-ink",
                    )}
                  >
                    {meta.title}
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 block text-[12px]",
                      active ? "text-accent-ink/70" : "text-muted",
                    )}
                  >
                    {meta.subtitle}
                  </span>
                </span>
                <span
                  className={cn(
                    "font-display text-[17px] font-bold tabular",
                    active ? "text-accent-ink" : "text-ink",
                  )}
                >
                  {feeLabels[id]}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-[12px] text-muted">
          The fee is locked to this membership. Changing your library fees later
          won&apos;t alter existing students.
        </p>
      </Card>

      {/* Step 3 */}
      <Card className="p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <StepHeading number={3} title="Assign seat" icon={Armchair} />
          <span className="text-[12px] font-medium text-muted">
            {available.length} available
          </span>
        </div>

        {available.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-line-strong bg-surface-sunken/50 px-5 py-10 text-center">
            <Armchair className="mx-auto mb-3 h-7 w-7 text-faint" />
            <p className="text-[14px] font-semibold text-ink">
              No seats free for this slot
            </p>
            <p className="mt-1 text-[13px] text-muted">
              Try another slot, or add seats in Settings.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-5 gap-2.5 sm:grid-cols-8">
              {available.map((seat) => {
                const active = seatId === seat.id;
                const shared = seat.state !== "free";
                return (
                  <button
                    key={seat.id}
                    type="button"
                    onClick={() => setSeatId(seat.id)}
                    className={cn(
                      "relative flex aspect-square flex-col items-center justify-center rounded-2xl border text-[15px] font-bold tabular transition-all active:scale-90",
                      active
                        ? "border-accent bg-accent text-white shadow-lg shadow-accent/25 dark:text-accent-ink"
                        : shared
                          ? "border-accent/35 bg-accent-soft/60 text-accent-ink"
                          : "border-line-strong bg-surface text-ink hover:border-accent/50 hover:bg-accent-soft/30",
                    )}
                    aria-pressed={active}
                    aria-label={`Seat ${seat.number}`}
                  >
                    {seat.number}
                    {shared ? (
                      <span
                        className={cn(
                          "absolute bottom-1.5 h-1 w-1 rounded-full",
                          active ? "bg-white/80 dark:bg-accent-ink/70" : "bg-accent",
                        )}
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted">
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-line-strong bg-surface" />
                Free
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-accent/35 bg-accent-soft/60" />
                Shared with other half-time
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-3 w-3 rounded bg-accent" />
                Selected
              </span>
            </div>

            {selectedSeat && selectedSeat.occupants.length > 0 ? (
              <div className="mt-4 rounded-2xl bg-surface-sunken/70 px-4 py-3 text-[13px] text-ink-soft">
                Seat #{selectedSeat.number} is shared with{" "}
                <span className="font-semibold text-ink">
                  {selectedSeat.occupants.map((o) => o.name).join(", ")}
                </span>
                . You&apos;ll use the other half of the day.
              </div>
            ) : null}
          </>
        )}
      </Card>

      <FieldError>{error}</FieldError>

      {/* Summary + submit */}
      <Card raised className="p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[12px] font-medium uppercase tracking-wide text-muted">
              Admission summary
            </p>
            <p className="mt-1 truncate text-[14px] font-semibold text-ink">
              {fullName.trim() || "New student"}
              {selectedSeat ? ` · Seat #${selectedSeat.number}` : ""}
            </p>
            <p className="mt-0.5 text-[12px] text-muted">
              {SLOT_META[slot].title} · {formatINR(fees[slot])}/month
            </p>
          </div>
          <CheckCircle2
            className={cn(
              "h-6 w-6 shrink-0",
              seatId ? "text-success" : "text-faint",
            )}
          />
        </div>
        <Button
          type="submit"
          size="lg"
          className="mt-4 w-full"
          disabled={pending}
        >
          {pending ? "Admitting…" : "Complete admission"}
        </Button>
      </Card>
    </form>
  );
}

function StepHeading({
  number,
  title,
  icon: Icon,
}: {
  number: number;
  title: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-soft font-display text-[13px] font-bold text-accent-ink">
        {number}
      </span>
      <h2 className="font-display text-[17px] font-bold tracking-tight">{title}</h2>
      <Icon className="ml-auto h-[18px] w-[18px] text-faint" strokeWidth={1.7} />
    </div>
  );
}
