import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import type { RolePermissions } from "@/lib/organizer-roles";
import { requireOrganizerAccess } from "@/lib/organizer-auth";

// The three festival switches that used to live under Manage Festival →
// Settings → "Other Settings" and now sit on the screen they belong to:
//   requireScreenerLink → Manage Online Screening
//   autoConfirm         → Festival Email Setup
//   publicResults       → Publish Results
// They are saved on their own (not through the big festival save).
const FLAGS = ["requireScreenerLink", "autoConfirm", "publicResults"] as const;

const patchSchema = z
  .object({
    requireScreenerLink: z.boolean().optional(),
    autoConfirm: z.boolean().optional(),
    publicResults: z.boolean().optional(),
  })
  .refine((b) => FLAGS.some((k) => b[k] !== undefined), "Nothing to update.");

const select = { requireScreenerLink: true, autoConfirm: true, publicResults: true } as const;

const area = { requireScreenerLink: "screening", autoConfirm: "results", publicResults: "results" } as const;
const headers = { "Cache-Control": "private, no-store" };
const denied = () => NextResponse.json(
  { error: { code: "FORBIDDEN", message: "You do not have access to this setting." } }, { status: 403, headers },
);

function settingsResponse(row: Record<typeof FLAGS[number], boolean> | null, permissions: RolePermissions) {
  const visible = FLAGS.filter(key => permissions[area[key]] !== "none");
  if (!visible.length) return denied();
  const data = row && Object.fromEntries(visible.map(key => [key, row[key]]));
  const editable = visible.filter(key => permissions[area[key]] === "manage");
  return NextResponse.json({ data, editable }, { headers });
}

export async function GET() {
  const { organizerId, permissions, error } = await requireOrganizerAccess("settings", "none");
  if (error) return error;
  const row = await prisma.festival.findFirst({ where: { organizerId }, orderBy: { createdAt: "asc" }, select });
  return settingsResponse(row, permissions);
}

export async function PATCH(request: Request) {
  const { organizerId, permissions, error } = await requireOrganizerAccess("settings", "none");
  if (error) return error;
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid request body." } }, { status: 400 });
  }

  // Check the entire request before saving any flag, including mixed-area requests.
  if (FLAGS.some(key => parsed.data[key] !== undefined && permissions[area[key]] !== "manage")) return denied();
  const festival = await prisma.festival.findFirst({
    where: { organizerId }, orderBy: { createdAt: "asc" }, select: { id: true },
  });
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Create a festival first." } }, { status: 404 });
  }
  const updated = await prisma.festival.update({
    where: { id: festival.id, organizerId }, data: parsed.data, select,
  });
  return settingsResponse(updated, permissions);
}
