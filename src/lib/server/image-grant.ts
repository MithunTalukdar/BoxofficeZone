import { createHmac, timingSafeEqual } from "node:crypto";
import { auth } from "@/lib/auth";

function signature(key: string, path: string, owner: string, until: number) {
  return createHmac("sha256", key).update(JSON.stringify(["read-image", path, owner, until])).digest("hex");
}

export async function imageSigner(ttl: number) {
  const { secret } = await auth.$context;
  const until = Math.floor(Date.now() / 1000) + Math.min(300, ttl);
  return (path: string, owner: string) => path + "?until=" + until + "&sig=" + signature(secret, path, owner, until);
}

export async function validImageGrant(url: URL, owner: string) {
  const until = Number(url.searchParams.get("until"));
  const sig = url.searchParams.get("sig") ?? "";
  if (!Number.isSafeInteger(until) || until <= Date.now() / 1000 || !/^[a-f0-9]{64}$/.test(sig)) return false;
  const expected = signature((await auth.$context).secret, url.pathname, owner, until);
  return timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}
