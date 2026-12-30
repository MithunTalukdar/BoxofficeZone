import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizer, getOrganizerFestival } from "@/lib/organizer-auth";
import { sendInvitationToSubmit } from "@/lib/server/invitation-emails";
import { getCreditBreakdown, saveInvitation, type InviteLimitPlanId } from "@/lib/server/inviteCredits";

// A single unified credit ledger (src/lib/server/inviteCredits.ts) backs
// both the free credits a Pro/Premium membership grants and any purchased
// Submitter Invite Credit packs — each row already knows its own
// expiresAt, so "remaining" is just a sum, not a recomputed trailing
// window. `limit`/`used` here are the total granted/consumed across every
// currently-unexpired row (membership + purchased combined), which is what
// lets the organizer-facing UI say things like "15 of 60 invites used."
async function getInviteQuota(organizerId: string, organizerMembership: string | undefined) {
  const planId: InviteLimitPlanId = organizerMembership === "pro" || organizerMembership === "premium" ? organizerMembership : "free";

  const activeSub = planId !== "free"
    ? await prisma.membershipSubscription.findFirst({
        where: { userId: organizerId, role: "organizer", status: "active" },
        orderBy: { purchasedAt: "desc" },
      })
    : null;
  const billing = (activeSub?.billing as "monthly" | "annual") ?? "monthly";

  const breakdown = await getCreditBreakdown(organizerId);
  const limit = breakdown.totalGranted;
  const used = breakdown.totalUsed;

  return { allowed: breakdown.totalRemaining > 0, planId, billing, used, limit, ...breakdown };
}

export async function GET() {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const organizerMembership = (session!.user as { organizerMembership?: string }).organizerMembership;
  const quota = await getInviteQuota(session!.user.id, organizerMembership);
  return NextResponse.json({ data: quota });
}

const bodySchema = z.object({
  projectId: z.string().min(1),
  discountPercent: z.union([z.string(), z.number()]),
}).refine((b) => Number(b.discountPercent) >= 0 && Number(b.discountPercent) <= 100, {
  message: "Discount must be between 0 and 100 percent",
  path: ["discountPercent"],
});

export async function POST(request: Request) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const { projectId, discountPercent } = parsed.data;

  // The organizer's own festival is resolved server-side — never trusted
  // from the client — since this app assumes one festival per organizer.
  const festival = await getOrganizerFestival(session!.user.id);
  if (!festival) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Create a festival before inviting projects to submit." } },
      { status: 404 },
    );
  }

  const project = await prisma.project.findUnique({ where: { id: projectId, visibility: "public", suspended: false, creator: { suspended: false, deletionScheduledAt: null } } });
  if (!project) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, { status: 404 });
  }

  const result = await saveInvitation(prisma, {
    festivalId: festival.id, organizerId: session!.user.id, projectId, creatorId: project.creatorId,
    discountPercent: Number(discountPercent),
  });
  if (!result) {
    return NextResponse.json({ error: { code: "INVITE_LIMIT_REACHED", message: "No available invitation credit." } }, { status: 403 });
  }
  const { invite } = result;
  if (!result.changed) return NextResponse.json({ data: { id: invite.id, discountPercent: Number(invite.discountPercent) } });

  const creator = await prisma.user.findUnique({ where: { id: project.creatorId }, select: { id: true, name: true, email: true } });
  if (creator) {
    await sendInvitationToSubmit({ invite, festival, project, creator }).catch((err) =>
      console.error("Failed to send invitation-to-submit notification/email", err),
    );
  }

  return NextResponse.json({ data: { id: invite.id, discountPercent: Number(invite.discountPercent) } }, { status: 201 });
}
