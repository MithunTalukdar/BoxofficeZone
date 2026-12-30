import { prisma } from "@/lib/auth";
import { computeFestivalOperationalSummary } from "@/lib/server/festival-summary";
import { buildFestivalBackupZip } from "@/lib/server/festival-backup-export";
import { saveBackupZip, deleteBackupZip } from "@/lib/server/festival-backup-storage";

/**
 * "Start New Festival": summarizes + exports the outgoing edition's
 * operational data (submissions, tickets, judges, donations, reviews,
 * screening content, results, favorites) into a downloadable zip, records
 * a FestivalArchive snapshot, deletes that operational data, and resets the
 * Festival row's own operational scalars — while leaving its configuration
 * (name, slug, categories, deadlines, event dates, venues, staff, rules,
 * awards, sponsors, etc.) untouched as a reusable template for the next
 * edition. The Festival row itself is reused, not recreated — matches this
 * app's one-festival-per-organizer convention (see getOrganizerFestival).
 *
 * Deletion order matters: TicketOrder must go before TicketType
 * (TicketOrder.ticketTypeId -> TicketType is onDelete: Restrict). Everything
 * else here cascades cleanly (Submission -> Review/DownloadRequest/
 * SubmissionCategoryFee/Vote, ScreeningPlaylist -> its items/schedules).
 */
export async function archiveAndResetFestival(params: { festivalId: string; organizerId: string; editionLabel?: string }) {
  const { festivalId, organizerId, editionLabel } = params;

  const festival = await prisma.festival.findUnique({ where: { id: festivalId } });
  if (!festival || festival.organizerId !== organizerId) {
    throw new Error("Festival not found.");
  }

  const summary = await computeFestivalOperationalSummary(festivalId);
  const { zipBuffer, filename, sizeBytes } = await buildFestivalBackupZip(festivalId, summary);

  try {
    await saveBackupZip(filename, zipBuffer);
  } catch (err) {
    console.error("Failed to save festival backup zip:", err);
    throw new Error("Couldn't save the backup file. Nothing was deleted.");
  }

  try {
    const archive = await prisma.$transaction(async (tx) => {
      const created = await tx.festivalArchive.create({
        data: {
          festivalId,
          organizerId,
          name: festival.name,
          slug: festival.slug,
          editionLabel: editionLabel?.trim() || null,
          totalSubmissions: summary.totalSubmissions,
          totalSelected: summary.totalSelected,
          totalSubmissionRevenue: summary.totalSubmissionRevenue,
          totalTicketOrders: summary.totalTicketOrders,
          totalTicketsSold: summary.totalTicketsSold,
          totalTicketRevenue: summary.totalTicketRevenue,
          totalDonationCount: summary.totalDonationCount,
          totalDonationAmount: summary.totalDonationAmount,
          totalJudges: summary.totalJudges,
          totalReviews: summary.totalReviews,
          totalFavorites: summary.totalFavorites,
          totalScreeningVideos: summary.totalScreeningVideos,
          currency: festival.currency,
          backupFilename: filename,
          backupSizeBytes: sizeBytes,
          // Moves onto the archive so the outgoing edition keeps counting
          // against the year it went live, then is cleared on the reused
          // Festival row below so the incoming edition starts unpublished and
          // spends its own slot only when it is published.
          publishedAt: festival.publishedAt,
          festivalStartedAt: festival.eventStartDate,
          festivalEndedAt: festival.eventEndDate,
        },
      });

      await tx.ticketOrder.deleteMany({ where: { festivalId } });
      await tx.ticketType.deleteMany({ where: { festivalId } });
      await tx.discountCode.deleteMany({ where: { festivalId } });
      await tx.submission.deleteMany({ where: { festivalId } });
      await tx.judge.deleteMany({ where: { festivalId } });
      await tx.festivalInvite.deleteMany({ where: { festivalId } });
      await tx.donation.deleteMany({ where: { festivalId } });
      await tx.creatorFavorite.deleteMany({ where: { festivalId } });
      await tx.customListFestival.deleteMany({ where: { festivalId } });
      await tx.screeningPlaylist.deleteMany({ where: { festivalId } });
      await tx.festivalResult.deleteMany({ where: { festivalId } });

      await tx.festivalSetupDraft.deleteMany({where:{organizerId}});
      await tx.festivalVenueVerification.deleteMany({where:{festivalId}});
      await tx.festival.update({
        where: { id: festivalId },
        data: {
          setupRevision:{increment:1},
          isVerified:false, externalStreamLinks:[],
          hasTickets: false,
          screeningStorageUsedMB: 0,
          dateChangesUsed: 0,
          timeChangesUsed: 0,
          approvalStatus: "pending",
          visibility: "draft",
          publishedAt: null,
          rejectionReason: null,
          creatorCouponCode: null,
          creatorCouponDiscount: null,
          buyerCouponCode: null,
          buyerCouponDiscount: null,
        },
      });

      return created;
    });

    return archive;
  } catch (err) {
    console.error("Festival archive transaction failed, cleaning up orphaned backup file:", err);
    await deleteBackupZip(filename);
    throw new Error("Couldn't archive this festival. Nothing was deleted.");
  }
}
