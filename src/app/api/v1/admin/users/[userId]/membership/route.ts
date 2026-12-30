import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { requireChannelPermission } from "@/lib/admin-auth";
import { auth } from "@/lib/auth";
import { adminSetMembership } from "@/lib/server/membership-actions";

const bodySchema = z.object({
  role: z.enum(["creator", "organizer"]),
  planId: z.enum(["free", "pro", "premium"]),
  duration: z.enum(["monthly", "annual", "custom"]).optional(),
  expiresAt: z.string().optional(),
  // Set by the admin's dedicated "Gift Membership" panel — sends the
  // recipient a gift email instead of silently changing their plan (the
  // default, used by the routine tier editors on the Users/Creators tables).
  gift: z.boolean().optional(),
  message: z.string().trim().max(2000).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ userId: string }> }) {
  const { error } = await requireChannelPermission("membership-gift", "edit");
  if (error) return error;

  const { userId } = await params;
  const body = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const { role, planId, duration, expiresAt: expiresAtRaw, gift, message } = parsed.data;

  if (planId !== "free") {
    if (!duration) {
      return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Choose a duration for this plan." } }, { status: 400 });
    }
    if (duration === "custom") {
      const parsedDate = expiresAtRaw ? new Date(expiresAtRaw) : null;
      if (!parsedDate || Number.isNaN(parsedDate.getTime()) || parsedDate.getTime() <= Date.now()) {
        return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Pick a valid future expiry date." } }, { status: 400 });
      }
    }
  }

  let adminName: string | null = null;
  if (gift) {
    const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
    adminName = session?.user?.name ?? null;
  }

  const result = await adminSetMembership(
    userId,
    role,
    {
      planId,
      duration,
      expiresAt: duration === "custom" && expiresAtRaw ? new Date(expiresAtRaw) : undefined,
    },
    gift ? { sendGiftEmail: true, message, adminName } : undefined,
  );

  return NextResponse.json({
    data: {
      planId,
      expiresAt: result?.expiresAt?.toISOString() ?? null,
    },
  });
}
