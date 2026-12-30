import { planDenial } from "@/lib/server/plan-access";
import { DESIGN_MAX_FILES } from "@/lib/marketing-assets";
import { creativeImage } from "@/lib/server/creative-image";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { createNotification } from "@/lib/notifications";

const bodySchema = z.object({
  serviceId: z.string().min(1),
  serviceTitle: z.string().min(1),
  designName: z.string().optional(),
  description: z.string().trim().min(1).max(4000),
  referenceImages: z.array(z.string()).max(DESIGN_MAX_FILES).default([]),
  referenceImage: z.string().startsWith("data:image/").optional(),
  requesterRole: z.enum(["creator", "organizer"]),
});

export async function POST(request: Request) {

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;

  const access = b.requesterRole === "organizer"
    ? await requireOrganizerAccess("marketing", "manage")
    : await requireCreatorAccess("marketing", "manage");
  if (access.error) return access.error;
  const requesterId = "organizerId" in access ? access.organizerId! : access.creatorId!;
  const denied = await planDenial(requesterId, b.requesterRole, "design-services");
  if (denied) return denied;
  const images = b.referenceImage ? [b.referenceImage, ...b.referenceImages] : b.referenceImages;
  if (images.length > DESIGN_MAX_FILES) {
    return NextResponse.json({ error: { code: "TOO_MANY_IMAGES", message: "Choose up to five images." } }, { status: 400 });
  }
  const references: { position: number; mimeType: string; content: Uint8Array<ArrayBuffer> }[] = [];
  for (const url of images) {
    const image = await creativeImage(url);
    if (!image) {
      return NextResponse.json({ error: { code: "INVALID_IMAGE", message: "Upload valid images up to 1 MB each." } }, { status: 400 });
    }
    references.push({ ...image, position: references.length });
  }
  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.designServiceRequest.create({
      data: {
        serviceId: b.serviceId,
        serviceTitle: b.serviceTitle,
        designName: b.designName || null,
        description: b.description,
        references: { create: references },
        requesterId,
        requesterRole: b.requesterRole,
      },
      select: { id: true },
    });

    await createNotification(tx, {
      userId: requesterId,
      source: "System",
      title: "Design Quote Request Sent",
      body: `Your request for "${b.serviceTitle}" has been received. We will contact you shortly.`,
      audience: b.requesterRole,
    });

    return row;
  });
  return NextResponse.json({ data: { id: created.id } }, { status: 201 });
}
