import Link from "next/link";
import {
  Armchair,
  Bell,
  ChevronRight,
  CreditCard,
  IndianRupee,
  LogOut,
  Moon,
  Settings,
  Shield,
  Sparkles,
  Users,
} from "lucide-react";
import { requireLibrary } from "@/lib/session";
import { unreadNotificationCount } from "@/lib/domain";
import { formatINR } from "@/lib/money";
import { Badge, Card } from "@/components/ui/primitives";
import { BrandMark, MotionFade, PageHeader } from "@/components/app-shell";
import { ThemeToggle } from "@/components/theme-toggle";

export const dynamic = "force-dynamic";
export const metadata = { title: "More" };

export default async function MorePage() {
  const { library, user, isDemo } = await requireLibrary();
  const unread = await unreadNotificationCount(library.id);

  const sections = [
    {
      title: "Workspace",
      items: [
        {
          href: "/notifications",
          icon: Bell,
          label: "Notifications",
          sub: undefined as string | undefined,
          trailing: (unread > 0 ? <Badge tone="danger">{unread} new</Badge> : null) as React.ReactNode,
        },
        {
          href: "/settings",
          icon: Settings,
          label: "Library settings",
          sub: "Profile, fees, seats" as string | undefined,
          trailing: null as React.ReactNode,
        },
        {
          href: "/settings#plan",
          icon: CreditCard,
          label: "Plan & billing",
          sub: undefined as string | undefined,
          trailing: <Badge tone="accent">Free trial</Badge> as React.ReactNode,
        },
      ],
    },
    {
      title: "Manage",
      items: [
        { href: "/students", icon: Users, label: "Students", sub: undefined as string | undefined, trailing: null as React.ReactNode },
        { href: "/seats", icon: Armchair, label: "Seats", sub: undefined as string | undefined, trailing: null as React.ReactNode },
        { href: "/fees", icon: IndianRupee, label: "Fees & payments", sub: undefined as string | undefined, trailing: null as React.ReactNode },
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="More" subtitle="Workspace, preferences and account" />

      <MotionFade>
        <Card raised className="relative overflow-hidden p-5">
          <div className="ambient pointer-events-none absolute inset-0" />
          <div className="relative flex items-center gap-4">
            <BrandMark className="h-12 w-12 rounded-2xl" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-[18px] font-bold tracking-tight">
                {library.name}
              </p>
              <p className="mt-0.5 truncate text-[13px] text-muted">{user.email}</p>
            </div>
            {isDemo ? <Badge tone="warning">Demo</Badge> : null}
          </div>
          <div className="relative mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                Full Time
              </p>
              <p className="mt-1 text-[14px] font-bold tabular">
                {formatINR(library.fullTimeFee)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                Morning
              </p>
              <p className="mt-1 text-[14px] font-bold tabular">
                {formatINR(library.htMorningFee)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                Afternoon
              </p>
              <p className="mt-1 text-[14px] font-bold tabular">
                {formatINR(library.htAfternoonFee)}
              </p>
            </div>
          </div>
        </Card>
      </MotionFade>

      <MotionFade delay={0.05}>
        <Card className="mt-5 flex items-center gap-4 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-sunken text-muted">
            <Moon className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </span>
          <div className="flex-1">
            <p className="text-[14px] font-semibold text-ink">Appearance</p>
            <p className="text-[12px] text-muted">Obsidian Ivory or dark</p>
          </div>
          <ThemeToggle />
        </Card>
      </MotionFade>

      {sections.map((section, sectionIndex) => (
        <MotionFade key={section.title} delay={0.1 + sectionIndex * 0.05}>
          <div className="mt-6">
            <p className="mb-2.5 px-1 text-[12px] font-semibold uppercase tracking-[0.12em] text-muted">
              {section.title}
            </p>
            <Card className="overflow-hidden">
              <ul className="divide-y divide-line">
                {section.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-surface-sunken/60"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-sunken text-ink-soft">
                        <item.icon className="h-[17px] w-[17px]" strokeWidth={1.8} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-semibold text-ink">
                          {item.label}
                        </span>
                        {"sub" in item && item.sub ? (
                          <span className="mt-0.5 block text-[12px] text-muted">
                            {item.sub}
                          </span>
                        ) : null}
                      </span>
                      {item.trailing}
                      <ChevronRight className="h-4 w-4 text-faint" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </MotionFade>
      ))}

      <MotionFade delay={0.2}>
        <div className="mt-6 space-y-2.5">
          <Card className="flex items-center gap-3.5 p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-success-soft text-success">
              <Shield className="h-[17px] w-[17px]" strokeWidth={1.8} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-ink">Tenant-isolated data</p>
              <p className="text-[12px] text-muted">
                Every record is scoped to your library.
              </p>
            </div>
          </Card>

          <form action="/api/signout" method="post">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-surface py-3.5 text-[14px] font-semibold text-danger transition-colors hover:bg-danger-soft"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </form>
        </div>
      </MotionFade>

      <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-[11px] text-faint">
        <Sparkles className="h-3 w-3" />
        Library Manager · Crafted for library owners
      </p>
    </div>
  );
}
