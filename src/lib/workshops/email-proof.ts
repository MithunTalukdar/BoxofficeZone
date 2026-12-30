import { createHmac, timingSafeEqual } from "node:crypto";
import { auth } from "@/lib/auth";

export async function issueWorkshopEmailProof(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  const exp = Math.floor(Date.now() / 1000) + 15 * 60;
  const secret = (await auth.$context).secret;
  const sig = createHmac("sha256", secret).update(`ws-email:${normalized}:${exp}`).digest("hex");
  return `${exp}.${sig}`;
}

export async function verifyWorkshopEmailProof(email: string, proof: string | null | undefined): Promise<boolean> {
  if (!proof || !proof.includes(".")) return false;
  const [expStr, sig] = proof.split(".");
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000) || !sig || !/^[a-f0-9]{64}$/.test(sig)) {
    return false;
  }
  const normalized = email.trim().toLowerCase();
  const secret = (await auth.$context).secret;
  const expected = createHmac("sha256", secret).update(`ws-email:${normalized}:${exp}`).digest("hex");
  try {
    return timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
  } catch {
    return false;
  }
}
