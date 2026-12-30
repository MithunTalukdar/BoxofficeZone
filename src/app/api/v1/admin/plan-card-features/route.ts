import { NextResponse } from "next/server";
import { z } from "zod";
import { requireChannelPermission } from "@/lib/admin-auth";
import { getPlanCardFeatures, setPlanCardFeatures } from "@/lib/server/planFeatures";

const roleSchema = z.enum(["creator", "organizer"]);
const listSchema = z.array(z.string().trim().min(1).max(160)).max(20);

const putSchema = z.object({
  role: roleSchema,
  cards: z.object({ free: listSchema, pro: listSchema, premium: listSchema }),
});

export async function GET(request: Request) {
  const { error } = await requireChannelPermission("plan-comparison", "view");
  if (error) return error;

  const parsedRole = roleSchema.safeParse(new URL(request.url).searchParams.get("role"));
  if (!parsedRole.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "role must be 'creator' or 'organizer'." } },
      { status: 400 },
    );
  }
  return NextResponse.json({ data: await getPlanCardFeatures(parsedRole.data) });
}

export async function PUT(request: Request) {
  const { error } = await requireChannelPermission("plan-comparison", "edit");
  if (error) return error;

  const parsed = putSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid plan card payload.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const { role, cards } = parsed.data;
  await setPlanCardFeatures(role, cards);
  return NextResponse.json({ data: await getPlanCardFeatures(role) });
}
