import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { getPlatformSettings } from "@/lib/platform-settings";
import { normalizeOrganizerSlot, type NavSettings } from "@/lib/nav-settings";

function toData(s: Awaited<ReturnType<typeof getPlatformSettings>>): NavSettings {
  return {
    showProjectsNavLink: s.showProjectsNavLink,
    showProjectsHomeSection: s.showProjectsHomeSection,
    organizerNavProjectsSlot: normalizeOrganizerSlot(s.organizerNavProjectsSlot),
  };
}

export async function GET() {
  const { error } = await requireChannelPermission("home-management", "view");
  if (error) return error;
  return NextResponse.json({ data: toData(await getPlatformSettings(prisma)) });
}

const patchSchema = z.object({
  showProjectsNavLink: z.boolean().optional(),
  showProjectsHomeSection: z.boolean().optional(),
  organizerNavProjectsSlot: z.enum(["festivals", "projects"]).optional(),
});

export async function PATCH(req: Request) {
  const { error } = await requireChannelPermission("home-management", "edit");
  if (error) return error;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }

  await getPlatformSettings(prisma);
  const updated = await prisma.platformSetting.update({ where: { id: "singleton" }, data: parsed.data });

  revalidatePath("/");
  return NextResponse.json({ data: toData(updated) });
}
