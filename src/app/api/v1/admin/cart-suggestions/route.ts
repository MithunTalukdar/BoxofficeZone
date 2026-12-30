import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { getCartSuggestionsConfig, setCartSuggestionsConfig, CART_SUGGESTIONS_DEFAULTS } from "@/lib/server/cart-suggestions";
import { FESTIVAL_PUBLIC_WHERE } from "@/lib/server/public-festivals";

const putSchema = z.object({
  enabled: z.boolean(),
  mode: z.enum(["auto", "manual"]),
  limit: z.number().int().min(1).max(12),
  festivalIds: z.array(z.string().min(1)).max(24),
});

export async function GET() {
  const { error } = await requireChannelPermission("cart-suggestions", "view");
  if (error) return error;

  const [config, festivals] = await Promise.all([
    getCartSuggestionsConfig(prisma),
    // Every festival the public can see — the admin picks from these. Whether one
    // is actually shown in a cart also needs it to be accepting submissions.
    prisma.festival.findMany({
      where: { visibility: "public", ...FESTIVAL_PUBLIC_WHERE },
      select: { id: true, name: true, slug: true, coverImage: true, acceptSubmissions: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return NextResponse.json({ data: { config, festivals, defaults: CART_SUGGESTIONS_DEFAULTS } });
}

export async function PUT(request: Request) {
  const { session, error } = await requireChannelPermission("cart-suggestions", "edit");
  if (error) return error;

  const parsed = putSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid cart suggestions settings.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  // Drop duplicates and any id that isn't a real, public festival.
  const valid = await prisma.festival.findMany({
    where: { id: { in: parsed.data.festivalIds }, visibility: "public", ...FESTIVAL_PUBLIC_WHERE },
    select: { id: true },
  });
  const validIds = new Set(valid.map((f) => f.id));
  const festivalIds = [...new Set(parsed.data.festivalIds)].filter((id) => validIds.has(id));

  const config = { ...parsed.data, festivalIds };
  const meta = requestMeta(await headers());
  await prisma.$transaction(async tx => {
    await setCartSuggestionsConfig(tx, config);
    await logActivity(tx, {
      action: "admin.cart_suggestions_update",
      actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
      entityType: "PlatformSetting",
      entityId: "singleton",
      summary: `Admin updated the cart "Festivals you may like" strip: ${config.enabled ? "on" : "off"}, ${config.mode}, ${config.mode === "manual" ? `${festivalIds.length} festival(s), ` : ""}show ${config.limit}.`,
      request: meta,
    });
  });
  return NextResponse.json({ data: config });
}
