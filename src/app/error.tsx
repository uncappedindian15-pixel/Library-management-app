"use client";

import * as React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { BrandMark } from "@/components/app-shell";
import { Button } from "@/components/ui/primitives";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="ambient flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <BrandMark className="mb-8 h-12 w-12 rounded-2xl" />
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-danger-soft text-danger">
        <AlertTriangle className="h-8 w-8" strokeWidth={1.7} />
      </span>
      <h1 className="font-display text-[28px] font-bold tracking-tight">
        Something went wrong
      </h1>
      <p className="mt-2 max-w-[38ch] text-[15px] leading-relaxed text-muted">
        We hit an unexpected error. Check whether your last change was saved before
        trying again. If the problem
        persists, refresh the app.
      </p>
      <Button onClick={reset} className="mt-7">
        <RotateCcw className="h-4 w-4" strokeWidth={2} />
        Try again
      </Button>
    </main>
  );
}
