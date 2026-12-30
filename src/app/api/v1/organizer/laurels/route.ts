import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerProAccess } from "@/lib/organizer-auth";
import { createNotification } from "@/lib/notifications";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";
import { storeFile } from "@/lib/storage";
import { getSiteUrl } from "@/lib/site-url";
import { QUALIFYING_SELECTION_STATUSES, normalizeSelectionStatusLabel } from "@/lib/submission-status";

// Eligible recipients for this organizer's festival(s) — any submission that
// qualifies for a laurel (nominee, official selection, finalist, winner, ...),
// per the same status set used everywhere else in the app.
export async function GET() {
  const { organizerId, isOwner, error } = await requireOrganizerProAccess("creative", "view");
  if (error) return error;

  const submissions = await prisma.submission.findMany({
    where: {
      organizerId: organizerId!,
      selectionStatus: { in: [...QUALIFYING_SELECTION_STATUSES] },
    },
    include: {
      project: { select: { title: true } },
      creator: { select: { name: true, email: true } },
    },
    orderBy: { submittedAt: "desc" },
  });

  const data = submissions.map((s) => ({
    id: s.id,
    projectTitle: s.project.title,
    creatorName: s.creator.name,
    ...(isOwner ? { creatorEmail: s.creator.email } : {}),
    status: normalizeSelectionStatusLabel(s.selectionStatus),
    alreadySent: !!s.laurelSentAt,
  }));

  return NextResponse.json({ data }, { headers: { "Cache-Control": "private, no-store" } });
}

const bodySchema = z.object({
  submissionIds: z.array(z.string()).min(1),
  laurelImage: z.string().min(1), // SVG as a data URL
  laurelFilename: z.string().optional().default("laurel.svg"),
  subject: z.string().min(1),
  body: z.string().min(1),
});

export async function POST(req: Request) {
  const { organizerId, error } = await requireOrganizerProAccess("creative", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const { submissionIds, laurelImage, laurelFilename, subject, body } = parsed.data;

  const submissions = await prisma.submission.findMany({
    where: { id: { in: submissionIds }, organizerId: organizerId! },
    include: { project: { select: { title: true } }, festival: { select: { name: true } }, creator: { select: { email: true } } },
  });
  if (submissions.length === 0) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No matching submissions found." } }, { status: 404 });
  }

  const { url: laurelImageUrl } = await storeFile({ data: laurelImage, filename: laurelFilename });
  const attachmentBuffer = Buffer.from(laurelImage.split(",")[1] ?? "", "base64");
  const siteUrl = getSiteUrl();

  await prisma.submission.updateMany({
    where: { id: { in: submissions.map((s) => s.id) } },
    data: { hasCertificate: true, laurelImageUrl, laurelSentAt: new Date() },
  });

  const results = await Promise.allSettled(
    submissions.map(async (s) => {
      const award = normalizeSelectionStatusLabel(s.selectionStatus);
      const personalizedSubject = `${subject} — "${s.project.title}"`;
      const personalizedBody = `${body}\n\nProject: "${s.project.title}" (${award}) — ${s.festival.name}`;

      await createNotification(prisma, {
        userId: s.creatorId,
        source: "Festival",
        title: personalizedSubject,
        body: personalizedBody,
        link: "/creator-dashboard?section=laurels",
        audience: "creator",
        category: "laurels",
      });

      if (!(await isNotificationCategoryEnabled(prisma, s.creatorId, "creator", "laurels"))) return false;

      await sendEmail({
        to: (await getNotificationEmail(prisma, s.creatorId, "creator")) ?? s.creator.email,
        subject: personalizedSubject,
        html: adminAlertEmail({ title: personalizedSubject, body: personalizedBody, linkUrl: `${siteUrl}/creator-dashboard?section=laurels` }),
        attachments: [{ filename: laurelFilename, content: attachmentBuffer }],
      });
      return true;
    }),
  );

  const emailsSent = results.filter((r) => r.status === "fulfilled" && r.value === true).length;
  return NextResponse.json({ data: { sent: submissions.length, emailsSent } });
}
