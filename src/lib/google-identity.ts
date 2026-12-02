type GoogleIdentityInput = {
  provider?: string;
  email?: string | null;
  emailVerified?: unknown;
  subject?: string | null;
  providerAccountId?: string;
};

/** Never link an unverified email or a mismatched Google subject. */
export function verifiedGoogleIdentity(input: GoogleIdentityInput) {
  if (
    input.provider !== "google" ||
    input.emailVerified !== true ||
    !input.email?.trim() ||
    !input.subject ||
    input.subject !== input.providerAccountId
  ) return null;
  return { email: input.email.trim().toLowerCase(), googleSub: input.subject };
}

export function canLinkGoogleSubject(existing: string | null, incoming: string) {
  return existing === null || existing === incoming;
}
