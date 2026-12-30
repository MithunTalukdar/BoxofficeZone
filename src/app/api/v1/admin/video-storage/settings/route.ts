import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const bodySchema = z.object({
  videoStorageCapGB: z.number().int().positive().max(10_000_000).nullable(),
});

export async function PUT(req: Request) {
  const { error } = await requireChannelPermission("video-storage", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const updated = await prisma.platformSetting.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", videoStorageCapGB: parsed.data.videoStorageCapGB },
    update: { videoStorageCapGB: parsed.data.videoStorageCapGB },
    select: { videoStorageCapGB: true },
  });

  return NextResponse.json({ data: updated });
}
