import { Armchair, Building2, CreditCard, IndianRupee } from "lucide-react";
import { requireLibrary } from "@/lib/session";
import { formatINR } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { Badge, Card, SectionTitle } from "@/components/ui/primitives";
import { MotionFade, PageHeader } from "@/components/app-shell";
import { SettingsForm } from "./settings-form";
import { AddSeatsForm } from "./add-seats-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { library } = await requireLibrary();

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Settings"
        subtitle="Library profile, fees and subscription"
      />

      <MotionFade>
        <SectionTitle title="Library profile" />
        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <Building2 className="h-5 w-5" strokeWidth={1.7} />
            </span>
            <div>
              <p className="text-[15px] font-semibold text-ink">{library.name}</p>
              <p className="text-[12px] text-muted">
                {library.city || "Your library identity"}
              </p>
            </div>
          </div>
          <SettingsForm
            initial={{
              name: library.name,
              phone: library.phone ?? "",
              email: library.email ?? "",
              address: library.address ?? "",
              city: library.city ?? "",
              state: library.state ?? "",
              seatCount: library.seatCount,
              fullTimeFee: library.fullTimeFee / 100,
              htMorningFee: library.htMorningFee / 100,
              htAfternoonFee: library.htAfternoonFee / 100,
            }}
          />
        </Card>
      </MotionFade>

      <MotionFade delay={0.08}>
        <div className="mt-7">
          <SectionTitle title="Seat inventory" />
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-sunken text-muted">
                <Armchair className="h-5 w-5" strokeWidth={1.7} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold text-ink">
                  {library.seatCount} numbered seats
                </p>
                <p className="text-[12px] text-muted">
                  Numbered 1–{library.seatCount}
                </p>
              </div>
            </div>
            <div className="mt-4 border-t border-line pt-4">
              <AddSeatsForm />
            </div>
          </Card>
        </div>
      </MotionFade>

      <MotionFade delay={0.12}>
        <div className="mt-7" id="plan">
          <SectionTitle title="Plan & subscription" />
          <Card raised className="relative overflow-hidden p-5">
            <div className="ambient pointer-events-none absolute inset-0" />
            <div className="relative flex items-start justify-between gap-4">
              <div>
                <p className="flex items-center gap-2 font-display text-[18px] font-bold">
                  Library Manager
                  <Badge tone="accent">Single plan</Badge>
                </p>
                <p className="mt-1.5 text-[13px] text-muted">
                  Every feature. Unlimited students. One honest price.
                </p>
              </div>
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <CreditCard className="h-5 w-5" strokeWidth={1.7} />
              </span>
            </div>
            <div className="relative mt-5 flex items-center justify-between border-t border-line pt-4">
              <div>
                <p className="text-[12px] text-muted">Status</p>
                <p className="mt-0.5 text-[14px] font-semibold capitalize text-ink">
                  {library.planStatus === "trial" ? "Free trial" : library.planStatus}
                </p>
              </div>
              {library.trialEndsAt ? (
                <div className="text-right">
                  <p className="text-[12px] text-muted">Trial ends</p>
                  <p className="mt-0.5 text-[14px] font-semibold text-ink">
                    {formatDate(library.trialEndsAt)}
                  </p>
                </div>
              ) : null}
            </div>
          </Card>
        </div>
      </MotionFade>

      <MotionFade delay={0.16}>
        <div className="mt-7">
          <SectionTitle title="Current fee card" />
          <Card className="overflow-hidden">
            <ul className="divide-y divide-line">
              {[
                { label: "Full Time", value: library.fullTimeFee },
                { label: "Half Time · Morning", value: library.htMorningFee },
                { label: "Half Time · Afternoon", value: library.htAfternoonFee },
              ].map((fee) => (
                <li key={fee.label} className="flex items-center gap-3 px-5 py-4">
                  <IndianRupee className="h-4 w-4 text-muted" strokeWidth={1.8} />
                  <span className="flex-1 text-[14px] font-medium text-ink">
                    {fee.label}
                  </span>
                  <span className="font-display text-[16px] font-bold tabular text-ink">
                    {formatINR(fee.value)}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
          <p className="mt-2.5 px-1 text-[12px] leading-relaxed text-muted">
            Fee changes apply only to new admissions. Existing memberships keep the
            fee they were admitted at.
          </p>
        </div>
      </MotionFade>
    </div>
  );
}
