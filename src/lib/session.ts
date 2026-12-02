import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth, demoMode } from "@/auth";
import { db } from "@/db/client";
import { libraries, users, type Library, type User } from "@/db/schema";

export type SessionContext = {
  user: User;
  library: Library | null;
  isDemo: boolean;
};

/**
 * Resolves the signed-in owner and their library. Redirects to /login when
 * unauthenticated. Every server action and page must go through this.
 */
export async function requireSession(): Promise<SessionContext> {
  const session = await auth();
  const sessionUserId = (session?.user as { id?: string } | undefined)?.id;

  if (sessionUserId) {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, sessionUserId))
      .limit(1);
    if (user) {
      const [library] = await db
        .select()
        .from(libraries)
        .where(eq(libraries.ownerUserId, user.id))
        .limit(1);
      return { user, library: library ?? null, isDemo: false };
    }
  }

  // Local preview only. NEVER reachable on a production build — demo auth
  // cannot bypass Google sign-in on a deployed instance.
  if (demoMode && process.env.NODE_ENV !== "production") {
    const [demoUser] = await db
      .select()
      .from(users)
      .where(eq(users.isDemo, true))
      .limit(1);
    if (demoUser) {
      const [library] = await db
        .select()
        .from(libraries)
        .where(eq(libraries.ownerUserId, demoUser.id))
        .limit(1);
      return { user: demoUser, library: library ?? null, isDemo: true };
    }
  }

  redirect("/login");
}

/** Convenience: session + the library, or redirect to onboarding. */
export async function requireLibrary(): Promise<
  SessionContext & { library: Library }
> {
  const context = await requireSession();
  if (!context.library) redirect("/onboarding");
  if (!context.library.onboardingComplete) redirect("/onboarding");
  return context as SessionContext & { library: Library };
}
