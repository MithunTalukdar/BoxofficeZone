import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { getPlatformSettings } from "@/lib/platform-settings";

export async function GET() {
  const { error } = await requireChannelPermission("alerts", "view");
  if (error) return error;

  const s = await getPlatformSettings(prisma);
  return NextResponse.json({
    data: {
      systemNotificationsForCreators: s.systemNotificationsForCreators,
      systemNotificationsForOrganizers: s.systemNotificationsForOrganizers,
      festivalNotificationsForCreators: s.festivalNotificationsForCreators,
      festivalNotificationsForOrganizers: s.festivalNotificationsForOrganizers,
    },
  });
}

const patchSchema = z.object({
  systemNotificationsForCreators: z.boolean().optional(),
  systemNotificationsForOrganizers: z.boolean().optional(),
  festivalNotificationsForCreators: z.boolean().optional(),
  festivalNotificationsForOrganizers: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const { error } = await requireChannelPermission("alerts", "edit");
  if (error) return error;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }

  await getPlatformSettings(prisma);
  const updated = await prisma.platformSetting.update({ where: { id: "singleton" }, data: parsed.data });

  return NextResponse.json({
    data: {
      systemNotificationsForCreators: updated.systemNotificationsForCreators,
      systemNotificationsForOrganizers: updated.systemNotificationsForOrganizers,
      festivalNotificationsForCreators: updated.festivalNotificationsForCreators,
      festivalNotificationsForOrganizers: updated.festivalNotificationsForOrganizers,
    },
  });
}
