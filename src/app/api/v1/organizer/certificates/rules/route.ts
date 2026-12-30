import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerProAccess, getOrganizerFestival } from "@/lib/organizer-auth";

// Kept to the same fixed, curated set of statuses the Certificate Creator's
// "Auto-Issuance Rules" panel has always shown — these are the selectionStatus
// values worth a certificate. See src/lib/submission-statuses.ts.
const CERTIFIABLE_STATUSES = ["Award/Prize Winner", "Nominee", "Selected"] as const;

export async function GET() {
  const { organizerId, error } = await requireOrganizerProAccess("creative", "view");
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId!);
  if (!festival) return NextResponse.json({ data: CERTIFIABLE_STATUSES.map((status) => ({ status, active: false })) }, { headers: { "Cache-Control": "private, no-store" } });

  const rules = await prisma.certificateRule.findMany({ where: { festivalId: festival.id } });
  const byStatus = new Map(rules.map((r) => [r.triggerStatus, r.active]));

  return NextResponse.json({
    data: CERTIFIABLE_STATUSES.map((status) => ({ status, active: byStatus.get(status) ?? false })),
  }, { headers: { "Cache-Control": "private, no-store" } });
}

const bodySchema = z.object({
  rules: z.array(z.object({
    status: z.enum(CERTIFIABLE_STATUSES),
    active: z.boolean(),
  })),
});

export async function PUT(request: Request) {
  const { organizerId, error } = await requireOrganizerProAccess("creative", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const festival = await getOrganizerFestival(organizerId!);
  if (!festival) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Create a festival before configuring auto-issuance rules." } },
      { status: 404 },
    );
  }

  await prisma.$transaction(
    parsed.data.rules.map((r) =>
      prisma.certificateRule.upsert({
        where: { festivalId_triggerStatus: { festivalId: festival.id, triggerStatus: r.status } },
        create: { festivalId: festival.id, triggerStatus: r.status, active: r.active },
        update: { active: r.active },
      }),
    ),
  );

  return NextResponse.json({ data: parsed.data.rules });
}
