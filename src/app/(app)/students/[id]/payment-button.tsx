"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Banknote, Check, IndianRupee, Smartphone, X } from "lucide-react";
import { Button, Input } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/money";
import { recordPaymentAction } from "@/app/actions";

export function PaymentButton({
  dueId,
  amount,
  label,
  compact,
}: {
  dueId: string;
  amount: number;
  label?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [method, setMethod] = React.useState<"cash" | "upi">("cash");
  const [note, setNote] = React.useState("");
  const [pending, startTransition] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [paid, setPaid] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  function confirm() {
    setError(null);
    startTransition(async () => {
      const result = await recordPaymentAction({ dueId, method, note });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setPaid(true);
      router.refresh();
      setTimeout(() => {
        setOpen(false);
        setPaid(false);
        setNote("");
      }, 1100);
    });
  }

  return (
    <>
      {compact ? (
        <Button
          size="sm"
          variant="soft"
          className="w-full"
          onClick={() => setOpen(true)}
        >
          Collect
        </Button>
      ) : (
        <Button className="w-full" onClick={() => setOpen(true)}>
          <IndianRupee className="h-[17px] w-[17px]" strokeWidth={2} />
          {label ?? "Record payment"}
        </Button>
      )}

      {open ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 bg-black/45 backdrop-blur-[3px]"
            onClick={() => !pending && setOpen(false)}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Record payment"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            transition={{ type: "spring", stiffness: 340, damping: 34 }}
            className="relative w-full rounded-t-[28px] border border-line bg-surface p-6 shadow-2xl sm:max-w-md sm:rounded-[28px]"
          >
            {paid ? (
              <div className="flex flex-col items-center py-6 text-center">
                <motion.div
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 280, damping: 17 }}
                  className="mb-4 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-success-soft"
                >
                  <Check className="h-9 w-9 text-success" strokeWidth={2.5} />
                </motion.div>
                <p className="font-display text-[22px] font-bold">
                  {formatINR(amount)} received
                </p>
                <p className="mt-1 text-[13px] text-muted">Due marked as paid.</p>
              </div>
            ) : (
              <>
                <div className="mb-5 flex items-start justify-between">
                  <div>
                    <h3 className="font-display text-[21px] font-bold tracking-tight">
                      Record payment
                    </h3>
                    <p className="mt-1 text-[13px] text-muted">
                      Full payment · {formatINR(amount)}
                    </p>
                  </div>
                  <button
                    onClick={() => setOpen(false)}
                    aria-label="Close"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface-sunken"
                  >
                    <X className="h-[18px] w-[18px]" />
                  </button>
                </div>

                <p className="mb-2 text-[13px] font-semibold tracking-wide text-ink-soft">
                  Payment method
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {([
                    { id: "cash", label: "Cash", icon: Banknote },
                    { id: "upi", label: "UPI", icon: Smartphone },
                  ] as const).map((m) => {
                    const active = method === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMethod(m.id)}
                        className={cn(
                          "flex flex-col items-center gap-2 rounded-2xl border py-4 transition-all active:scale-[0.97]",
                          active
                            ? "border-accent bg-accent-soft text-accent-ink ring-1 ring-accent/25"
                            : "border-line-strong bg-surface text-ink-soft hover:bg-surface-sunken",
                        )}
                      >
                        <m.icon className="h-5 w-5" strokeWidth={1.7} />
                        <span className="text-[13px] font-semibold">{m.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4">
                  <label
                    htmlFor={`note-${dueId}`}
                    className="mb-2 block text-[13px] font-semibold tracking-wide text-ink-soft"
                  >
                    Note <span className="font-normal text-faint">(optional)</span>
                  </label>
                  <Input
                    id={`note-${dueId}`}
                    placeholder="e.g. Paid by father"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    maxLength={300}
                  />
                </div>

                {error ? (
                  <p className="mt-3 text-[13px] text-danger">{error}</p>
                ) : null}

                <Button
                  size="lg"
                  className="mt-5 w-full"
                  onClick={confirm}
                  disabled={pending}
                >
                  {pending ? "Recording…" : `Confirm ${formatINR(amount)}`}
                </Button>
                <p className="mt-3 text-center text-[11px] text-faint">
                  This cannot be edited after confirmation.
                </p>
              </>
            )}
          </motion.div>
        </div>
      ) : null}
    </>
  );
}
