import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET() {
  const { error } = await requireChannelPermission("brand-logos", "view");
  if (error) return error;

  const logos = await prisma.brandLogo.findMany({ orderBy: { order: "asc" } });

  return NextResponse.json({ data: logos });
}

const bodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  image: z.string().trim().min(1),
  link: z.string().trim().max(500).optional().nullable(),
  isOnHome: z.boolean().optional(),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("brand-logos", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const maxOrder = await prisma.brandLogo.aggregate({ _max: { order: true } });

  const created = await prisma.brandLogo.create({
    data: {
      name: b.name,
      image: b.image,
      link: b.link || null,
      isOnHome: b.isOnHome ?? true,
      order: (maxOrder._max.order ?? -1) + 1,
    },
  });

  return NextResponse.json({ data: { id: created.id } });
}
