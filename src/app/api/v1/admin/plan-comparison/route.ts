import { NextResponse } from "next/server";
import { z } from "zod";
import { requireChannelPermission } from "@/lib/admin-auth";
import { getPlanFeatureRows, setPlanFeatureRows } from "@/lib/server/planFeatures";

const roleSchema = z.enum(["creator", "organizer"]);

const putSchema = z.object({
  role: roleSchema,
  rows: z
    .array(
      z.object({
        feature: z.string().trim().min(1).max(120),
        standard: z.string().trim().min(1).max(120),
        pro: z.string().trim().min(1).max(120),
        premium: z.string().trim().min(1).max(120),
      }),
    )
    .max(200),
});

export async function GET(request: Request) {
  const { error } = await requireChannelPermission("plan-comparison", "view");
  if (error) return error;

  const roleParam = new URL(request.url).searchParams.get("role");
  const parsedRole = roleSchema.safeParse(roleParam);
  if (!parsedRole.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "role must be 'creator' or 'organizer'." } },
      { status: 400 },
    );
  }

  const rows = await getPlanFeatureRows(parsedRole.data);
  return NextResponse.json({ data: rows });
}

export async function PUT(request: Request) {
  const { error } = await requireChannelPermission("plan-comparison", "edit");
  if (error) return error;

  const parsed = putSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid plan comparison payload.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const { role, rows } = parsed.data;
  await setPlanFeatureRows(role, rows);
  return NextResponse.json({ data: await getPlanFeatureRows(role) });
}
