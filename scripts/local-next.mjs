import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import pg from "pg";
import { pendingPreviewChanges, upgradePreview } from "./preview-schema.mjs";

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const host = "127.0.0.1";
const port = 55439;
const directory = "./var/ui-postgres";

async function checkDatabase(connectionString) {
  const client = new pg.Client({ connectionString, connectionTimeoutMillis: 5000, query_timeout: 5000 });
  try {
    await client.connect();
    if ((await pendingPreviewChanges(client)).length) {
      throw new Error("The running preview database needs an update. Restart the dev script that owns var/ui-postgres first.");
    }
  } finally {
    await client.end();
  }
}

export async function runLocalNext(args, env, databaseUrl = env.DATABASE_URL) {
  const url = databaseUrl && new URL(databaseUrl);
  const local = url && ["postgres:", "postgresql:"].includes(url.protocol)
    && [host, "localhost"].includes(url.hostname) && Number(url.port) === port;
  let db, server;
  try {
    if (local) {
      env.BOZ_LOCAL_PGLITE = "1";
      try {
        await checkDatabase(databaseUrl);
        console.log("Reusing local database on port", port);
      } catch (error) {
        // Only start a database on a closed port. Never replace a failed login
        // or an incompatible server with a second writer to the same files.
        if (error.code !== "ECONNREFUSED") throw error;
        if (!existsSync(`${directory}/PG_VERSION`)) {
          throw new Error(`Restore the existing database at ${directory} or configure another DATABASE_URL.`);
        }
        console.log("Starting local database from", directory);
        const { PGlite } = await import("@electric-sql/pglite");
        const { PGLiteSocketServer } = await import("@electric-sql/pglite-socket");
        db = await PGlite.create(directory);
        const applied = await upgradePreview(db);
        if (applied) console.log("Applied", applied, "local preview migrations.");
        server = new PGLiteSocketServer({ db, host, port, maxConnections: 40 });
        await server.start();
        await checkDatabase(databaseUrl);
      }
    }

    const flags = args[0] === "build" ? ["--max-old-space-size=4096"] : [];
    const child = spawn(process.execPath, [...flags, next, ...args], { stdio: "inherit", env });
    const stop = signal => child.kill(signal);
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
    const [code] = await once(child, "exit");
    process.exitCode = code ?? 1;
  } finally {
    await server?.stop();
    await db?.close();
  }
}
