import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

function toDisplay(c: {
  id: string; code: string; discountPercent: unknown; role: string;
  userId: string | null; user: { name: string; email: string } | null;
  maxRedemptions: number | null; currentRedemptions: number;
  expiresAt: Date | null; status: string; createdAt: Date;
}) {
  return {
    id: c.id,
    code: c.code,
    discountPercent: Number(c.discountPercent),
    role: c.role,
    userId: c.userId,
    user: c.user,
    maxRedemptions: c.maxRedemptions,
    currentRedemptions: c.currentRedemptions,
    expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
    status: c.status,
    createdAt: c.createdAt.toISOString(),
  };
}

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("membership-coupons", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const role = searchParams.get("role");
  const status = searchParams.get("status");

  const coupons = await prisma.membershipCoupon.findMany({
    where: {
      ...(q ? { code: { contains: q, mode: "insensitive" } } : {}),
      ...(role ? { role } : {}),
      ...(status ? { status } : {}),
    },
    include: { user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take: 300,
  });

  return NextResponse.json({ data: coupons.map(toDisplay) });
}

const createSchema = z.object({
  code: z.string().regex(/^[A-Za-z0-9_-]+$/, "Code must be alphanumeric with hyphens/underscores only"),
  discountPercent: z.number().min(0).max(100),
  role: z.enum(["creator", "organizer", "both"]).default("both"),
  userId: z.string().min(1).optional().nullable(),
  maxRedemptions: z.number().int().min(1).optional().nullable(),
  expiresAt: z.string().optional().nullable(),
});

export async function POST(req: Request) {
  const { session, error } = await requireChannelPermission("membership-coupons", "edit");
  if (error) return error;

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid coupon payload.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;
  const code = b.code.toUpperCase();

  const dup = await prisma.membershipCoupon.findUnique({ where: { code } });
  if (dup) {
    return NextResponse.json({ error: { code: "CONFLICT", message: "A coupon with this code already exists." } }, { status: 409 });
  }

  if (b.userId) {
    const user = await prisma.user.findUnique({ where: { id: b.userId } });
    if (!user) {
      return NextResponse.json({ error: { code: "INVALID_USER", message: "User not found." } }, { status: 400 });
    }
  }

  const created = await prisma.membershipCoupon.create({
    data: {
      code,
      discountPercent: b.discountPercent,
      role: b.role,
      userId: b.userId || null,
      maxRedemptions: b.maxRedemptions ?? null,
      expiresAt: b.expiresAt ? new Date(b.expiresAt) : null,
      createdBy: session!.user.id,
    },
    include: { user: { select: { name: true, email: true } } },
  });

  return NextResponse.json({ data: toDisplay(created) }, { status: 201 });
}
