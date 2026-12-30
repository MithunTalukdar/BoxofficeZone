// Run the optimized local preview against the same database as next dev.
// Keep development credentials out of the regular production build.
import { networkInterfaces } from "node:os";
import { existsSync } from "node:fs";
import { runLocalNext } from "./local-next.mjs";

const [action, address] = process.argv.slice(2);
if (!["build", "start"].includes(action)) throw new Error("Expected build or start");
const local = Object.values(networkInterfaces()).flat().filter(
  entry => entry?.family === "IPv4" && /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(entry.address)
);
const loopback = address === "localhost";
const host = loopback ? "127.0.0.1" : address ?? local.find(entry => entry.address === "192.168.0.159")?.address ?? local[0]?.address;
if (!host || (!loopback && !local.some(entry => entry.address === host))) {
  throw new Error("Connect to the LAN and use a local private IPv4 address.");
}
if (!process.env.BETTER_AUTH_SECRET || !process.env.DATABASE_URL ||
    !["127.0.0.1", "localhost"].includes(new URL(process.env.DATABASE_URL).hostname)) {
  throw new Error("The preview requires a local database and BETTER_AUTH_SECRET.");
}

const env = {
  ...process.env,
  BETTER_AUTH_URL: `http://${loopback ? "localhost" : host}:3100`,
  ...(loopback ? { BOZ_FAST_PREVIEW: "1", RAYON_NUM_THREADS: "1" } : {}),
};
if (loopback && action === "start" && !existsSync(".next/BUILD_ID")) {
  throw new Error("Run npm run build:fast before starting the preview.");
}

const args = action === "build"
  ? ["build"]
  : ["start", "--hostname", host, "--port", "3100"];
await runLocalNext(args, env);
