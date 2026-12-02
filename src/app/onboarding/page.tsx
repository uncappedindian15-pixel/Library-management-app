import { redirect } from "next/navigation";
import { requireSession } from "@/lib/session";
import { OnboardingWizard } from "./onboarding-wizard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Welcome" };

export default async function OnboardingPage() {
  const { library } = await requireSession();
  if (library?.onboardingComplete) redirect("/dashboard");

  return (
    <OnboardingWizard
      initial={
        library
          ? {
              name: library.name,
              phone: library.phone ?? "",
              email: library.email ?? "",
              address: library.address ?? "",
              city: library.city ?? "",
              state: library.state ?? "",
              seatCount: library.seatCount || 40,
              fullTimeFee: library.fullTimeFee / 100 || 1500,
              htMorningFee: library.htMorningFee / 100 || 900,
              htAfternoonFee: library.htAfternoonFee / 100 || 900,
            }
          : undefined
      }
    />
  );
}
