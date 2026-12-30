import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { getCreatorStorageSettings, setCreatorStorageSettings } from "@/lib/server/creator-storage";

export async function GET() {
  const { error } = await requireChannelPermission("video-storage", "view");
  if (error) return error;
  return NextResponse.json({ data: await getCreatorStorageSettings(prisma) });
}

// `null` for a tier's GB means unlimited — omit the field (or send null) to
// mark that tier unlimited; a positive number sets a real cap.
const bodySchema = z.object({
  freeGB: z.number().int().positive().max(100_000).nullable(),
  proGB: z.number().int().positive().max(100_000).nullable(),
  premiumGB: z.number().int().positive().max(100_000).nullable(),
  freeUpOnDelete: z.boolean(),
});

export async function PUT(req: Request) {
  const { session, error } = await requireChannelPermission("video-storage", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;
  const before = await getCreatorStorageSettings(prisma);

  const updated = await setCreatorStorageSettings(prisma, b);

  const fmt = (gb: number | null) => (gb === null ? "Unlimited" : `${gb} GB`);
  await logActivity(prisma, {
    action: "admin.creator_storage_settings_update",
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    entityType: "PlatformSetting",
    entityId: "singleton",
    summary: `${session!.user.name} set creator video storage quotas — Standard ${fmt(b.freeGB)}, Pro ${fmt(b.proGB)}, Premium ${fmt(b.premiumGB)}; delete ${b.freeUpOnDelete ? "frees" : "does not free"} storage.`,
    metadata: { before, after: b },
    request: requestMeta(await headers()),
  });

  return NextResponse.json({
    data: {
      freeGB: updated.creatorStorageFreeGB,
      proGB: updated.creatorStorageProGB,
      premiumGB: updated.creatorStoragePremiumGB,
      freeUpOnDelete: updated.creatorStorageFreeUpOnDelete,
    },
  });
}
