#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const DEFAULT_ENV_FILE = ".env.development.local";
const argIdx = process.argv.indexOf("--file");
const envFile = argIdx !== -1 && process.argv[argIdx + 1] ? process.argv[argIdx + 1] : DEFAULT_ENV_FILE;

function parseEnv(filePath) {
  const vars = new Map();
  if (!existsSync(filePath)) return vars;
  for (const rawLine of readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = /^([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/.exec(line);
    if (!match) continue;
    const key = match[1];
    const value = match[2].trim().replace(/^(['"])(.*)\1$/, "$2").trim();
    vars.set(key, value);
  }
  return vars;
}

const vars = parseEnv(envFile);
const has = (k) => {
  const v = vars.get(k);
  return typeof v === "string" && v.length > 0;
};

const groups = [
  {
    batch: "Core (Local Runtime)",
    keys: ["DATABASE_URL", "BETTER_AUTH_SECRET", "BETTER_AUTH_URL"],
  },
  {
    batch: "Batch 2 — PayPal Sandbox",
    keys: ["PAYPAL_ENV", "PAYPAL_CLIENT_ID", "PAYPAL_CLIENT_SECRET", "NEXT_PUBLIC_PAYPAL_CLIENT_ID", "PAYPAL_WEBHOOK_ID"],
  },
  {
    batch: "Batch 2 — Razorpay Test Mode",
    keys: ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET"],
  },
  {
    batch: "Batch 3 — Bunny Storage",
    keys: ["BUNNY_STORAGE_ZONE", "BUNNY_STORAGE_HOST", "BUNNY_STORAGE_ACCESS_KEY"],
  },
  {
    batch: "Batch 3 — Bunny Stream",
    keys: ["BUNNY_STREAM_LIBRARY_ID", "BUNNY_STREAM_API_KEY", "BUNNY_STREAM_TOKEN_AUTH_KEY", "BUNNY_STREAM_CDN_HOSTNAME"],
  },
  {
    batch: "Batch 4 — Google OAuth & Resend Email",
    keys: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "RESEND_API_KEY", "RESEND_FROM_EMAIL", "NEXT_PUBLIC_APP_URL"],
  },
  {
    batch: "Batch 6 — Staging Cron & Analytics (optional)",
    keys: ["CRON_SECRET", "NEXT_PUBLIC_GA_MEASUREMENT_ID"],
  },
];

const warnings = [];
if ((has("PAYPAL_CLIENT_ID") || has("PAYPAL_CLIENT_SECRET")) && vars.get("PAYPAL_ENV") !== "sandbox") {
  warnings.push("PAYPAL_ENV is not 'sandbox' — src/lib/paypal.ts defaults to LIVE (api-m.paypal.com) when PAYPAL_ENV !== 'sandbox'.");
}
if (has("RAZORPAY_KEY_ID") && !vars.get("RAZORPAY_KEY_ID").startsWith("rzp_test_")) {
  warnings.push("RAZORPAY_KEY_ID does not start with 'rzp_test_' — verify this is a test-mode key, not live.");
}
if ((has("GOOGLE_CLIENT_ID") || has("GOOGLE_CLIENT_SECRET")) && has("BETTER_AUTH_URL")) {
  const url = vars.get("BETTER_AUTH_URL");
  if (/^http:\/\//i.test(url) && !/^http:\/\/localhost(:\d+)?(\/|$)/i.test(url)) {
    warnings.push("BETTER_AUTH_URL uses a non-localhost http:// origin; register http://localhost:3000/api/auth/callback/google for local Google OAuth testing.");
  }
}

const backupDir = path.join(process.cwd(), "var", "backups");
const backups = existsSync(backupDir) ? readdirSync(backupDir).filter((f) => f.endsWith(".boz")) : [];
const portableBackups = backups.filter((f) => f.endsWith("-portable.boz"));

const report = {
  envFile,
  envFileExists: existsSync(envFile),
  batches: groups.map((g) => {
    const present = g.keys.filter(has);
    const missing = g.keys.filter((k) => !has(k));
    return {
      batch: g.batch,
      ready: missing.length === 0,
      present,
      missing,
    };
  }),
  backups: {
    localEncryptedCount: backups.length - portableBackups.length,
    portableCount: portableBackups.length,
    hasMongoStagingEnvFile: existsSync(".env.mongodb.local"),
  },
  warnings,
};

console.log(JSON.stringify(report, null, 2));
