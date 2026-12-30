import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET() {
  const { error } = await requireChannelPermission("social-media", "view");
  if (error) return error;

  const links = await prisma.socialMediaLink.findMany({ orderBy: { order: "asc" } });

  return NextResponse.json({ data: links });
}

const bodySchema = z.object({
  platform: z.string().trim().min(1).max(60),
  icon: z.string().trim().min(1).max(120),
  url: z.string().trim().min(1).max(500),
  color: z.string().trim().max(20).optional().nullable(),
  active: z.boolean().optional(),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("social-media", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const maxOrder = await prisma.socialMediaLink.aggregate({ _max: { order: true } });

  const created = await prisma.socialMediaLink.create({
    data: {
      platform: b.platform,
      icon: b.icon,
      url: b.url,
      color: b.color || null,
      active: b.active ?? true,
      order: (maxOrder._max.order ?? -1) + 1,
    },
  });

  return NextResponse.json({ data: { id: created.id } });
}
