"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Armchair,
  Bell,
  Home,
  MoreHorizontal,
  Plus,
  ReceiptIndianRupee,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { QuickAddSheet } from "@/components/quick-add-sheet";

const NAV = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/students", label: "Students", icon: Users },
  { href: "/seats", label: "Seats", icon: Armchair },
  { href: "/fees", label: "Fees", icon: ReceiptIndianRupee },
  { href: "/more", label: "More", icon: MoreHorizontal },
];

export function AppShell({
  children,
  libraryName,
  unreadCount,
  quickAdd,
}: {
  children: React.ReactNode;
  libraryName: string;
  unreadCount: number;
  quickAdd: {
    fees: { full_time: number; ht_morning: number; ht_afternoon: number };
    seats: Array<{ id: string; number: number; state: string; occupants: number }>;
  };
}) {
  const pathname = usePathname();
  const [quickOpen, setQuickOpen] = React.useState(false);

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);

  return (
    <div className="min-h-dvh bg-background">
      {/* ------------------------------ Desktop sidebar ------------------------------ */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-line bg-surface px-4 py-6 lg:flex">
        <Link href="/dashboard" className="mb-8 flex items-center gap-2.5 px-2">
          <BrandMark />
          <span className="font-display text-[17px] font-bold tracking-tight">
            Library <span className="text-accent">Manager</span>
          </span>
        </Link>

        <nav className="flex flex-1 flex-col gap-1">
          {NAV.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group relative flex items-center gap-3 rounded-2xl px-3.5 py-3 text-[14px] font-medium transition-colors",
                  active
                    ? "bg-accent-soft text-accent-ink"
                    : "text-ink-soft hover:bg-surface-sunken hover:text-ink",
                )}
              >
                <item.icon
                  className={cn("h-[19px] w-[19px]", active && "text-accent")}
                  strokeWidth={1.8}
                />
                {item.label}
                {item.href === "/more" && unreadCount > 0 ? (
                  <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <button
          onClick={() => setQuickOpen(true)}
          className="mb-4 flex h-[52px] items-center justify-center gap-2 rounded-2xl bg-ink text-[15px] font-semibold text-background transition-transform active:scale-[0.98] dark:bg-accent dark:text-accent-ink"
        >
          <Plus className="h-[18px] w-[18px]" strokeWidth={2.2} />
          Quick Add
        </button>

        <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface-sunken/60 px-3 py-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft font-display text-sm font-bold text-accent-ink">
            {libraryName.charAt(0)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-ink">{libraryName}</p>
            <p className="text-[11px] text-muted">Owner workspace</p>
          </div>
        </div>
      </aside>

      {/* ------------------------------ Main ------------------------------ */}
      <div className="lg:pl-[248px]">
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1080px] px-4 pb-32 pt-5 focus:outline-none sm:px-6 lg:px-10 lg:pb-14 lg:pt-9"
        >
          {children}
        </main>
      </div>

      {/* ------------------------------ Mobile bottom nav ------------------------------ */}
      <nav className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
        <div className="pointer-events-none absolute inset-x-0 -top-8 h-8 bg-gradient-to-t from-background to-transparent" />
        <div className="border-t border-line bg-surface/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
          <div className="relative mx-auto flex max-w-md items-end justify-between px-3 pt-1.5">
            {NAV.map((item, index) => {
              const active = isActive(item.href);
              const isCenter = index === 2;
              if (isCenter) {
                return (
                  <div key={item.href} className="relative flex w-[72px] flex-col items-center">
                    <button
                      onClick={() => setQuickOpen(true)}
                      aria-label="Quick Add student"
                      className="absolute -top-7 flex h-[58px] w-[58px] items-center justify-center rounded-[20px] bg-accent text-white shadow-lg shadow-accent/30 transition-transform active:scale-90 dark:text-accent-ink"
                    >
                      <Plus className="h-6 w-6" strokeWidth={2.4} />
                    </button>
                    <Link
                      href={item.href}
                      className={cn(
                        "mt-9 flex flex-col items-center gap-1 pb-2 text-[10px] font-semibold",
                        active ? "text-accent" : "text-muted",
                      )}
                    >
                      <item.icon className="h-[19px] w-[19px]" strokeWidth={1.8} />
                      {item.label}
                    </Link>
                  </div>
                );
              }
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex w-[60px] flex-col items-center gap-1 py-2 text-[10px] font-semibold transition-colors",
                    active ? "text-accent" : "text-muted",
                  )}
                >
                  <item.icon
                    className="h-[21px] w-[21px]"
                    strokeWidth={active ? 2.1 : 1.7}
                  />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* ------------------------------ Quick Add sheet ------------------------------ */}
      <AnimatePresence>
        {quickOpen ? (
          <QuickAddSheet
            fees={quickAdd.fees}
            seats={quickAdd.seats}
            onClose={() => setQuickOpen(false)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-[11px] bg-ink dark:bg-accent",
        className,
      )}
    >
      <span className="font-display text-[15px] font-extrabold text-background dark:text-accent-ink">
        L
      </span>
      <span className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-accent dark:bg-accent-ink" />
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
  back,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  back?: { href: string; label?: string };
}) {
  return (
    <header className="mb-6 flex items-start justify-between gap-4">
      <div className="min-w-0">
        {back ? (
          <Link
            href={back.href}
            className="mb-2 inline-flex items-center gap-1 text-[13px] font-medium text-muted hover:text-ink"
          >
            <X className="h-3.5 w-3.5 rotate-45" />
            {back.label ?? "Back"}
          </Link>
        ) : null}
        <h1 className="font-display text-[26px] font-bold leading-tight tracking-tight text-ink sm:text-[30px]">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-1 text-[14px] text-muted">{subtitle}</p>
        ) : null}
      </div>
      {action}
    </header>
  );
}

export function NotificationBell({
  unreadCount,
  className,
}: {
  unreadCount: number;
  className?: string;
}) {
  return (
    <Link
      href="/notifications"
      aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
      className={cn(
        "relative flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition-colors hover:bg-surface-sunken",
        className,
      )}
    >
      <Bell className="h-[19px] w-[19px]" strokeWidth={1.8} />
      {unreadCount > 0 ? (
        <span className="absolute right-2 top-2 flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-60" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-danger ring-2 ring-surface" />
        </span>
      ) : null}
    </Link>
  );
}

export function MotionFade({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      data-entrance-fade
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.45, delay: reduceMotion ? 0 : delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
