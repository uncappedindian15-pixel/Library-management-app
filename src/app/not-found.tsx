import Link from "next/link";
import { Compass } from "lucide-react";
import { BrandMark } from "@/components/app-shell";
import { Button } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <main className="ambient flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <BrandMark className="mb-8 h-12 w-12 rounded-2xl" />
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-surface-sunken text-muted">
        <Compass className="h-8 w-8" strokeWidth={1.6} />
      </span>
      <h1 className="font-display text-[28px] font-bold tracking-tight">
        This page wandered off
      </h1>
      <p className="mt-2 max-w-[36ch] text-[15px] leading-relaxed text-muted">
        The page you&apos;re looking for doesn&apos;t exist or has moved. Let&apos;s get
        you back to your library.
      </p>
      <Button asChild className="mt-7">
        <Link href="/dashboard">Back to dashboard</Link>
      </Button>
    </main>
  );
}
