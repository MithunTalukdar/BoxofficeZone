import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";

const bodySchema = z.object({
  status: z.enum(["active", "paused"]).optional(),
  expiryDate: z.string().optional(),
});

async function findOwned(id: string, organizerId: string) {
  const festival = await getOrganizerFestival(organizerId);
  if (!festival) return null;
  const code = await prisma.discountCode.findUnique({ where: { id } });
  if (!code || code.festivalId !== festival.id) return null;
  return code;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("ticketing", "manage");
  if (error) return error;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const existing = await findOwned(id, organizerId);
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Code not found." } }, { status: 404 });
  }

  // A deadline waiver's active/paused toggle is admin-controlled once
  // submitted — the organizer can't self-approve by just flipping status,
  // and "rejected" is a terminal admin decision, not something to reopen
  // by toggling. Editing the expiry date is still fine either way.
  if (parsed.data.status && existing.isDeadlineWaiver && (existing.status === "pending_admin" || existing.status === "rejected")) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "This deadline waiver is awaiting admin review and can't be toggled yet." } },
      { status: 403 },
    );
  }

  const updated = await prisma.discountCode.update({
    where: { id },
    data: {
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(parsed.data.expiryDate ? { expiryDate: new Date(parsed.data.expiryDate) } : {}),
    },
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("ticketing", "manage");
  if (error) return error;

  const { id } = await params;
  const existing = await findOwned(id, organizerId);
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Code not found." } }, { status: 404 });
  }

  await prisma.discountCode.delete({ where: { id } });
  return NextResponse.json({ data: { id } });
}
