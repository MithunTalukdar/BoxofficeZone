import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";

// Server-side mirror of the submission cart (see src/context/CartContext.tsx,
// the real source of truth) — exists purely so the "Cart Reminders"
// abandonment email (src/lib/server/cart-reminders.ts) has something
// durable to sweep. Best-effort: the client fires these on add/remove and
// ignores failures, since the cart itself keeps working from localStorage
// either way.

const upsertSchema = z.object({
  festivalId: z.string().trim().min(1),
  festivalName: z.string().trim().min(1).max(200),
  projectId: z.string().trim().min(1),
  projectTitle: z.string().trim().min(1).max(200),
});

export async function POST(req: Request) {
  const { creatorId: actingCreatorId, error } = await requireCreatorAccess("submissions", "manage");
  if (error) return error;

  const parsed = upsertSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const b = parsed.data;
  const creatorId = actingCreatorId!;

  const existing = await prisma.submissionCartItem.findUnique({
    where: { creatorId_festivalId_projectId: { creatorId, festivalId: b.festivalId, projectId: b.projectId } },
  });

  if (existing) {
    // Already in the cart — refresh the display snapshot only, never the
    // abandonment clock, so adding another category doesn't reset the timer.
    await prisma.submissionCartItem.update({
      where: { id: existing.id },
      data: { festivalName: b.festivalName, projectTitle: b.projectTitle },
    });
  } else {
    await prisma.submissionCartItem.create({
      data: { creatorId, festivalId: b.festivalId, festivalName: b.festivalName, projectId: b.projectId, projectTitle: b.projectTitle },
    });
  }

  return NextResponse.json({ data: { ok: true } });
}

const deleteSchema = z.object({
  festivalId: z.string().trim().min(1).optional(),
  projectId: z.string().trim().min(1).optional(),
});

// No body (or an empty one) clears the whole cart for this creator — used
// on successful checkout / "clear cart". A festivalId+projectId pair
// removes just that one item.
export async function DELETE(req: Request) {
  const { creatorId: actingCreatorId, error } = await requireCreatorAccess("submissions", "manage");
  if (error) return error;

  const parsed = deleteSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const { festivalId, projectId } = parsed.data;
  const creatorId = actingCreatorId!;

  if (festivalId && projectId) {
    await prisma.submissionCartItem.deleteMany({ where: { creatorId, festivalId, projectId } });
  } else {
    await prisma.submissionCartItem.deleteMany({ where: { creatorId } });
  }

  return NextResponse.json({ data: { ok: true } });
}
