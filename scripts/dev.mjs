import nextEnv from "@next/env";
import { runLocalNext } from "./local-next.mjs";

// Let Next load its own env files in the child so edits still trigger reloads.
const env = { ...process.env };
const { combinedEnv } = nextEnv.loadEnvConfig(process.cwd(), true);
await runLocalNext(
  ["dev", ...process.argv.slice(2)],
  env,
  combinedEnv.BOZ_DB_DRIVER?.trim().toLowerCase() === "mongodb" ? undefined : combinedEnv.DATABASE_URL,
);
