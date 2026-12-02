import { loadEnvConfig } from "@next/env";
import { productionConfigErrors } from "../src/lib/production-config";

// Explicit opt-in: deployment checks should not silently inherit local demo env.
if (process.argv.includes("--local-env")) loadEnvConfig(process.cwd(), false);
const errors = productionConfigErrors(process.env);
if (errors.length) {
  console.error("Production configuration is NOT ready:\n" + errors.map((e) => `- ${e}`).join("\n"));
  process.exitCode = 1;
} else {
  console.log("Production configuration shape is valid. No credentials were printed.");
  console.log("Still required: live database, Google callback, cron and tenant-isolation acceptance tests.");
}
