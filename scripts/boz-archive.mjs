// Windows CurrentUser DPAPI protects a random key per archive. No plaintext
// rows or secrets go through a command line, log or intermediate disk file.
import { spawnSync } from "node:child_process";
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { gzipSync, gunzipSync } from "node:zlib";
import { readFileSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";

function dpapi(bytes, unwrap) {
  if (process.platform !== "win32") throw Error("Windows profile required");
  const action = unwrap ? "Unprotect" : "Protect";
  const code = "$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Security;" +
    "$b=[Convert]::FromBase64String([Console]::In.ReadToEnd());" +
    "$r=[Security.Cryptography.ProtectedData]::" + action +
    "($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser);" +
    "[Console]::Out.Write([Convert]::ToBase64String($r))";
  const result = spawnSync(join(process.env.SystemRoot, "System32/WindowsPowerShell/v1.0/powershell.exe"),
    ["-NoProfile", "-NonInteractive", "-Command", code], {
      input: bytes.toString("base64"), encoding: "utf8", windowsHide: true, timeout: 30000,
      env: { SystemRoot: process.env.SystemRoot, USERPROFILE: process.env.USERPROFILE, APPDATA: process.env.APPDATA,
        LOCALAPPDATA: process.env.LOCALAPPDATA, TEMP: process.env.TEMP, TMP: process.env.TMP },
    });
  if (result.status !== 0 || !result.stdout) throw Error("Key protection unavailable");
  return Buffer.from(result.stdout, "base64");
}

function portableKey(salt) {
  const secret = process.env.BOZ_BACKUP_PASSPHRASE;
  if (!secret || secret.length < 20) throw Error("Set a strong local backup passphrase first");
  return scryptSync(secret, salt, 32, { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 ** 2 });
}

export function seal(payload, portable = false) {
  const nonce = randomBytes(12);
  const salt = portable ? randomBytes(32) : null;
  const key = portable ? portableKey(salt) : randomBytes(32);
  const header = Buffer.from(JSON.stringify({ format: 1, mode: portable ? "scrypt" : "dpapi",
    wrapped: (salt ?? dpapi(key, false)).toString("base64"), iv: nonce.toString("base64") }) + "\n");
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(header);
  const body = cipher.update(gzipSync(JSON.stringify(payload)));
  return Buffer.concat([header, body, cipher.final(), cipher.getAuthTag()]);
}

export function unseal(buffer) {
  const size = buffer.indexOf(10) + 1;
  if (size <= 1 || size > 16384) throw Error("Invalid header");
  const header = buffer.subarray(0, size);
  const meta = JSON.parse(header);
  if (meta.format !== 1 || !["scrypt", "dpapi"].includes(meta.mode)) throw Error("Unsupported archive");
  const wrapped = Buffer.from(meta.wrapped, "base64");
  const key = meta.mode === "scrypt" ? portableKey(wrapped) : dpapi(wrapped, true);
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(meta.iv, "base64"));
  decipher.setAAD(header);
  decipher.setAuthTag(buffer.subarray(-16));
  const data = Buffer.concat([decipher.update(buffer.subarray(size, -16)), decipher.final()]);
  return JSON.parse(gunzipSync(data, { maxOutputLength: 512 * 1024 ** 2 }));
}

export function saveArchive(payload, portable = false) {
  const name = payload.kind + (payload.source === "legacy" ? "-old" : "") + "-" + new Date().toISOString().replace(/[:.]/g, "-") +
    (portable ? "-portable" : "") + ".boz";
  const buffer = seal(payload, portable);
  if (JSON.stringify(unseal(buffer)) !== JSON.stringify(payload)) throw Error("Archive mismatch");
  if (!process.env.LOCALAPPDATA) throw Error("Missing local profile");
  const roots = [resolve("var/backups"), join(process.env.LOCALAPPDATA, "BoxOfficeZone/Backups")];
  for (const root of roots) {
    mkdirSync(root, { recursive: true });
    const path = join(root, name);
    writeFileSync(path, buffer, { flag: "wx", mode: 0o600, flush: true });
    if (!readFileSync(path).equals(buffer)) throw Error("Copy mismatch");
  }
  console.log("PASS encrypted, verified, two local copies", name);
  return name;
}

export function loadArchive(path) {
  if (!path?.endsWith(".boz") || !existsSync(path)) throw Error("Supply a .boz archive");
  return unseal(readFileSync(path));
}
