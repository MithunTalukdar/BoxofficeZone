import crypto from "node:crypto";

function sha256(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

export function isValidCronRequest(request: Request, envSecret = process.env.CRON_SECRET): boolean {
  if (!envSecret) return false;
  const auth = request.headers.get("authorization");
  if (!auth) return false;
  const expected = `Bearer ${envSecret}`;
  return crypto.timingSafeEqual(sha256(auth), sha256(expected));
}
