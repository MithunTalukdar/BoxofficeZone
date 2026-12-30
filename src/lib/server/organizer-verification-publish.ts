import type { PrismaClient } from "@/generated/prisma/client";
import { createNotification } from "@/lib/notifications";
import { festivalLimitMessage, getFestivalCreationQuota } from "@/lib/server/festival-limits";
import { isBunnyConfigured } from "@/lib/bunny";
import { setupIssues, verificationTarget, venueSummary } from "@/lib/festival-setup";
import type { ExternalLink } from "@/lib/server/external-screening";

export type VerifiedVisibility = "public" | "creator";

const LABEL: Record<VerifiedVisibility, string> = { public: "Public", creator: "Creator Profile" };

type Client = PrismaClient;

/**
 * Called when an admin approves an organizer's verification. The organizer
 * asked for Public / Creator Profile when they submitted it (the options that
 * need verification), so once they're verified their draft festival is moved to
 * that visibility, as long as it passes the same publish checks a normal save
 * does. If something is missing the festival is left as it is and the organizer
 * is told exactly what to complete. Never throws into the approval itself.
 */
export async function applyRequestedVisibilityAfterVerification(
  db: Client,
  userId: string,
  requested: VerifiedVisibility,
): Promise<"published" | "skipped" | "incomplete"> {
  const [user, festival] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { organizerMembership: true } }),
    db.festival.findFirst({
      where: { organizerId: userId },
      orderBy: { createdAt: "asc" },
      include: {
        venueVerification:true,
        venues:{orderBy:{sortOrder:"asc"}}, eventDates:{orderBy:{sortOrder:"asc"}},
        deadlines: { orderBy: { sortOrder: "asc" } },
        categories: { include: { deadlinePrices: true } },
      },
    }),
  ]);

  // Only a festival still sitting in Draft is moved. Anything else (already
  // live, or deliberately Private/Unlisted) is the organizer's own choice.
  if (!festival || festival.visibility !== "draft") return "skipped";

  const membership = user?.organizerMembership ?? null;
  const isStandardPlan = !membership || membership === "free";
  // Standard (free) plans can't be Public / Creator Profile at all.
  if (isStandardPlan) return "skipped";

  const review=festival.venueVerification;
  const verified=review?.status==="approved" &&
    verificationTarget(review.eventMode,review.venueNameAddress,review.streamingPlatform,review.platformLinks)===
    verificationTarget(festival.eventMode,venueSummary(festival.venues),festival.streamingPlatform,festival.externalStreamLinks);
  const hosted=festival.eventMode==="online" && festival.streamingPlatform==="builtin" && isBunnyConfigured() &&
    !!await db.organizerStreamingPlan.findUnique({where:{organizerId:userId}});
  const day=(value:Date|null)=>value?.toISOString().slice(0,10)??"";
  const issues=setupIssues({
    name:festival.name,eventYearRunning:String(festival.yearsRunning||""),eventSubTypes:festival.eventTypes,
    about:festival.description??"",promoVideo:festival.promoVideo??"",eventMode:festival.eventMode,
    onlineAgreementAccepted:festival.onlineAgreementAccepted,streamingPlatform:festival.streamingPlatform,
    externalStreamLinks:Array.isArray(festival.externalStreamLinks) ? festival.externalStreamLinks as unknown as ExternalLink[] : [],
    venues:festival.venues.map(v=>({name:v.name,address:v.address??"",mapUrl:v.mapUrl??"",
      assignedDateIndexes:festival.eventDates.flatMap((d,i)=>v.assignedDates.includes(d.id)?[i]:[])})),
    eventDates:festival.eventDates.map(d=>({date:day(d.date),endDate:day(d.endDate),timingFrom:d.timingFrom??"",timingTo:d.timingTo??"",timezone:d.timezone??festival.timezone??""})),
    submissionOpenDate:day(festival.openDate),deadlines:festival.deadlines.map(d=>({title:d.title,date:day(d.date)})),
    notificationDate:day(festival.notificationDate),resultDate:day(festival.resultPublishDate),categories:festival.categories,
    contactEmail:festival.email??"",contactPhone:festival.phone??"",contactWebsite:festival.website??"",socialLinks:{},
  },{verified,hosted,votingStart:festival.votingStartAt,votingEnd:festival.votingEndAt,acceptsSubmissions:festival.acceptSubmissions});
  const missing=issues.map(issue=>issue.message);
  if (await db.festivalSetupDraft.findUnique({where:{organizerId:userId},select:{revision:true}})) missing.push("Review your working copy");
  const finalDeadline = festival.deadlines[festival.deadlines.length - 1];

  // Final-deadline prices are mandatory on paid plans (own rate or the
  // category's default fee), same rule as the Categories & Fees tab.
  if (finalDeadline) {
    for (const c of festival.categories) {
      if (!c.name.trim()) continue;
      const own = c.deadlinePrices.find((p) => p.deadlineId === finalDeadline.id);
      const hasAll = (["standardFee", "premiumFee", "proFee"] as const).every(
        (k) => !!(own?.[k] ?? "").trim() || !!(c[k] ?? "").trim(),
      );
      if (!hasAll) {
        missing.push(`Standard, Pro and Premium prices for the final deadline in "${c.name}"`);
        break;
      }
    }
  }

  let limitMessage: string | null = null;
  if (!festival.publishedAt) {
    const quota = await getFestivalCreationQuota(db, userId, membership);
    if (!quota.canStart) limitMessage = festivalLimitMessage(quota);
  }

  if (missing.length > 0 || limitMessage) {
    const parts = [
      missing.length > 0 ? `Please complete: ${missing.join("; ")}.` : "",
      limitMessage ?? "",
    ].filter(Boolean);
    await createNotification(db, {
      userId,
      source: "Super Admin",
      title: "Festival not published yet",
      body: `Your verification is approved, but "${festival.name}" couldn't be set to ${LABEL[requested]} yet. ${parts.join(" ")} Then open Manage Festival → Publish and choose ${LABEL[requested]}.`,
      link: "/organizer-dashboard?section=manage-festivals",
      audience: "organizer",
      category: "verification_status",
    });
    return "incomplete";
  }

  // Mirrors the organizer save: Public goes through festival review unless it
  // was approved already; Creator Profile leaves the approval status alone.
  const needsReview = requested === "public" && festival.approvalStatus !== "approved";
  await db.festival.update({
    where: { id: festival.id, updatedAt:festival.updatedAt, visibility:"draft" },
    data: {
      visibility: requested,
      publishedAt: festival.publishedAt ?? new Date(),
      ...(requested === "public"
        ? {
            approvalStatus: festival.approvalStatus === "approved" ? "approved" : "pending",
            ...(festival.approvalStatus === "pending" || festival.approvalStatus === "approved" ? {} : { rejectionReason: null }),
          }
        : {}),
    },
  });

  await createNotification(db, {
    userId,
    source: "Super Admin",
    title: "Festival published",
    body: needsReview
      ? `Your verification is approved and "${festival.name}" is now set to ${LABEL[requested]}. It will appear publicly once our team approves the festival.`
      : `Your verification is approved and "${festival.name}" is now ${LABEL[requested]}.`,
    link: "/organizer-dashboard?section=manage-festivals",
    audience: "organizer",
    category: "verification_status",
  });
  return "published";
}
