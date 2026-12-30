import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { sendVerificationDecisionEmail } from "@/lib/server/verification-emails";
import { createNotification } from "@/lib/notifications";
import { applyRequestedVisibilityAfterVerification, type VerifiedVisibility } from "@/lib/server/organizer-verification-publish";

const patchSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  reviewNote: z.string().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("verifications", "edit");
  if (error) return error;

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }

  const existing = await prisma.organizerVerificationRequest.findUnique({
    where: { id },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Verification request not found." } }, { status: 404 });
  }

  const { status, reviewNote } = parsed.data;

  const [updated] = await prisma.$transaction([
    prisma.organizerVerificationRequest.update({
      where: { id },
      data: { status, reviewedAt: new Date(), reviewedById: session!.user.id, reviewNote: reviewNote ?? null },
    }),
    prisma.organizerProfile.updateMany({ where: { userId: existing.userId }, data: { isVerified: status === "approved" } }),
  ]);

  sendVerificationDecisionEmail({
    accountLabel: "organizer",
    status,
    user: existing.user,
    reviewNote,
  }).catch(err => console.error("Failed to send organizer verification decision email:", err));

  // Approval: move the organizer's Draft festival to the visibility they asked
  // for (if it's ready). The wish is cleared either way so it only applies once.
  if (status === "approved" && (existing.requestedVisibility === "public" || existing.requestedVisibility === "creator")) {
    await applyRequestedVisibilityAfterVerification(prisma, existing.userId, existing.requestedVisibility as VerifiedVisibility)
      .catch((err) => console.error("Failed to apply requested visibility after verification approval:", err));
  }
  if (existing.requestedVisibility) {
    await prisma.organizerVerificationRequest.update({ where: { id }, data: { requestedVisibility: null } }).catch(() => {});
  }

  if (status === "approved") {
    await createNotification(prisma, {
      userId: existing.userId,
      source: "Super Admin",
      title: "Verification Approved",
      body: "Your organizer profile has been verified — the verified badge is now live on your festivals.",
      link: "/organizer-dashboard?section=edit-profile",
      audience: "organizer",
      category: "verification_status",
    });
  }

  return NextResponse.json({ data: updated });
}
