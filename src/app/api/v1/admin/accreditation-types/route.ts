import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function GET() {
  const { error } = await requireChannelPermission("accreditation-types", "view");
  if (error) return error;

  const types = await prisma.accreditationType.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ data: types });
}

const hexColor = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Must be a hex color like #0177cf");

const bodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  subtitle: z.string().trim().max(160).optional(),
  logo: z.string().trim().optional().nullable(),
  accentColorFrom: hexColor.optional(),
  accentColorTo: hexColor.optional(),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("accreditation-types", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const baseSlug = slugify(b.name) || "accreditation";
  let slug = baseSlug;
  let n = 1;
  while (await prisma.accreditationType.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${++n}`;
  }

  const maxOrder = await prisma.accreditationType.aggregate({ _max: { sortOrder: true } });

  const created = await prisma.accreditationType.create({
    data: {
      slug,
      name: b.name,
      subtitle: b.subtitle || null,
      logo: b.logo || null,
      accentColorFrom: b.accentColorFrom ?? "#0177cf",
      accentColorTo: b.accentColorTo ?? "#014a80",
      sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
    },
  });

  return NextResponse.json({ data: created });
}
