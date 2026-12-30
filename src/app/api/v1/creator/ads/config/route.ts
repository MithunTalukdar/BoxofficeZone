import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("creative", "view");
  if (error) return error;

  const profile = await prisma.creatorProfile.findUnique({
    where: { userId: creatorId! },
    select: { adConfig: true },
  });
  return NextResponse.json({ data: profile?.adConfig ?? null });
}

const textElementSchema = z.object({
  id: z.string(),
  type: z.literal("text"),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  rotation: z.number(),
  text: z.string(),
  fontFamily: z.string(),
  fontSize: z.number(),
  fill: z.string(),
  bold: z.boolean(),
  italic: z.boolean(),
  underline: z.boolean().optional(),
  align: z.enum(["left", "center", "right"]),
  letterSpacing: z.number(),
});

const imageElementSchema = z.object({
  id: z.string(),
  type: z.literal("image"),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
  rotation: z.number(),
  src: z.string(),
});

const backgroundSchema = z.object({
  mode: z.enum(["solid", "gradient", "image"]),
  color: z.string(),
  gradientFrom: z.string(),
  gradientTo: z.string(),
  image: z.string().nullable(),
});

const frameSchema = z.object({
  width: z.number(),
  color: z.string(),
  style: z.enum(["solid", "dashed", "dotted"]),
});

const sceneSchema = z.object({
  width: z.number(),
  height: z.number(),
  background: backgroundSchema,
  frame: frameSchema.optional(),
  elements: z.array(z.discriminatedUnion("type", [textElementSchema, imageElementSchema])),
});

const bodySchema = z.object({
  selectedTemplate: z.string(),
  scene: sceneSchema,
});

export async function PUT(request: Request) {
  const { creatorId, error } = await requireCreatorAccess("creative", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const profile = await prisma.creatorProfile.findUnique({
    where: { userId: creatorId! },
    select: { id: true },
  });
  if (!profile) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Complete your creator profile before saving an ad template." } },
      { status: 404 },
    );
  }

  await prisma.creatorProfile.update({
    where: { id: profile.id },
    data: { adConfig: parsed.data },
  });

  return NextResponse.json({ data: parsed.data });
}
