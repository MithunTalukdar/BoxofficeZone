import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { getHeroStats, setHeroStats } from "@/lib/server/hero-stats";
import { HERO_STAT_KEYS } from "@/lib/hero-stats";

export const dynamic = "force-dynamic";

const putSchema = z.object({
  visible: z.boolean(),
  items: z
    .array(
      z.object({
        key: z.enum(HERO_STAT_KEYS as [string, ...string[]]),
        value: z.string().trim().min(1).max(20),
        label: z.string().trim().max(40),
        visible: z.boolean(),
      }),
    )
    .length(HERO_STAT_KEYS.length),
});

export async function GET() {
  const { error } = await requireChannelPermission("home-management", "view");
  if (error) return error;
  return NextResponse.json({ data: await getHeroStats(prisma) });
}

export async function PUT(req: Request) {
  const { error } = await requireChannelPermission("home-management", "edit");
  if (error) return error;

  const parsed = putSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Each stat needs a value (max 20 characters); labels can be up to 40.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const keys = new Set(parsed.data.items.map((i) => i.key));
  if (keys.size !== HERO_STAT_KEYS.length) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Each stat can appear only once." } }, { status: 400 });
  }

  await setHeroStats(prisma, parsed.data as Parameters<typeof setHeroStats>[1]);
  revalidatePath("/");
  return NextResponse.json({ data: await getHeroStats(prisma) });
}
