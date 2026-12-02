"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Armchair,
  ArrowRight,
  Building2,
  Check,
  IndianRupee,
  Sparkles,
} from "lucide-react";
import { BrandMark } from "@/components/app-shell";
import { Button, FieldError, Input, Label } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { saveOnboardingAction } from "@/app/actions";

type Initial = {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  seatCount: number;
  fullTimeFee: number;
  htMorningFee: number;
  htAfternoonFee: number;
};

const DEFAULTS: Initial = {
  name: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  state: "",
  seatCount: 40,
  fullTimeFee: 1500,
  htMorningFee: 900,
  htAfternoonFee: 900,
};

const STEPS = [
  { id: 0, title: "Your library", icon: Building2 },
  { id: 1, title: "Seats", icon: Armchair },
  { id: 2, title: "Fees", icon: IndianRupee },
] as const;

export function OnboardingWizard({ initial }: { initial?: Initial }) {
  const router = useRouter();
  const [step, setStep] = React.useState(0);
  const [data, setData] = React.useState<Initial>(initial ?? DEFAULTS);
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);

  const set = <K extends keyof Initial>(key: K, value: Initial[K]) =>
    setData((prev) => ({ ...prev, [key]: value }));

  const canContinue =
    step === 0
      ? data.name.trim().length >= 2 && data.phone.replace(/\D/g, "").length >= 10
      : step === 1
        ? data.seatCount >= 1 && data.seatCount <= 2000
        : data.fullTimeFee >= 0 &&
          data.htMorningFee >= 0 &&
          data.htAfternoonFee >= 0;

  function finish() {
    setError(null);
    startTransition(async () => {
      const result = await saveOnboardingAction(data);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    });
  }

  return (
    <div className="ambient flex min-h-dvh flex-col">
      <header className="flex items-center justify-between px-5 py-5 sm:px-8">
        <div className="flex items-center gap-2.5">
          <BrandMark />
          <span className="font-display text-[18px] font-bold tracking-tight">
            STUDY <span className="text-accent">OS</span>
          </span>
        </div>
        <span className="text-[12px] font-medium text-muted">
          Step {step + 1} of {STEPS.length}
        </span>
      </header>

      <div className="mx-auto w-full max-w-lg flex-1 px-5 pb-10 sm:px-8">
        {/* Progress */}
        <div className="mb-8 flex gap-2">
          {STEPS.map((s) => (
            <div
              key={s.id}
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-sunken"
            >
              <motion.div
                initial={false}
                animate={{ width: step >= s.id ? "100%" : "0%" }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full bg-accent"
              />
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {step === 0 ? (
              <div>
                <p className="mb-2 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-accent">
                  <Sparkles className="h-4 w-4" />
                  Welcome to STUDY OS
                </p>
                <h1 className="font-display text-[30px] font-bold leading-[1.15] tracking-tight text-balance sm:text-[36px]">
                  Let&apos;s set up your library.
                </h1>
                <p className="mt-3 text-[15px] leading-relaxed text-muted">
                  A few details and you&apos;ll be admitting students in minutes.
                </p>

                <div className="mt-8 space-y-4">
                  <div>
                    <Label htmlFor="ob-name">Library name</Label>
                    <Input
                      id="ob-name"
                      autoFocus
                      placeholder="e.g. Sharma Study Library"
                      value={data.name}
                      onChange={(e) => set("name", e.target.value)}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="ob-phone">Phone</Label>
                      <Input
                        id="ob-phone"
                        inputMode="numeric"
                        placeholder="98765 43210"
                        value={data.phone}
                        onChange={(e) => set("phone", e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="ob-email">
                        Email <span className="font-normal text-faint">(optional)</span>
                      </Label>
                      <Input
                        id="ob-email"
                        type="email"
                        placeholder="library@example.com"
                        value={data.email}
                        onChange={(e) => set("email", e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="ob-address">
                      Address <span className="font-normal text-faint">(optional)</span>
                    </Label>
                    <Input
                      id="ob-address"
                      placeholder="Street, area"
                      value={data.address}
                      onChange={(e) => set("address", e.target.value)}
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="ob-city">City</Label>
                      <Input
                        id="ob-city"
                        placeholder="Jhunjhunu"
                        value={data.city}
                        onChange={(e) => set("city", e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="ob-state">State</Label>
                      <Input
                        id="ob-state"
                        placeholder="Rajasthan"
                        value={data.state}
                        onChange={(e) => set("state", e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {step === 1 ? (
              <div>
                <p className="mb-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-accent">
                  Seat inventory
                </p>
                <h1 className="font-display text-[30px] font-bold leading-[1.15] tracking-tight text-balance sm:text-[36px]">
                  How many seats does your library have?
                </h1>
                <p className="mt-3 text-[15px] leading-relaxed text-muted">
                  We&apos;ll number them automatically. Morning and Afternoon
                  students can share a seat.
                </p>

                <div className="mt-10 flex flex-col items-center">
                  <div className="flex items-center gap-5">
                    <button
                      type="button"
                      onClick={() => set("seatCount", Math.max(1, data.seatCount - 5))}
                      className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line-strong bg-surface text-2xl font-medium text-ink transition-transform active:scale-90"
                      aria-label="Decrease seats"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={2000}
                      value={data.seatCount}
                      onChange={(e) =>
                        set("seatCount", Math.max(0, Number(e.target.value)))
                      }
                      className="w-32 bg-transparent text-center font-display text-[56px] font-bold tabular tracking-tight text-ink focus:outline-none"
                      aria-label="Seat count"
                    />
                    <button
                      type="button"
                      onClick={() => set("seatCount", Math.min(2000, data.seatCount + 5))}
                      className="flex h-14 w-14 items-center justify-center rounded-2xl border border-line-strong bg-surface text-2xl font-medium text-ink transition-transform active:scale-90"
                      aria-label="Increase seats"
                    >
                      +
                    </button>
                  </div>
                  <p className="mt-3 text-[13px] text-muted">
                    Seats 1–{data.seatCount || 0}
                  </p>

                  <div className="mt-10 grid w-full grid-cols-6 gap-2 sm:grid-cols-8">
                    {Array.from({ length: Math.min(data.seatCount, 32) }, (_, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, scale: 0.6 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: Math.min(i * 0.015, 0.4) }}
                        className="flex aspect-square items-center justify-center rounded-xl border border-line-strong bg-surface text-[12px] font-bold tabular text-ink-soft"
                      >
                        {i + 1}
                      </motion.div>
                    ))}
                    {data.seatCount > 32 ? (
                      <div className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-line-strong text-[11px] font-semibold text-muted">
                        +{data.seatCount - 32}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div>
                <p className="mb-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-accent">
                  Fee card
                </p>
                <h1 className="font-display text-[30px] font-bold leading-[1.15] tracking-tight text-balance sm:text-[36px]">
                  Set your three monthly fees.
                </h1>
                <p className="mt-3 text-[15px] leading-relaxed text-muted">
                  The right fee applies automatically at admission. Change them
                  anytime — existing students keep their admitted fee.
                </p>

                <div className="mt-8 space-y-3">
                  {[
                    {
                      key: "fullTimeFee" as const,
                      title: "Full Time",
                      sub: "Exclusive seat · all day",
                    },
                    {
                      key: "htMorningFee" as const,
                      title: "Half Time · Morning",
                      sub: "Shareable seat · morning",
                    },
                    {
                      key: "htAfternoonFee" as const,
                      title: "Half Time · Afternoon",
                      sub: "Shareable seat · afternoon",
                    },
                  ].map((fee) => (
                    <div
                      key={fee.key}
                      className="flex items-center gap-4 rounded-3xl border border-line-strong bg-surface p-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-semibold text-ink">
                          {fee.title}
                        </p>
                        <p className="mt-0.5 text-[12px] text-muted">{fee.sub}</p>
                      </div>
                      <div className="flex items-center gap-1.5 rounded-2xl border border-line bg-surface-sunken px-3">
                        <span className="text-[15px] font-semibold text-muted">₹</span>
                        <input
                          type="number"
                          min={0}
                          value={data[fee.key]}
                          onChange={(e) =>
                            set(fee.key, Math.max(0, Number(e.target.value)))
                          }
                          className="h-12 w-24 bg-transparent text-right font-display text-[20px] font-bold tabular text-ink focus:outline-none"
                          aria-label={`${fee.title} fee`}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6 rounded-2xl border border-accent/25 bg-accent-soft px-4 py-3.5">
                  <p className="text-[13px] leading-relaxed text-accent-ink">
                    You&apos;re all set. {data.seatCount} seats and your fee card will
                    be ready the moment you finish.
                  </p>
                </div>
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>

        <FieldError>{error}</FieldError>

        <div className="mt-8 flex items-center gap-3">
          {step > 0 ? (
            <Button
              variant="outline"
              size="lg"
              onClick={() => setStep((s) => s - 1)}
              disabled={pending}
            >
              Back
            </Button>
          ) : null}
          {step < STEPS.length - 1 ? (
            <Button
              size="lg"
              className="flex-1"
              onClick={() => setStep((s) => s + 1)}
              disabled={!canContinue}
            >
              Continue
              <ArrowRight className="h-[17px] w-[17px]" strokeWidth={2.1} />
            </Button>
          ) : (
            <Button
              size="lg"
              className="flex-1"
              onClick={finish}
              disabled={!canContinue || pending}
            >
              {pending ? (
                "Creating your library…"
              ) : (
                <>
                  <Check className="h-[17px] w-[17px]" strokeWidth={2.4} />
                  Finish setup
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
