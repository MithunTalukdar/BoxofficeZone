import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { createNotification } from "@/lib/notifications";

const bodySchema = z.object({
  decision: z.enum(["approve", "reject"]),
  // The admin's final call on how many days to actually grant — may differ
  // from what the organizer asked for (requestedExtendDays). Required on
  // approval; ignored on rejection.
  extendDays: z.number().int().positive().optional(),
  note: z.string().optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("deadline-waivers", "edit");
  if (error) return error;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid request body." } }, { status: 400 });
  }

  const code = await prisma.discountCode.findUnique({ where: { id }, include: { festival: { select: { name: true } } } });
  if (!code || !code.isDeadlineWaiver) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Deadline waiver request not found." } }, { status: 404 });
  }
  if (code.status !== "pending_admin") {
    return NextResponse.json({ error: { code: "ALREADY_RESOLVED", message: "This request has already been reviewed." } }, { status: 409 });
  }

  if (parsed.data.decision === "approve" && !parsed.data.extendDays) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Enter how many days to extend before approving." } },
      { status: 400 },
    );
  }

  const [updated] = await prisma.discountCode.updateManyAndReturn({
    where: { id, status: "pending_admin", isDeadlineWaiver: true },
    data: {
      status: parsed.data.decision === "approve" ? "active" : "rejected",
      extendDays: parsed.data.decision === "approve" ? parsed.data.extendDays : null,
      adminDecisionAt: new Date(),
      adminDecisionById: session!.user.id,
      adminNote: parsed.data.note ?? null,
    },
  });

  if (!updated) {
    return NextResponse.json({ error: { code: "ALREADY_RESOLVED", message: "This request has already been reviewed." } }, { status: 409 });
  }

  await createNotification(prisma, {
    userId: code.organizerId,
    source: "System",
    title: parsed.data.decision === "approve" ? "Deadline Waiver Approved" : "Deadline Waiver Rejected",
    body:
      parsed.data.decision === "approve"
        ? `Your deadline waiver code "${code.code}" for ${code.festival.name} was approved — it now extends the deadline by ${parsed.data.extendDays} day(s).${parsed.data.note ? ` Admin note: "${parsed.data.note}"` : ""}`
        : `Your deadline waiver code "${code.code}" for ${code.festival.name} was rejected.${parsed.data.note ? ` Reason: "${parsed.data.note}"` : ""}`,
    audience: "organizer",
  });

  return NextResponse.json({ data: { id: updated.id, status: updated.status, extendDays: updated.extendDays } });
}
