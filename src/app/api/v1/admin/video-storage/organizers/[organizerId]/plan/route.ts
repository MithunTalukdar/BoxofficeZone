import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { STREAMING_PLANS, formatStorage } from "@/app/organizer-dashboard/components/orgStreamingPlanShared";
import { notifyUser } from "@/lib/server/admin-video-notify";

const bodySchema = z
  .object({
    planId: z.enum(["basic", "standard", "premium", "custom"]),
    storageGB: z.number().int().positive().max(100_000).optional(),
    note: z.string().trim().max(500).optional(),
    notify: z.boolean().optional(),
  })
  .refine((b) => b.planId !== "custom" || b.storageGB != null, {
    message: "A custom grant needs a storageGB value.",
    path: ["storageGB"],
  });

export async function PUT(req: Request, { params }: { params: Promise<{ organizerId: string }> }) {
  const { session, error } = await requireChannelPermission("video-storage", "edit");
  if (error) return error;

  const { organizerId } = await params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;

  const organizer = await prisma.user.findUnique({ where: { id: organizerId }, select: { id: true, name: true } });
  if (!organizer) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Organizer not found." } }, { status: 404 });
  }

  const storageGB = b.planId === "custom" ? b.storageGB! : STREAMING_PLANS[b.planId].storageGB;
  const admin = session!.user;
  const reqMeta = requestMeta(await headers());
  const planLabel = b.planId === "custom" ? `Custom (${formatStorage(storageGB)})` : STREAMING_PLANS[b.planId].name;

  const record = await prisma.$transaction(async (tx) => {
    const saved = await tx.organizerStreamingPlan.upsert({
      where: { organizerId },
      create: {
        organizerId,
        planId: b.planId,
        storageGB,
        price: 0,
        paidVia: "admin_grant",
        grantedByAdminId: admin.id,
        grantedByAdminName: admin.name,
        adminNote: b.note ?? null,
      },
      update: {
        planId: b.planId,
        storageGB,
        price: 0,
        paidVia: "admin_grant",
        purchasedAt: new Date(),
        grantedByAdminId: admin.id,
        grantedByAdminName: admin.name,
        adminNote: b.note ?? null,
      },
    });

    await logActivity(tx, {
      action: "admin.storage_grant",
      actor: { id: admin.id, role: "admin", name: admin.name, email: admin.email },
      entityType: "OrganizerStreamingPlan",
      entityId: saved.id,
      summary: `${admin.name} assigned ${organizer.name} the ${planLabel} streaming storage plan.`,
      metadata: { planId: b.planId, storageGB, note: b.note ?? null },
      request: reqMeta,
    });

    return saved;
  });

  if (b.notify !== false) {
    await notifyUser({
      userId: organizerId,
      audience: "organizer",
      adminId: admin.id,
      title: "Streaming Storage Updated",
      body: `Your online screening storage has been set to ${formatStorage(storageGB)} by the BoxOfficeZone team.${b.note ? ` Note: ${b.note}` : ""}`,
      link: "/organizer-dashboard?section=online-screening",
    });
  }

  return NextResponse.json({ data: { planId: record.planId, storageGB: record.storageGB } });
}
