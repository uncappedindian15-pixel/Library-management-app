export function productionConfigErrors(env: Record<string, string | undefined>): string[] {
  const errors: string[] = [];
  for (const key of ["DATABASE_URL", "AUTH_SECRET", "AUTH_GOOGLE_ID", "AUTH_GOOGLE_SECRET", "CRON_SECRET", "NEXT_PUBLIC_APP_URL"]) {
    if (!env[key]?.trim()) errors.push(`${key} is required`);
  }
  for (const key of ["AUTH_SECRET", "CRON_SECRET"]) {
    if (env[key] && env[key]!.length < 32) errors.push(`${key} must contain at least 32 characters`);
  }
  if (env.AUTH_SECRET && env.AUTH_SECRET === env.CRON_SECRET) errors.push("AUTH_SECRET and CRON_SECRET must be different");
  if (env.STUDYOS_DEMO_MODE === "true") errors.push("STUDYOS_DEMO_MODE must not be enabled");
  if (env.DATABASE_URL) {
    try {
      const url = new URL(env.DATABASE_URL);
      if (!["postgres:", "postgresql:"].includes(url.protocol)) errors.push("DATABASE_URL must use postgres:// or postgresql://");
    } catch { errors.push("DATABASE_URL must be a valid connection URL"); }
  }
  if (env.NEXT_PUBLIC_APP_URL) {
    try {
      const url = new URL(env.NEXT_PUBLIC_APP_URL);
      if (url.protocol !== "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) errors.push("NEXT_PUBLIC_APP_URL must be a public HTTPS URL");
      if (url.username || url.password || url.search || url.hash || url.pathname !== "/") errors.push("NEXT_PUBLIC_APP_URL must be an origin without credentials, path, query or fragment");
    } catch { errors.push("NEXT_PUBLIC_APP_URL must be a valid URL"); }
  }
  return errors;
}
