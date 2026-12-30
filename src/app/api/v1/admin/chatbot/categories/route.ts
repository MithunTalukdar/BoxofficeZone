import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET() {
  const { error } = await requireChannelPermission("chatbot", "view");
  if (error) return error;

  const categories = await prisma.chatbotCategory.findMany({
    orderBy: { order: "asc" },
    include: {
      questions: { orderBy: { order: "asc" } },
      _count: { select: { questions: true } },
    },
  });

  return NextResponse.json({ data: categories });
}

const bodySchema = z.object({
  key: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Key must be lowercase letters, numbers, and hyphens only."),
  label: z.string().trim().min(1).max(80),
  icon: z.string().trim().min(1).max(40).default("chat"),
  isActive: z.boolean().optional(),
  isSupportLink: z.boolean().optional(),
  introText: z.string().trim().max(2000).optional().nullable(),
  ctaLabel: z.string().trim().max(80).optional().nullable(),
  ctaUrl: z.string().trim().max(300).optional().nullable(),
  supportEmail: z.string().trim().max(200).optional().nullable(),
  supportHours: z.string().trim().max(200).optional().nullable(),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("chatbot", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const existing = await prisma.chatbotCategory.findUnique({ where: { key: b.key } });
  if (existing) {
    return NextResponse.json({ error: { code: "CONFLICT", message: "A category with this key already exists." } }, { status: 409 });
  }

  const maxOrder = await prisma.chatbotCategory.aggregate({ _max: { order: true } });

  const created = await prisma.chatbotCategory.create({
    data: {
      key: b.key,
      label: b.label,
      icon: b.icon,
      isActive: b.isActive ?? true,
      isSupportLink: b.isSupportLink ?? false,
      introText: b.introText ?? null,
      ctaLabel: b.ctaLabel ?? null,
      ctaUrl: b.ctaUrl ?? null,
      supportEmail: b.supportEmail ?? null,
      supportHours: b.supportHours ?? null,
      order: (maxOrder._max.order ?? -1) + 1,
    },
  });

  return NextResponse.json({ data: { id: created.id } });
}
