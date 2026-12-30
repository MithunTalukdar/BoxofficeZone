import { randomBytes, randomUUID } from "crypto";
import { prisma } from "@/lib/auth";
import { getSiteUrl } from "@/lib/site-url";

// Email-link refund/cancellation requests for entity types with no
// dashboard self-service (Donation — donors are frequently guests with no
// account) or where the buyer asked for it to work by email regardless
// (MarketingBooking). Reuses better-auth's Verification table as a generic
// signed-token store, same pattern as judge-login.ts's password-reset links.
// The token is long-lived (30 days) — the actual gate on whether a request
// can be filed is the entity's own time window (see the public route),
// checked at submit time, not token expiry.
const TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;

function identifierFor(entityType: "MarketingBooking" | "Donation", entityId: string) {
  return `refund-link:${entityType}:${entityId}`;
}

export async function createRefundRequestLink(entityType: "MarketingBooking" | "Donation", entityId: string): Promise<string> {
  const token = randomBytes(24).toString("base64url");
  await prisma.verification.create({
    data: {
      id: randomUUID(),
      identifier: identifierFor(entityType, entityId),
      value: token,
      expiresAt: new Date(Date.now() + TOKEN_TTL_SECONDS * 1000),
    },
  });
  const params = new URLSearchParams({ type: entityType, id: entityId, token });
  return `${getSiteUrl()}/refund-request?${params.toString()}`;
}

export async function verifyRefundRequestToken(entityType: "MarketingBooking" | "Donation", entityId: string, token: string): Promise<boolean> {
  if (!token) return false;
  const row = await prisma.verification.findFirst({
    where: { identifier: identifierFor(entityType, entityId), value: token, expiresAt: { gt: new Date() } },
  });
  return !!row;
}
