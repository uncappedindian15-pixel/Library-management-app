import { describe, expect, it } from "vitest";
import { canLinkGoogleSubject, verifiedGoogleIdentity } from "@/lib/google-identity";

const valid = { provider: "google", email: " Owner@Example.com ", emailVerified: true, subject: "google-123", providerAccountId: "google-123" };

describe("Google identity safeguards", () => {
  it("normalizes a verified Google identity", () => {
    expect(verifiedGoogleIdentity(valid)).toEqual({ email: "owner@example.com", googleSub: "google-123" });
  });
  it.each([false, undefined, "true", null])("rejects an unverified email (%s)", (emailVerified) => {
    expect(verifiedGoogleIdentity({ ...valid, emailVerified })).toBeNull();
  });
  it("rejects a different provider", () => {
    expect(verifiedGoogleIdentity({ ...valid, provider: "credentials" })).toBeNull();
  });
  it("rejects missing email and mismatched subject", () => {
    expect(verifiedGoogleIdentity({ ...valid, email: " " })).toBeNull();
    expect(verifiedGoogleIdentity({ ...valid, subject: "another-subject" })).toBeNull();
  });
  it("refuses to relink an email already bound to another Google account", () => {
    expect(canLinkGoogleSubject("old-subject", "new-subject")).toBe(false);
    expect(canLinkGoogleSubject("same", "same")).toBe(true);
    expect(canLinkGoogleSubject(null, "first-link")).toBe(true);
  });
});
