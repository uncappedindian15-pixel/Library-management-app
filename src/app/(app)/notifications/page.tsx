import { formatDistanceToNow } from "date-fns";
import { Bell, IndianRupee, Sparkles, UserPlus } from "lucide-react";
import { requireLibrary } from "@/lib/session";
import {
  listNotifications,
  markAllNotificationsRead,
} from "@/lib/domain";
import { Card, EmptyState } from "@/components/ui/primitives";
import { MotionFade, PageHeader } from "@/components/app-shell";

export const dynamic = "force-dynamic";
export const metadata = { title: "Notifications" };

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  payment: IndianRupee,
  admission: UserPlus,
  system: Sparkles,
};

export default async function NotificationsPage() {
  const { library } = await requireLibrary();
  const items = await listNotifications(library.id);

  if (items.some((n) => !n.readAt)) {
    await markAllNotificationsRead(library.id);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Notifications"
        subtitle="Payments, admissions, and system updates"
        back={{ href: "/dashboard", label: "Home" }}
      />

      {items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Bell className="h-6 w-6" />}
            title="You're all caught up"
            description="New payments and admissions will appear here as they happen."
          />
        </Card>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, index) => {
            const Icon = ICONS[item.type] ?? Bell;
            return (
              <MotionFade key={item.id} delay={Math.min(index * 0.03, 0.25)}>
                <Card className="flex items-start gap-3.5 p-4">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      item.type === "payment"
                        ? "bg-success-soft text-success"
                        : item.type === "admission"
                          ? "bg-accent-soft text-accent"
                          : "bg-surface-sunken text-muted"
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-[14px] font-semibold text-ink">
                        {item.title}
                      </p>
                      {!item.readAt ? (
                        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                      ) : null}
                    </div>
                    {item.body ? (
                      <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
                        {item.body}
                      </p>
                    ) : null}
                    <p className="mt-1.5 text-[11px] text-faint">
                      {formatDistanceToNow(new Date(item.createdAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                </Card>
              </MotionFade>
            );
          })}
        </div>
      )}
    </div>
  );
}
