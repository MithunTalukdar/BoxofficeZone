import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerProAccess, getOrganizerFestival } from "@/lib/organizer-auth";

export async function GET() {
  const { organizerId, error } = await requireOrganizerProAccess("creative", "view");
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId!);
  return NextResponse.json({ data: festival?.laurelConfig ?? null }, { headers: { "Cache-Control": "private, no-store" } });
}

const textStyleSchema = z.object({
  font: z.string().min(1),
  size: z.number().min(6).max(96),
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
});

const bodySchema = z.object({
  laurelType: z.enum([
    "Winner",
    "Award/Prize Winner",
    "Official Selection",
    "Selected",
    "Nominee",
    "Finalist",
    "Semi-Finalist",
    "Quarter-Finalist",
    "Honourable Mention",
  ]),
  festivalYear: z.string(),
  festivalName: z.string(),
  isBlackOnWhite: z.boolean(),
  customColor: z.string().regex(/^#[0-9a-fA-F]{3,8}$/).optional(),
  customBg: z.string().regex(/^#[0-9a-fA-F]{3,8}$/).optional(),
  customCategory: z.string(),
  showCategory: z.boolean(),
  laurelDesign: z.string(),
  titleStyle: textStyleSchema,
  typeStyle: textStyleSchema,
  categoryStyle: textStyleSchema,
  yearStyle: textStyleSchema,
});

export async function PUT(request: Request) {
  const { organizerId, error } = await requireOrganizerProAccess("creative", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const festival = await getOrganizerFestival(organizerId!);
  if (!festival) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Create a festival before saving a laurel template." } },
      { status: 404 },
    );
  }

  await prisma.festival.update({
    where: { id: festival.id },
    data: { laurelConfig: parsed.data },
  });

  return NextResponse.json({ data: parsed.data });
}
