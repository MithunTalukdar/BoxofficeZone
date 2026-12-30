import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { getPlatformSettings } from "@/lib/platform-settings";

export async function GET() {
  const { error } = await requireChannelPermission("partners", "view");
  if (error) return error;

  const s = await getPlatformSettings(prisma);
  return NextResponse.json({ data: { showPartnersSection: s.showPartnersSection } });
}

const patchSchema = z.object({
  showPartnersSection: z.boolean(),
});

export async function PATCH(req: Request) {
  const { error } = await requireChannelPermission("partners", "edit");
  if (error) return error;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }

  await getPlatformSettings(prisma);
  const updated = await prisma.platformSetting.update({
    where: { id: "singleton" },
    data: { showPartnersSection: parsed.data.showPartnersSection },
  });

  revalidatePath("/");

  return NextResponse.json({ data: { showPartnersSection: updated.showPartnersSection } });
}
