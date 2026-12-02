import { requireLibrary } from "@/lib/session";
import { listSeatsWithState } from "@/lib/domain";
import { formatINR } from "@/lib/money";
import { PageHeader } from "@/components/app-shell";
import { AdmissionForm } from "./admission-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "New admission" };

export default async function NewStudentPage() {
  const { library } = await requireLibrary();
  const seatList = await listSeatsWithState(library.id);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="New admission"
        subtitle="Three details, the right fee, a numbered seat."
        back={{ href: "/students", label: "Students" }}
      />
      <AdmissionForm
        fees={{
          full_time: library.fullTimeFee,
          ht_morning: library.htMorningFee,
          ht_afternoon: library.htAfternoonFee,
        }}
        seats={seatList.map((s) => ({
          id: s.id,
          number: s.number,
          state: s.state,
          occupants: s.occupants.map((o) => ({ name: o.name, slot: o.slot })),
        }))}
        feeLabels={{
          full_time: formatINR(library.fullTimeFee),
          ht_morning: formatINR(library.htMorningFee),
          ht_afternoon: formatINR(library.htAfternoonFee),
        }}
      />
    </div>
  );
}
