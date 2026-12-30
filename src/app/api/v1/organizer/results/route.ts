import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireResultsAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import { createNotification } from "@/lib/notifications";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";
import { resultsPublishableFrom } from "@/lib/festival-date-rules";

export async function GET() {
  const { organizerId, error } = await requireResultsAccess("view");
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId);
  if (!festival) return NextResponse.json({ data: [] });

  // createdAt, not publishedAt — a Draft result now has publishedAt: null
  // (see [id]/route.ts's unpublish fix), and this list needs to show both
  // Draft and Published rows in a stable order regardless of that.
  const results = await prisma.festivalResult.findMany({
    where: { festivalId: festival.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ data: results });
}

const bodySchema = z.object({
  edition: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  image: z.string().optional(),
});

export async function POST(request: Request) {
  const { organizerId, error } = await requireResultsAccess("manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const festival = await getOrganizerFestival(organizerId);
  if (!festival) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Create a festival before publishing results." } },
      { status: 404 },
    );
  }

  // Results can only be published once the event dates and the voting window have ended.
  const publishableFrom = resultsPublishableFrom({ eventEndDate: festival.eventEndDate, votingEndAt: festival.votingEndAt });
  if (publishableFrom && Date.now() < publishableFrom.getTime()) {
    return NextResponse.json(
      {
        error: {
          code: "RESULTS_TOO_EARLY",
          message: `Results can be published after your event dates and voting have ended — from ${publishableFrom.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}.`,
        },
      },
      { status: 400 },
    );
  }

  const [selections, awards] = await Promise.all([
    prisma.submission.count({
      where: {
        festivalId: festival.id,
        selectionStatus: { in: ["Selected", "Finalist", "Semi-Finalist", "Quarter-Finalist", "Award/Prize Winner", "Winner", "Nominee", "Honourable Mention"] },
      },
    }),
    prisma.submission.count({ where: { festivalId: festival.id, selectionStatus: { in: ["Award/Prize Winner", "Winner"] } } }),
  ]);

  const result = await prisma.festivalResult.create({
    data: {
      festivalId: festival.id,
      edition: parsed.data.edition,
      title: parsed.data.title,
      description: parsed.data.description || null,
      image: parsed.data.image || null,
      selections,
      awards,
      status: "Published",
      publishedAt: new Date(),
    },
  });

  const affectedStatuses = ["Selected", "Award/Prize Winner", "Winner", "Finalist"] as const;

  await prisma.submission.updateMany({
    where: { festivalId: festival.id, selectionStatus: { in: [...affectedStatuses] } },
    data: { hasCertificate: true },
  });

  const affectedSubmissions = await prisma.submission.findMany({
    where: { festivalId: festival.id, selectionStatus: { in: [...affectedStatuses] } },
    select: { creatorId: true, creator: { select: { email: true } } },
    distinct: ["creatorId"],
  });
  const resultsTitle = "Results Published";
  const resultsBody = `Results are live for ${festival.name} — check your status.`;
  await Promise.all(
    affectedSubmissions.map(async (s) => {
      await createNotification(prisma, {
        userId: s.creatorId,
        source: "Festival",
        title: resultsTitle,
        body: resultsBody,
        audience: "creator",
        category: "results",
      });
      // Email too, honouring the creator's "Results & Certificates" preference
      // and their notification-address override.
      if (await isNotificationCategoryEnabled(prisma, s.creatorId, "creator", "results")) {
        const to = (await getNotificationEmail(prisma, s.creatorId, "creator")) ?? s.creator.email;
        if (to) {
          await sendEmail({ to, subject: resultsTitle, html: adminAlertEmail({ title: resultsTitle, body: resultsBody, linkUrl: `${getSiteUrl()}/festivals/${festival.slug}`, linkLabel: "View Festival Profile & Results" }) })
            .catch((err) => console.error("Failed to send results-published email:", err));
        }
      }
    }),
  );

  const confirmTitle = "Results Published";
  const confirmBody = `Your results for ${festival.name} (${parsed.data.title}) are now live — ${affectedSubmissions.length} filmmaker${affectedSubmissions.length === 1 ? "" : "s"} notified.`;
  await createNotification(prisma, {
    userId: organizerId,
    source: "System",
    title: confirmTitle,
    body: confirmBody,
    audience: "organizer",
    category: "results_published",
  });
  if (await isNotificationCategoryEnabled(prisma, organizerId, "organizer", "results_published")) {
    const organizer = await prisma.user.findUnique({ where: { id: organizerId }, select: { email: true } });
    if (organizer?.email) {
      await sendEmail({
        to: (await getNotificationEmail(prisma, organizerId, "organizer")) ?? organizer.email,
        subject: confirmTitle,
        html: adminAlertEmail({ title: confirmTitle, body: confirmBody, linkUrl: `${getSiteUrl()}/festivals/${festival.slug}`, linkLabel: "View Festival Profile & Results" }),
      }).catch((err) => console.error("Failed to send results-published confirmation email:", err));
    }
  }

  return NextResponse.json({ data: result }, { status: 201 });
}
