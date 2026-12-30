import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * Safely clones a Festival configuration as a fresh unpublished `draft`
 * (categories & rules copied; live submissions, orders, payouts, and
 * verification flags are NEVER copied).
 */
export async function POST(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("festivals", "edit");
  if (error) return error;
  const { id } = await context.params;

  const source = await prisma.festival.findUnique({
    where: { id },
    include: { categories: true },
  });
  if (!source) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404, headers: NO_STORE });
  }

  const suffix = crypto.randomBytes(3).toString("hex");
  const clonedSlug = `${source.slug.slice(0, 48)}-copy-${suffix}`;
  const cloned = await prisma.festival.create({
    data: {
      organizerId: source.organizerId,
      slug: clonedSlug,
      name: `${source.name} (Copy)`,
      description: source.description,
      shortDescription: source.shortDescription,
      location: source.location,
      language: source.language,
      timezone: source.timezone,
      isOnline: source.isOnline,
      eventMode: source.eventMode,
      eventTypes: source.eventTypes,
      currency: source.currency,
      logo: source.logo,
      website: source.website,
      visibility: "draft",
      approvalStatus: "pending",
      isVerified: false,
      suspended: false,
      publishedAt: null,
      categories: {
        create: source.categories.map((c) => ({
          name: c.name,
          description: c.description,
          standardFee: c.standardFee,
          proFee: c.proFee,
          premiumFee: c.premiumFee,
          studentFee: c.studentFee,
          runtimeType: c.runtimeType,
          runtimeValue: c.runtimeValue,
          runtimeMax: c.runtimeMax,
          projectTypes: c.projectTypes,
          sortOrder: c.sortOrder,
        })),
      },
    },
    select: { id: true, slug: true, name: true, visibility: true },
  });

  return NextResponse.json({ data: cloned }, { status: 201, headers: NO_STORE });
}
