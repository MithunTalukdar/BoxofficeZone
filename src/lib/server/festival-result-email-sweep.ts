import { prisma } from "@/lib/auth";
import { getEffectiveFestivalTemplate, sendFestivalStatusEmail } from "@/lib/server/festival-status-emails";

// Batched selection-status announcements — Festival Email Setup's "notify
// entrants only on my festival's Notification Date" mode. Runs daily; picks
// up every festival whose Notification Date has arrived (or, when none is set,
// its Result Date) and is still set to
// "on-date", then emails every submission whose current selectionStatus
// hasn't been sent yet (selectionEmailSentForStatus out of sync with
// selectionStatus) and whose template for that status has autoSend on.
export async function runFestivalResultEmailSweep() {
  const now = new Date();

  const festivals = await prisma.festival.findMany({
    where: {
      resultNotifyMode: "on-date",
      OR: [{ notificationDate: { lte: now } }, { notificationDate: null, resultPublishDate: { lte: now } }],
    },
    select: { id: true, organizerId: true },
  });

  let festivalsChecked = 0;
  let sent = 0;

  for (const festival of festivals) {
    festivalsChecked++;

    // Prisma can't compare two columns of the same row in a `where` filter,
    // so fetch the (per-festival, bounded) candidate set and filter in JS.
    const candidates = await prisma.submission.findMany({
      where: { festivalId: festival.id, submissionStatus: { notIn: ["Withdrawn", "Disqualified"] } },
      select: { id: true, creatorId: true, festivalId: true, organizerId: true, categoryId: true, selectionStatus: true, selectionEmailSentForStatus: true },
    });
    const pending = candidates.filter((s) => s.selectionStatus !== s.selectionEmailSentForStatus);

    for (const submission of pending) {
      const template = await getEffectiveFestivalTemplate(festival.organizerId, "selection", submission.selectionStatus);
      if (!template?.autoSend) continue;
      const ok = await sendFestivalStatusEmail({
        submission,
        category: "selection",
        status: submission.selectionStatus,
        subject: template.subject,
        bodyHtml: template.bodyHtml,
      }).catch((err) => {
        console.error("Failed to send batched selection-status email", err);
        return false;
      });
      if (ok) sent++;
    }
  }

  return { festivalsChecked, sent };
}
