import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { canLinkGoogleSubject, verifiedGoogleIdentity } from "@/lib/google-identity";

const googleConfigured =
  Boolean(process.env.AUTH_GOOGLE_ID) && Boolean(process.env.AUTH_GOOGLE_SECRET);

export const demoMode = process.env.STUDYOS_DEMO_MODE === "true";

/**
 * Owner authentication: Google OAuth only at launch.
 *
 * In local demo mode (no Google credentials), the session helper falls back
 * to a seeded demo owner so the product can be previewed. Demo mode is
 * refused when NODE_ENV === "production" — it can never bypass real auth on a
 * deployed instance.
 */
export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  providers: googleConfigured
    ? [
        Google({
          clientId: process.env.AUTH_GOOGLE_ID,
          clientSecret: process.env.AUTH_GOOGLE_SECRET,
        }),
      ]
    : [],
  callbacks: {
    async signIn({ user, account, profile }) {
      const identity = verifiedGoogleIdentity({
        provider: account?.provider,
        email: user.email,
        emailVerified: profile?.email_verified,
        subject: profile?.sub,
        providerAccountId: account?.providerAccountId,
      });
      if (!identity) return false;
      const { email, googleSub } = identity;
      const existing = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);

      if (existing[0] && !canLinkGoogleSubject(existing[0].googleSub, googleSub)) {
        return false;
      }

      if (existing.length === 0) {
        await db.insert(users).values({
          email,
          name: user.name ?? null,
          avatarUrl: user.image ?? null,
          googleSub,
        });
      } else if (!existing[0].googleSub) {
        await db
          .update(users)
          .set({ googleSub, avatarUrl: user.image ?? existing[0].avatarUrl })
          .where(eq(users.id, existing[0].id));
      }
      return true;
    },
    async jwt({ token }) {
      if (token.email && !token.userId) {
        const [row] = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.email, token.email.toLowerCase()))
          .limit(1);
        if (row) token.userId = row.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.userId && session.user) {
        (session.user as { id?: string }).id = token.userId as string;
      }
      return session;
    },
  },
  pages: { signIn: "/login" },
});

export { googleConfigured };
