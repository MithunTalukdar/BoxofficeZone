import { hasConfiguredDatabase } from "@/lib/db-configured";
// Runs once when the Next.js server boots (see
// node_modules/next/dist/docs/.../instrumentation.md). This app runs as a
// long-lived Node process on a VPS rather than serverless, so a daily
// in-process cron job is simpler and more reliable than external scheduling.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
  // The local preview can share its database with the development server.
  if (!hasConfiguredDatabase() || process.env.BOZ_FAST_PREVIEW === "1") return;

  const g = globalThis as unknown as {
    __designEmailCronStarted?: boolean;
    __membershipReminderCronStarted?: boolean;
    __ticketEmailCronStarted?: boolean;
    __autoMembershipCronStarted?: boolean;
    __screeningLinkCronStarted?: boolean;
    __cartReminderCronStarted?: boolean;
    __creatorAutoWithdrawCronStarted?: boolean;
    __festivalResultEmailCronStarted?: boolean;
    __creatorWeeklyDigestCronStarted?: boolean;
    __featuredContentDigestCronStarted?: boolean;
    __wishlistAlertCronStarted?: boolean;
    __organizerDeadlineReminderCronStarted?: boolean;
    __organizerNowSubmittingCronStarted?: boolean;
    __festivalReviewEligibilityCronStarted?: boolean;
    __videoCleanupCronStarted?: boolean;
    __accountPurgeCronStarted?: boolean;
    __festivalStatusNoticeCronStarted?: boolean;
    __workshopReminderCronStarted?: boolean;
    __inactiveOrganizerCronStarted?: boolean;
    __expiredFestivalArchiveCronStarted?: boolean;
    __dailyCleanupCronStarted?: boolean;
    __paymentReconciliationCronStarted?: boolean;
    __bulkEmailQueueCronStarted?: boolean;
  };

  const cron = await import("node-cron");

  if (!g.__designEmailCronStarted) {
    g.__designEmailCronStarted = true;
    const { deliverDesignUpdates } = await import("@/lib/server/design-status-email");
    cron.schedule("* * * * *", async () => {
      try {
        await deliverDesignUpdates();
      } catch {
        console.error("Design notification sweep failed.");
      }
    });
  }

  if (!g.__membershipReminderCronStarted) {
    g.__membershipReminderCronStarted = true;
    const { runMembershipReminderSweep } = await import("@/lib/server/membership-reminders");

    // 09:00 server time, every day.
    cron.schedule("0 9 * * *", async () => {
      try {
        const result = await runMembershipReminderSweep();
        console.log(`[membership-reminders] checked=${result.checked} reminders=${result.remindersSent} expired=${result.expired}`);
      } catch (err) {
        console.error("[membership-reminders] sweep failed:", err);
      }
    });
  }

  if (!g.__ticketEmailCronStarted) {
    g.__ticketEmailCronStarted = true;
    const { runTicketEmailSweep } = await import("@/lib/server/ticket-email-reminders");

    // Event reminders are time-sensitive relative to the exact event start,
    // so this runs hourly rather than once a day.
    cron.schedule("0 * * * *", async () => {
      try {
        const result = await runTicketEmailSweep();
        console.log(
          `[ticket-email-reminders] festivals=${result.festivalsChecked} 1week=${result.reminder1WeekSent} 1day=${result.reminder1DaySent} thankYou=${result.thankYouSent}`,
        );
      } catch (err) {
        console.error("[ticket-email-reminders] sweep failed:", err);
      }
    });
  }

  if (!g.__screeningLinkCronStarted) {
    g.__screeningLinkCronStarted = true;
    const { runVirtualScreeningLinkSweep } = await import("@/lib/server/screening-link-emails");

    // Screening links need to land right at showtime, so this runs every 15
    // minutes rather than hourly like the other ticket-lifecycle emails.
    cron.schedule("*/15 * * * *", async () => {
      try {
        const result = await runVirtualScreeningLinkSweep();
        if (result.sent > 0) {
          console.log(`[screening-link-emails] festivals=${result.festivalsChecked} sent=${result.sent}`);
        }
      } catch (err) {
        console.error("[screening-link-emails] sweep failed:", err);
      }
    });
  }

  if (!g.__cartReminderCronStarted) {
    g.__cartReminderCronStarted = true;
    const { runCartAbandonmentSweep } = await import("@/lib/server/cart-reminders");

    // Reminders should repeat every 24h a cart item stays untouched, not
    // land on a fixed clock time — hourly polling with the 24h check inside
    // the sweep itself keeps that accurate regardless of when an item was
    // added, same cadence as the ticket-lifecycle sweep below.
    cron.schedule("0 * * * *", async () => {
      try {
        const result = await runCartAbandonmentSweep();
        if (result.remindersSent > 0) {
          console.log(`[cart-reminders] creators=${result.creatorsChecked} sent=${result.remindersSent} items=${result.itemsChecked}`);
        }
      } catch (err) {
        console.error("[cart-reminders] sweep failed:", err);
      }
    });
  }

  if (!g.__creatorAutoWithdrawCronStarted) {
    g.__creatorAutoWithdrawCronStarted = true;
    const { runCreatorAutoWithdrawSweep } = await import("@/lib/server/creator-auto-withdraw");

    // 1st of every month, 10:00 server time — one consolidated sweep,
    // matching the "Auto Withdraw ... paid out automatically at the end of
    // the month" copy on the creator Withdraw page.
    cron.schedule("0 10 1 * *", async () => {
      try {
        const result = await runCreatorAutoWithdrawSweep();
        console.log(`[creator-auto-withdraw] checked=${result.checked} created=${result.created}`);
      } catch (err) {
        console.error("[creator-auto-withdraw] sweep failed:", err);
      }
    });
  }

  if (!g.__festivalResultEmailCronStarted) {
    g.__festivalResultEmailCronStarted = true;
    const { runFestivalResultEmailSweep } = await import("@/lib/server/festival-result-email-sweep");

    // 08:00 server time, every day — Festival Email Setup's "notify entrants
    // only on my festival's Notification Date" mode batches every
    // autoSend-eligible selection email until resultPublishDate arrives.
    cron.schedule("0 8 * * *", async () => {
      try {
        const result = await runFestivalResultEmailSweep();
        console.log(`[festival-result-emails] festivals=${result.festivalsChecked} sent=${result.sent}`);
      } catch (err) {
        console.error("[festival-result-emails] sweep failed:", err);
      }
    });
  }

  if (!g.__creatorWeeklyDigestCronStarted) {
    g.__creatorWeeklyDigestCronStarted = true;
    const { runCreatorWeeklyDigest } = await import("@/lib/server/creator-weekly-digest");

    // Monday 09:00 server time — a weekly roundup, not time-sensitive.
    cron.schedule("0 9 * * 1", async () => {
      try {
        const result = await runCreatorWeeklyDigest();
        console.log(`[creator-weekly-digest] checked=${result.creatorsChecked} emailed=${result.emailed}`);
      } catch (err) {
        console.error("[creator-weekly-digest] sweep failed:", err);
      }
    });
  }

  if (!g.__featuredContentDigestCronStarted) {
    g.__featuredContentDigestCronStarted = true;
    const { runFeaturedFestivalsDigest, runFeaturedProjectsDigest } = await import("@/lib/server/featured-content-digests");

    // Monday 09:30 server time, alongside the other weekly digests.
    cron.schedule("30 9 * * 1", async () => {
      try {
        const festivals = await runFeaturedFestivalsDigest();
        const projects = await runFeaturedProjectsDigest();
        console.log(`[featured-content-digests] festivalsEmailed=${festivals.emailed} projectsEmailed=${projects.emailed}`);
      } catch (err) {
        console.error("[featured-content-digests] sweep failed:", err);
      }
    });
  }

  if (!g.__wishlistAlertCronStarted) {
    g.__wishlistAlertCronStarted = true;
    const { runWishlistAlertSweep } = await import("@/lib/server/wishlist-alerts");

    // 09:00 server time, daily — the exact-day-match conditions inside only
    // fire once per festival, so daily polling is the right cadence.
    cron.schedule("0 9 * * *", async () => {
      try {
        const result = await runWishlistAlertSweep();
        if (result.sent > 0) {
          console.log(`[wishlist-alerts] checked=${result.favoritesChecked} sent=${result.sent}`);
        }
      } catch (err) {
        console.error("[wishlist-alerts] sweep failed:", err);
      }
    });
  }

  if (!g.__organizerDeadlineReminderCronStarted) {
    g.__organizerDeadlineReminderCronStarted = true;
    const { runOrganizerDeadlineReminderSweep } = await import("@/lib/server/organizer-deadline-reminders");

    cron.schedule("0 9 * * *", async () => {
      try {
        const result = await runOrganizerDeadlineReminderSweep();
        if (result.sent > 0) {
          console.log(`[organizer-deadline-reminders] checked=${result.festivalsChecked} sent=${result.sent}`);
        }
      } catch (err) {
        console.error("[organizer-deadline-reminders] sweep failed:", err);
      }
    });
  }

  if (!g.__festivalStatusNoticeCronStarted) {
    g.__festivalStatusNoticeCronStarted = true;
    const { runFestivalStatusNoticeSweep } = await import("@/lib/server/festival-status-notices");

    cron.schedule("10 9 * * *", async () => {
      try {
        const result = await runFestivalStatusNoticeSweep();
        if (result.sent > 0) {
          console.log(`[festival-status-notices] checked=${result.festivalsChecked} sent=${result.sent}`);
        }
      } catch (err) {
        console.error("[festival-status-notices] sweep failed:", err);
      }
    });
  }

  if (!g.__organizerNowSubmittingCronStarted) {
    g.__organizerNowSubmittingCronStarted = true;
    const { runOrganizerNowSubmittingDigest } = await import("@/lib/server/organizer-submissions-digest");

    // Monday 10:00 server time — weekly rollup.
    cron.schedule("0 10 * * 1", async () => {
      try {
        const result = await runOrganizerNowSubmittingDigest();
        console.log(`[organizer-now-submitting] checked=${result.organizersChecked} emailed=${result.emailed}`);
      } catch (err) {
        console.error("[organizer-now-submitting] sweep failed:", err);
      }
    });
  }

  if (!g.__festivalReviewEligibilityCronStarted) {
    g.__festivalReviewEligibilityCronStarted = true;
    const { runFestivalReviewEligibilitySweep } = await import("@/lib/server/festival-review-eligibility");

    cron.schedule("0 9 * * *", async () => {
      try {
        const result = await runFestivalReviewEligibilitySweep();
        if (result.sent > 0) {
          console.log(`[festival-review-eligibility] checked=${result.submissionsChecked} sent=${result.sent}`);
        }
      } catch (err) {
        console.error("[festival-review-eligibility] sweep failed:", err);
      }
    });
  }

  if (!g.__videoCleanupCronStarted) {
    g.__videoCleanupCronStarted = true;
    const { runVideoCleanupSweep } = await import("@/lib/server/video-cleanup");

    // Hourly, at :20 — frees uploads that never completed and refunds their quota.
    cron.schedule("20 * * * *", async () => {
      try {
        const result = await runVideoCleanupSweep();
        if (result.removed > 0 || result.skipped > 0) {
          console.log(`[video-cleanup] checked=${result.checked} removed=${result.removed} refundedMB=${result.refundedMB.toFixed(1)} skipped=${result.skipped}`);
        }
      } catch (err) {
        console.error("[video-cleanup] sweep failed:", err);
      }
    });
  }

  if (!g.__accountPurgeCronStarted) {
    g.__accountPurgeCronStarted = true;
    const { runAccountPurgeSweep } = await import("@/lib/server/account-deletion");

    // 03:30 every day — permanently deletes accounts whose 7-day recovery period is over.
    cron.schedule("30 3 * * *", async () => {
      try {
        const result = await runAccountPurgeSweep();
        if (result.due > 0) console.log(`[account-purge] due=${result.due} deleted=${result.deleted} failed=${result.failed}`);
      } catch (err) {
        console.error("[account-purge] sweep failed:", err);
      }
    });
  }

  if (!g.__workshopReminderCronStarted) {
    g.__workshopReminderCronStarted = true;
    const { runWorkshopReminderSweep } = await import("@/lib/server/workshop-reminders");

    // Hourly at :35 — sends 24h reminders to confirmed workshop bookings.
    cron.schedule("35 * * * *", async () => {
      try {
        const result = await runWorkshopReminderSweep();
        if (result.sent > 0) {
          console.log(`[workshop-reminders] workshops=${result.workshops} checked=${result.checked} sent=${result.sent}`);
        }
      } catch (err) {
        console.error("[workshop-reminders] sweep failed:", err);
      }
    });
  }

  if (!g.__inactiveOrganizerCronStarted) {
    g.__inactiveOrganizerCronStarted = true;
    const { runInactiveOrganizerReminderSweep } = await import("@/lib/server/admin-crons");
    cron.schedule("15 9 * * *", async () => {
      try {
        await runInactiveOrganizerReminderSweep();
      } catch (err) {
        console.error("[inactive-organizer-reminders] sweep failed:", err);
      }
    });
  }

  if (!g.__expiredFestivalArchiveCronStarted) {
    g.__expiredFestivalArchiveCronStarted = true;
    const { runExpiredFestivalArchiveSweep } = await import("@/lib/server/admin-crons");
    cron.schedule("0 2 * * *", async () => {
      try {
        await runExpiredFestivalArchiveSweep();
      } catch (err) {
        console.error("[expired-festivals-archive] sweep failed:", err);
      }
    });
  }

  if (!g.__dailyCleanupCronStarted) {
    g.__dailyCleanupCronStarted = true;
    const { runDailyCleanupSweep } = await import("@/lib/server/admin-crons");
    cron.schedule("0 4 * * *", async () => {
      try {
        await runDailyCleanupSweep();
      } catch (err) {
        console.error("[daily-cleanup] sweep failed:", err);
      }
    });
  }

  if (!g.__paymentReconciliationCronStarted) {
    g.__paymentReconciliationCronStarted = true;
    const { runPaymentReconciliationSweep } = await import("@/lib/server/admin-crons");
    cron.schedule("30 4 * * *", async () => {
      try {
        await runPaymentReconciliationSweep();
      } catch (err) {
        console.error("[payment-reconciliation] sweep failed:", err);
      }
    });
  }

  if (!g.__bulkEmailQueueCronStarted) {
    g.__bulkEmailQueueCronStarted = true;
    const { runBulkEmailQueueSweep } = await import("@/lib/server/admin-crons");
    cron.schedule("*/10 * * * *", async () => {
      try {
        await runBulkEmailQueueSweep();
      } catch (err) {
        console.error("[bulk-email-queue] sweep failed:", err);
      }
    });
  }

  if (!g.__autoMembershipCronStarted) {
    g.__autoMembershipCronStarted = true;
    const { runAutoMembershipSweep } = await import("@/lib/server/auto-membership");

    // The instant-grant hooks (signup, role switch) cover most cases; this
    // is just the safety net — e.g. the admin turning the campaign on after
    // some eligible users already joined. Runs every 15 minutes since a
    // gift email doesn't need to land the instant a campaign is toggled on.
    cron.schedule("*/15 * * * *", async () => {
      try {
        const result = await runAutoMembershipSweep();
        if (result.granted > 0) {
          console.log(`[auto-membership] checked=${result.checked} granted=${result.granted}`);
        }
      } catch (err) {
        console.error("[auto-membership] sweep failed:", err);
      }
    });
  }
  }
}
