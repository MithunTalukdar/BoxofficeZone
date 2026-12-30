import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";

const local = resolve("var/private-projects");
const hosts = new Set(["storage", "uk.storage", "ny.storage", "la.storage", "sg.storage",
  "se.storage", "br.storage", "jh.storage", "syd.storage"].map(prefix => prefix + ".bunnycdn.com"));

function options() {
  const host = process.env.BUNNY_STORAGE_HOST?.trim();
  const zone = process.env.BUNNY_STORAGE_ZONE?.trim();
  const key = process.env.BUNNY_STORAGE_ACCESS_KEY?.trim();
  if (!host && !zone && !key) return null;
  if (!host || !hosts.has(host) || !zone || !/^[a-z0-9-]+$/i.test(zone) || !key)
    throw Error("Incomplete project storage configuration");
  return { host, zone, key };
}

async function store(id: string, method: "PUT" | "GET" | "DELETE", data?: Buffer) {
  if (!/^(local|storage)-[a-f0-9-]{36}$/.test(id)) throw Error("Invalid image");
  const file = id + ".webp";
  if (id.startsWith("local-")) {
    const path = resolve(local, file);
    if (method === "GET") return readFile(path);
    if (method === "PUT") {
      await mkdir(local, { recursive: true, mode: 0o700 });
      await writeFile(path, data!, { flag: "wx", mode: 0o600 });
    } else {
      await unlink(path).catch(error => { if (error.code !== "ENOENT") throw error; });
    }
    return;
  }
  const config = options();
  if (!config) throw Error("Storage unavailable");
  const response = await fetch("https://" + config.host + "/" + config.zone + "/projects/" + file, {
    method, headers: { AccessKey: config.key, "Content-Type": "application/octet-stream" },
    body: data ? new Uint8Array(data) : undefined, signal: AbortSignal.timeout(20000),
    redirect: "error", cache: "no-store",
  });
  if (method === "GET" && response.status === 200) return Buffer.from(await response.arrayBuffer());
  await response.body?.cancel();
  if (!response.ok && !(method === "DELETE" && response.status === 404)) throw Error("Storage request failed");
}

export async function writeProjectImage(bytes: Buffer) {
  const id = (options() ? "storage-" : "local-") + randomUUID();
  await store(id, "PUT", bytes);
  return id;
}

export const readProjectImage = (id: string) => store(id, "GET");
export const removeProjectImage = (id: string) => store(id, "DELETE");
