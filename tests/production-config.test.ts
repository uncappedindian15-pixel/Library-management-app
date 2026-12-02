import { describe, expect, it } from "vitest";
import { productionConfigErrors } from "@/lib/production-config";
const valid = {
  DATABASE_URL: "postgresql://owner:password@database.example.com/studyos",
  AUTH_SECRET: "a".repeat(40), CRON_SECRET: "b".repeat(40),
  AUTH_GOOGLE_ID: "google-id", AUTH_GOOGLE_SECRET: "google-secret",
  NEXT_PUBLIC_APP_URL: "https://studyos.example.com",
};
describe("production configuration preflight", () => {
  it("accepts configured production values", () => expect(productionConfigErrors(valid)).toEqual([]));
  it("lists missing keys without printing values", () => expect(productionConfigErrors({})).toHaveLength(6));
  it("rejects demo mode", () => expect(productionConfigErrors({ ...valid, STUDYOS_DEMO_MODE: "true" })).toContain("STUDYOS_DEMO_MODE must not be enabled"));
  it.each(["http://example.com", "https://localhost", "https://example.com/path", "https://user:secret@example.com"]) ("rejects unsafe app origin %s", (url) => {
    expect(productionConfigErrors({ ...valid, NEXT_PUBLIC_APP_URL: url }).length).toBeGreaterThan(0);
  });
  it("rejects invalid database and short/reused secrets", () => {
    expect(productionConfigErrors({ ...valid, DATABASE_URL: "https://database.example.com", AUTH_SECRET: "short", CRON_SECRET: "short" })).toHaveLength(4);
  });
});
