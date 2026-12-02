"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Armchair, Check, X } from "lucide-react"
import { Button, FieldError, Input, Label } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/money";
import { admitStudentAction } from "@/app/actions";

type Slot = "full_time" | "ht_morning" | "ht_afternoon";

type SeatOption = {
  id: string;
  number: number;
  state: string;
  occupants: number;
};

const SLOTS: Array<{ id: Slot; label: string; sub: string }> = [
  { id: "full_time", label: "Full Time", sub: "Exclusive seat" },
  { id: "ht_morning", label: "Half Time", sub: "Morning" },
  { id: "ht_afternoon", label: "Half Time", sub: "Afternoon" },
];

function availableForSlot(state: string, slot: Slot) {
  if (state === "free") return true;
  if (state === "full_time") return false;
  if (slot === "full_time") return false;
  if (slot === "ht_morning") return state === "ht_afternoon";
  if (slot === "ht_afternoon") return state === "ht_morning";
  return false;
}

export function QuickAddSheet({
  fees,
  seats,
  onClose,
}: {
  fees: { full_time: number; ht_morning: number; ht_afternoon: number };
  seats: SeatOption[];
  onClose: () => void;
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
  const [success, setSuccess] = React.useState<{
    name: string;
    seat: number;
    fee: number;
  } | null>(null);

  const fee = fees[slot];
  const availableSeats = React.useMemo(
    () => seats.filter((s) => availableForSlot(s.state, slot)),
    [seats, slot],
  );

  React.useEffect(() => {
    // A seat selected for one slot may be invalid for another.
    if (seatId && !availableSeats.some((s) => s.id === seatId)) setSeatId(null);
  }, [availableSeats, seatId]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  function submit() {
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
      const seat = seats.find((s) => s.id === seatId);
      setSuccess({ name: fullName.trim(), seat: seat?.number ?? 0, fee });
      router.refresh();
    });
  }

  return (
    <motion.div
      className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div
        className="absolute inset-0 bg-black/45 backdrop-blur-[3px]"
        onClick={onClose}
        aria-hidden
      />

      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Quick Add student"
        initial={{ y: "100%", opacity: 0.6 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0.6 }}
        transition={{ type: "spring", stiffness: 340, damping: 34 }}
        className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] border border-line bg-surface shadow-2xl sm:max-h-[88dvh] sm:max-w-[520px] sm:rounded-[28px]"
      >
        <div className="flex justify-center pt-3 sm:hidden">
          <span className="h-1.5 w-10 rounded-full bg-line-strong" />
        </div>

        <div className="flex items-center justify-between px-6 pb-2 pt-4">
          <div>
            <h2 className="font-display text-[21px] font-bold tracking-tight">
              Quick Add
            </h2>
            <p className="mt-0.5 text-[13px] text-muted">
              Three details. Admission in seconds.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-sunken hover:text-ink"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>

        {success ? (
          <div className="flex flex-col items-center px-8 pb-10 pt-8 text-center">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 18 }}
              className="mb-5 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-success-soft"
            >
              <Check className="h-9 w-9 text-success" strokeWidth={2.5} />
            </motion.div>
            <h3 className="font-display text-[22px] font-bold">Admitted</h3>
            <p className="mt-2 max-w-[32ch] text-[14px] leading-relaxed text-muted">
              <span className="font-semibold text-ink">{success.name}</span> is on
              seat <span className="font-semibold text-ink">#{success.seat}</span>.
              First fee of {formatINR(success.fee)} is now due.
            </p>
            <div className="mt-7 flex w-full gap-3">
              <Button variant="outline" className="flex-1" onClick={onClose}>
                Done
              </Button>
              <Button
                className="flex-1"
                onClick={() => {
                  setSuccess(null);
                  setFullName("");
                  setMobile("");
                  setSeatId(null);
                }}
              >
                Add another
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 pb-4 pt-2">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="qa-name">Full name</Label>
                  <Input
                    id="qa-name"
                    autoFocus
                    placeholder="e.g. Aarav Sharma"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    autoComplete="off"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="qa-mobile">Mobile / WhatsApp</Label>
                    <Input
                      id="qa-mobile"
                      inputMode="numeric"
                      placeholder="98765 43210"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      autoComplete="off"
                    />
                  </div>
                  <div>
                    <Label htmlFor="qa-date">Joining date</Label>
                    <Input
                      id="qa-date"
                      type="date"
                      value={joiningDate}
                      onChange={(e) => setJoiningDate(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <Label>Membership slot</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {SLOTS.map((s) => {
                      const active = slot === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSlot(s.id)}
                          className={cn(
                            "rounded-2xl border px-2 py-3 text-center transition-all active:scale-[0.97]",
                            active
                              ? "border-accent bg-accent-soft ring-1 ring-accent/30"
                              : "border-line-strong bg-surface hover:bg-surface-sunken",
                          )}
                        >
                          <span
                            className={cn(
                              "block text-[12px] font-bold leading-tight",
                              active ? "text-accent-ink" : "text-ink",
                            )}
                          >
                            {s.label}
                          </span>
                          <span
                            className={cn(
                              "mt-0.5 block text-[10px]",
                              active ? "text-accent-ink/75" : "text-muted",
                            )}
                          >
                            {s.sub}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-[13px] text-muted">
                    Fee applies automatically:{" "}
                    <span className="font-semibold text-ink">{formatINR(fee)}</span>
                    <span className="text-faint"> / month</span>
                  </p>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <Label className="mb-0">Choose seat</Label>
                    <span className="text-[12px] text-muted">
                      {availableSeats.length} available
                    </span>
                  </div>

                  {availableSeats.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-line-strong bg-surface-sunken/50 px-4 py-6 text-center">
                      <Armchair className="mx-auto mb-2 h-5 w-5 text-faint" />
                      <p className="text-[13px] text-muted">
                        No seat is free for this slot.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-6 gap-2 sm:grid-cols-8">
                      {availableSeats.map((seat) => {
                        const active = seatId === seat.id;
                        const shared = seat.state !== "free";
                        return (
                          <button
                            key={seat.id}
                            type="button"
                            onClick={() => setSeatId(seat.id)}
                            className={cn(
                              "relative flex aspect-square items-center justify-center rounded-xl border text-[13px] font-bold tabular transition-all active:scale-90",
                              active
                                ? "border-accent bg-accent text-white shadow-md shadow-accent/25 dark:text-accent-ink"
                                : shared
                                  ? "border-accent/35 bg-accent-soft/60 text-accent-ink"
                                  : "border-line-strong bg-surface text-ink hover:border-accent/50",
                            )}
                            aria-label={`Seat ${seat.number}${shared ? ", shared" : ""}`}
                          >
                            {seat.number}
                            {shared && !active ? (
                              <span className="absolute bottom-1 h-1 w-1 rounded-full bg-accent" />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <p className="mt-2 text-[12px] text-muted">
                    A dot means the seat is shared with the other half-time slot.
                  </p>
                </div>

                <FieldError>{error}</FieldError>
              </div>
            </div>

            <div className="border-t border-line bg-surface px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Button
                size="lg"
                className="w-full"
                onClick={submit}
                disabled={pending}
              >
                {pending ? "Admitting…" : `Admit student · ${formatINR(fee)}`}
              </Button>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
