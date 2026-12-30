import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const CATEGORY_ROUTES: Record<string, string> = {
  "film-festivals": "/film-festivals",
  "script-contests": "/script-contests",
  "photography-contests": "/photography-contests",
  "music-contests": "/music-contests",
  "drama-festivals": "/drama-festivals",
  "dance-festival": "/dance-festival",
  "online-festival": "/online-festival",
  "art-craft-exhibition": "/art-craft-exhibition",
  "workshops": "/workshops",
};

const itemSchema = z.object({ title: z.string().trim().min(1).max(160), desc: z.string().trim().min(1).max(600) });

const translationSchema = z.object({
  heroLabel: z.string().trim().max(120).optional(),
  heroTitleLine1: z.string().trim().max(160).optional(),
  heroTitleLine2: z.string().trim().max(160).optional(),
  heroSubtitle: z.string().trim().max(600).optional(),
  aboutHeading: z.string().trim().max(160).optional(),
  aboutBody: z.string().trim().max(4000).optional(),
  benefits: z.array(itemSchema).optional(),
  howItWorksHeading: z.string().trim().max(160).optional(),
  steps: z.array(itemSchema).optional(),
  ctaHeading: z.string().trim().max(160).optional(),
  ctaSubtitle: z.string().trim().max(600).optional(),
  ctaButtonText: z.string().trim().max(80).optional(),
  ctaSecondaryText: z.string().trim().max(80).optional(),
});

const bodySchema = z.object({
  heroLabel: z.string().trim().min(1).max(120),
  heroTitleLine1: z.string().trim().min(1).max(160),
  heroTitleLine2: z.string().trim().min(1).max(160),
  heroSubtitle: z.string().trim().min(1).max(600),
  heroImage: z.string().trim().max(8_000_000).optional().nullable(),
  heroVideo: z.string().trim().max(30_000_000).optional().nullable(),
  aboutHeading: z.string().trim().min(1).max(160),
  aboutBody: z.string().trim().min(1).max(4000),
  benefits: z.array(itemSchema).min(1),
  howItWorksHeading: z.string().trim().min(1).max(160),
  steps: z.array(itemSchema).min(1),
  ctaHeading: z.string().trim().min(1).max(160),
  ctaSubtitle: z.string().trim().min(1).max(600),
  ctaButtonText: z.string().trim().min(1).max(80),
  ctaButtonLink: z.string().trim().min(1).max(300),
  ctaSecondaryText: z.string().trim().min(1).max(80),
  ctaSecondaryLink: z.string().trim().min(1).max(300),
  eventTypeFilter: z.string().trim().max(80).optional().nullable(),
  onlineOnly: z.boolean().optional(),
  showInFooter: z.boolean().optional(),
  translations: z.record(z.string(), translationSchema).optional(),
});

/** Drops locale entries left entirely empty so they cleanly fall back to base English fields. */
function cleanTranslations(translations: Record<string, z.infer<typeof translationSchema>> | undefined) {
  if (!translations) return undefined;
  const entries = Object.entries(translations).filter(([, v]) =>
    Object.values(v).some((val) => (Array.isArray(val) ? val.length > 0 : !!val?.trim())),
  );
  return entries.length > 0 ? Object.fromEntries(entries) : null;
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { error } = await requireChannelPermission("category-pages", "view");
  if (error) return error;

  const { slug } = await params;
  const row = await prisma.categoryLandingPage.findUnique({ where: { slug } });
  if (!row) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Not found." } }, { status: 404 });

  return NextResponse.json({ data: row });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { error } = await requireChannelPermission("category-pages", "edit");
  if (error) return error;

  const { slug } = await params;
  if (!CATEGORY_ROUTES[slug]) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Unknown category." } }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  await prisma.categoryLandingPage.update({
    where: { slug },
    data: {
      heroLabel: b.heroLabel,
      heroTitleLine1: b.heroTitleLine1,
      heroTitleLine2: b.heroTitleLine2,
      heroSubtitle: b.heroSubtitle,
      heroImage: b.heroImage === "" ? null : b.heroImage,
      heroVideo: b.heroVideo === "" ? null : b.heroVideo,
      aboutHeading: b.aboutHeading,
      aboutBody: b.aboutBody,
      benefits: b.benefits,
      howItWorksHeading: b.howItWorksHeading,
      steps: b.steps,
      ctaHeading: b.ctaHeading,
      ctaSubtitle: b.ctaSubtitle,
      ctaButtonText: b.ctaButtonText,
      ctaButtonLink: b.ctaButtonLink,
      ctaSecondaryText: b.ctaSecondaryText,
      ctaSecondaryLink: b.ctaSecondaryLink,
      eventTypeFilter: b.eventTypeFilter === "" ? null : b.eventTypeFilter,
      onlineOnly: b.onlineOnly,
      showInFooter: b.showInFooter,
      translations: cleanTranslations(b.translations) ?? undefined,
    },
  });

  revalidatePath(CATEGORY_ROUTES[slug]);

  return NextResponse.json({ data: { ok: true } });
}
