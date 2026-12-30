import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";

function formatDate(d: Date | null) {
  if (!d) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  paused: "Paused",
  pending_admin: "Pending Review",
  rejected: "Rejected",
};

function toDisplay(c: {
  id: string; code: string; type: string; value: unknown; appliesTo: string; currentUses: number;
  maxUses: number | null; status: string; expiryDate: Date | null; createdAt: Date;
  isDeadlineWaiver: boolean; extendDays: number | null; requestedExtendDays: number | null;
  appliesToDeadlineLabel: string | null; adminNote: string | null;
}) {
  const isExpired = c.expiryDate ? c.expiryDate.getTime() < Date.now() : false;
  const status = isExpired && c.status === "active" ? "Expired" : (STATUS_LABELS[c.status] ?? capitalize(c.status));
  const extendDaysLabel = c.isDeadlineWaiver
    ? c.status === "pending_admin"
      ? `${c.requestedExtendDays} days (requested)`
      : c.status === "rejected"
        ? `${c.requestedExtendDays} days (requested — rejected)`
        : `${c.extendDays} days`
    : "";
  return {
    id: c.id,
    code: c.code,
    isDeadlineWaiver: c.isDeadlineWaiver,
    type: c.isDeadlineWaiver ? "Deadline Waiver" : capitalize(c.type),
    value: c.isDeadlineWaiver ? "" : c.type === "percentage" ? `${Number(c.value)}%` : `$${Number(c.value)} off`,
    extendDays: extendDaysLabel,
    appliesTo: c.isDeadlineWaiver ? (c.appliesToDeadlineLabel ?? "") : capitalize(c.appliesTo),
    uses: c.currentUses,
    maxUses: c.maxUses ?? 0,
    status,
    adminNote: c.adminNote,
    expiry: formatDate(c.expiryDate),
    created: formatDate(c.createdAt),
    // Raw fields (additive) — used by the rich create/edit modal so it can
    // rehydrate an existing code's exact values instead of parsing display strings.
    raw: {
      type: c.type,
      value: Number(c.value),
      appliesTo: c.appliesTo,
      maxUses: c.maxUses,
      expiryDate: c.expiryDate ? c.expiryDate.toISOString().slice(0, 10) : null,
      isActive: c.status === "active" && !isExpired,
      extendDays: c.extendDays,
      requestedExtendDays: c.requestedExtendDays,
      appliesToDeadlineLabel: c.appliesToDeadlineLabel,
    },
  };
}

export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("ticketing", "view");
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId);
  if (!festival) return NextResponse.json({ data: [] });

  const codes = await prisma.discountCode.findMany({
    where: { festivalId: festival.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ data: codes.map(toDisplay) });
}

const bodySchema = z
  .object({
    code: z.string().regex(/^[A-Za-z0-9_-]+$/, "Code must be alphanumeric with hyphens/underscores only"),
    type: z.enum(["percentage", "fixed"]).default("percentage"),
    value: z.union([z.string(), z.number()]),
    appliesTo: z.enum(["submissions", "tickets", "both"]).default("submissions"),
    maxUses: z.union([z.string(), z.number()]).optional(),
    expiryDate: z.string(),
    isDeadlineWaiver: z.boolean().optional().default(false),
    extendDays: z.union([z.string(), z.number()]).optional(),
    appliesToDeadlineLabel: z.string().optional(),
  })
  .refine((b) => !(b.type === "percentage" && Number(b.value) > 100), {
    message: "Percentage value cannot exceed 100",
    path: ["value"],
  })
  .refine((b) => !b.isDeadlineWaiver || Number(b.extendDays) > 0, {
    message: "extendDays is required for a deadline waiver",
    path: ["extendDays"],
  });

export async function POST(request: Request) {
  const { organizerId, error } = await requireOrganizerAccess("ticketing", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;

  const festival = await getOrganizerFestival(organizerId);
  if (!festival) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Create a festival before creating codes." } },
      { status: 404 },
    );
  }

  const code = b.code.toUpperCase();
  const dup = await prisma.discountCode.findUnique({ where: { festivalId_code: { festivalId: festival.id, code } } });
  if (dup) {
    return NextResponse.json({ error: { code: "CONFLICT", message: "A code with this name already exists for this festival." } }, { status: 409 });
  }

  // A deadline waiver isn't the organizer's call alone — it lets a creator
  // bypass a real deadline, so it goes to admin for review instead of being
  // immediately usable. extendDays stays null (not yet approved); the
  // organizer's ask is preserved in requestedExtendDays so the admin sees
  // exactly what was requested, separate from whatever they end up granting.
  const created = await prisma.discountCode.create({
    data: {
      festivalId: festival.id,
      organizerId,
      code,
      type: b.type,
      value: Number(b.value) || 0,
      appliesTo: b.appliesTo,
      maxUses: b.maxUses ? Number(b.maxUses) : null,
      expiryDate: new Date(b.expiryDate),
      isDeadlineWaiver: b.isDeadlineWaiver,
      status: b.isDeadlineWaiver ? "pending_admin" : "active",
      requestedExtendDays: b.isDeadlineWaiver ? Number(b.extendDays) : null,
      extendDays: null,
      appliesToDeadlineLabel: b.isDeadlineWaiver ? b.appliesToDeadlineLabel || null : null,
    },
  });

  return NextResponse.json({ data: toDisplay(created) }, { status: 201 });
}
