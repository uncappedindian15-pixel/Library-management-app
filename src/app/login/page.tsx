import { redirect } from "next/navigation";
import { auth, demoMode, googleConfigured } from "@/auth";
import { BrandMark } from "@/components/app-shell";
import { Button } from "@/components/ui/primitives";
import { ShieldCheck, Sparkles } from "lucide-react";
import { signInAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/dashboard");

  const isDev = process.env.NODE_ENV !== "production";

  return (
    <div className="ambient flex min-h-dvh flex-col lg:flex-row">
      {/* Brand panel */}
      <div className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-ink p-12 text-background dark:bg-surface lg:flex">
        <div className="flex items-center gap-3">
          <BrandMark className="h-10 w-10 rounded-2xl" />
          <span className="font-display text-[22px] font-bold tracking-tight">
            Library <span className="text-accent">Manager</span>
          </span>
        </div>

        <div className="relative">
          <p className="mb-4 text-[13px] font-semibold uppercase tracking-[0.2em] text-accent">
            The library operating system
          </p>
          <h1 className="font-display text-[44px] font-bold leading-[1.08] tracking-tight text-balance">
            Every seat. Every student.
            <br />
            Every rupee. In order.
          </h1>
          <p className="mt-5 max-w-[44ch] text-[16px] leading-relaxed text-background/60 dark:text-muted">
            Admit in seconds, fill seats without conflicts, and let fees collect
            themselves — from the phone in your pocket.
          </p>

          <div className="mt-10 grid max-w-md grid-cols-3 gap-3">
            {["Seats", "Fees", "Students"].map((label, i) => (
              <div
                key={label}
                className="rounded-2xl border border-background/10 bg-background/5 p-4 backdrop-blur-sm"
              >
                <p className="font-display text-[22px] font-bold tabular">
                  {i === 0 ? "24" : i === 1 ? "₹0" : "30s"}
                </p>
                <p className="mt-1 text-[11px] uppercase tracking-wide text-background/50">
                  {i === 0 ? "Seats, live" : i === 1 ? "Missed dues" : "Admission"}
                </p>
              </div>
            ))}
          </div>
        </div>

        <p className="flex items-center gap-2 text-[12px] text-background/40 dark:text-faint">
          <ShieldCheck className="h-4 w-4" />
          Tenant-isolated data · Google-secured sign-in
        </p>
      </div>

      {/* Sign-in panel */}
      <div className="flex flex-1 flex-col justify-center px-6 py-12 sm:px-12 lg:max-w-[520px]">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-10 flex items-center gap-2.5 lg:hidden">
            <BrandMark />
            <span className="font-display text-[20px] font-bold tracking-tight">
              Library <span className="text-accent">Manager</span>
            </span>
          </div>

          <h2 className="font-display text-[28px] font-bold tracking-tight">
            Welcome back
          </h2>
          <p className="mt-2 text-[15px] text-muted">
            Sign in to run your library.
          </p>

          <div className="mt-8 space-y-3">
            {googleConfigured ? (
              <form action={signInAction}>
                <Button type="submit" size="lg" variant="outline" className="w-full">
                  <GoogleGlyph />
                  Continue with Google
                </Button>
              </form>
            ) : null}

            {isDev && demoMode ? (
              <form action={signInAction}>
                <input type="hidden" name="demo" value="1" />
                <Button type="submit" size="lg" className="w-full">
                  <Sparkles className="h-[17px] w-[17px]" />
                  Enter demo workspace
                </Button>
              </form>
            ) : null}
          </div>

          {!googleConfigured ? (
            <div className="mt-6 rounded-2xl border border-line bg-surface-sunken/60 px-4 py-3.5">
              <p className="text-[12px] leading-relaxed text-muted">
                <span className="font-semibold text-ink">Local preview.</span> Google
                OAuth isn&apos;t configured in this environment. Add
                AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET to enable owner sign-in.
              </p>
            </div>
          ) : null}

          <p className="mt-8 text-[12px] leading-relaxed text-faint">
            By continuing you agree to the Terms of Service and Privacy Policy.
            Owner access only — staff accounts arrive in a future update.
          </p>
        </div>
      </div>
    </div>
  );
}

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.09 3.57-5.17 3.57-8.81Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.8.14-1.57.38-2.29v-3.1H1.29a12 12 0 0 0 0 10.78l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44A11.98 11.98 0 0 0 12 0 12 12 0 0 0 1.29 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76Z"
      />
    </svg>
  );
}
