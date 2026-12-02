import { requireLibrary } from "@/lib/session";
import { listSeatsWithState, unreadNotificationCount } from "@/lib/domain";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { library } = await requireLibrary();

  const [seatList, unreadCount] = await Promise.all([
    listSeatsWithState(library.id),
    unreadNotificationCount(library.id),
  ]);

  return (
    <AppShell
      libraryName={library.name}
      unreadCount={unreadCount}
      quickAdd={{
        fees: {
          full_time: library.fullTimeFee,
          ht_morning: library.htMorningFee,
          ht_afternoon: library.htAfternoonFee,
        },
        seats: seatList.map((s) => ({
          id: s.id,
          number: s.number,
          state: s.state,
          occupants: s.occupants.length,
        })),
      }}
    >
      {children}
    </AppShell>
  );
}
