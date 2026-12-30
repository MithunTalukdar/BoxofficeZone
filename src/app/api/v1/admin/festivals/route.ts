import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { venueSummary, verificationTarget } from "@/lib/festival-setup";
import { requireChannelPermission } from "@/lib/admin-auth";
import { toDateOrNull } from "@/lib/organizer-auth";
import { createNotification } from "@/lib/notifications";
import { notifyOrganizer } from "@/lib/server/organizer-notify";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { FESTIVAL_DETAIL_INCLUDE } from "@/lib/server/festival-detail-include";
import { checkFestivalDateOrder } from "@/lib/festival-date-rules";
import { isSupportedCurrency, parseCurrencyCode } from "@/lib/currency";

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("festivals", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const approvalStatus = searchParams.get("approvalStatus");

  const festivals = await prisma.festival.findMany({
    where: {
      ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
      ...(approvalStatus ? { approvalStatus } : {}),
    },
    select: {
      id: true,
      slug: true,
      name: true,
      visibility: true,
      approvalStatus: true,
      suspended: true,
      rejectionReason: true,
      isVerified: true,
      isSponsored: true,
      isAccredited: true,
      membership: true,
      membershipExpiresAt: true,
      commissionRate: true,
      createdAt: true,
      organizer: { select: { id: true, name: true, email: true, organizerMembership: true } },
      _count: { select: { submissions: true, ticketOrders: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ data: festivals });
}

const deadlineItemSchema = z.object({ id: z.string().optional(), title: z.string().optional().default(""), date: z.string().nullable().optional() });
const eventDateItemSchema = z.object({
  id: z.string().optional(),
  title: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
  timingFrom: z.string().nullable().optional(),
  timingTo: z.string().nullable().optional(),
  timezone: z.string().nullable().optional(),
});
const venueItemSchema = z.object({ id: z.string().optional(), name: z.string().optional().default(""), address: z.string().nullable().optional(), mapUrl: z.string().nullable().optional() });
const organizerItemSchema = z.object({ id: z.string().optional(), name: z.string().optional().default(""), designation: z.string().nullable().optional() });
const ruleItemSchema = z.object({ id: z.string().optional(), title: z.string().max(275).optional().default(""), description: z.string().nullable().optional() });
const awardItemSchema = z.object({ id: z.string().optional(), title: z.string().max(275).optional().default(""), description: z.string().nullable().optional() });
const attachmentItemSchema = z.object({ id: z.string().optional(), title: z.string().optional().default(""), url: z.string().optional().default(""), type: z.enum(["file", "link"]).optional().default("link") });
const socialLinkItemSchema = z.object({ id: z.string().optional(), platform: z.string().min(1), url: z.string().optional().default("") });

const patchSchema = z.object({
  festivalId: z.string().min(1),

  // Moderation — unchanged from before.
  approvalStatus: z.enum(["pending", "approved", "rejected"]).optional(),
  rejectionReason: z.string().max(2000).optional(),
  suspended: z.boolean().optional(),
  isVerified: z.boolean().optional(),
  isSponsored: z.boolean().optional(),
  isAccredited: z.boolean().optional(),
  commissionRate: z.number().min(0).max(100).nullable().optional(),
  venueVerificationStatus: z.enum(["approved", "rejected"]).optional(),
  venueVerificationNote: z.string().max(2000).optional(),

  // Overview
  name: z.string().min(1).max(200).optional(),
  description: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  language: z.string().nullable().optional(),
  timezone: z.string().nullable().optional(),
  isOnline: z.boolean().optional(),
  eventMode: z.string().optional(),
  eventTypes: z.array(z.string()).optional(),
  badge: z.string().optional(),
  badgeIsManual: z.boolean().optional(),
  yearsRunning: z.number().int().min(0).optional(),
  awardsDescription: z.string().nullable().optional(),
  tags: z.array(z.string()).optional(),
  eventCategories: z.array(z.string()).optional(),

  // Contact & Company
  phone: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  website: z.string().nullable().optional(),
  companyName: z.string().nullable().optional(),
  companyRegistrationNumber: z.string().nullable().optional(),

  // Dates & Deadlines — admin edits bypass the organizer's two-change,
  // later-only lock entirely; this is the escape hatch for a locked-out
  // organizer's support ticket.
  openDate: z.string().nullable().optional(),
  submissionCloseDate: z.string().nullable().optional(),
  notificationDate: z.string().nullable().optional(),
  resultPublishDate: z.string().nullable().optional(),
  eventStartDate: z.string().nullable().optional(),
  eventEndDate: z.string().nullable().optional(),
  fromTime: z.string().nullable().optional(),
  toTime: z.string().nullable().optional(),
  votingStartAt: z.string().nullable().optional(),
  votingEndAt: z.string().nullable().optional(),
  showVoting: z.boolean().optional(),

  // Tickets, Coupons & Currency
  hasTickets: z.boolean().optional(),
  // Validated in PATCH against the supported list (only when it changes).
  currency: z.string().optional(),
  showEntryFees: z.boolean().optional(),
  creatorCouponCode: z.string().nullable().optional(),
  creatorCouponDiscount: z.string().nullable().optional(),
  buyerCouponCode: z.string().nullable().optional(),
  buyerCouponDiscount: z.string().nullable().optional(),
  acceptDonation: z.boolean().optional(),

  // Submission Settings
  visibility: z.enum(["public", "private", "unlisted", "draft", "creator"]).optional(),
  acceptSubmissions: z.boolean().optional(),
  allowMultipleSubmissions: z.boolean().optional(),
  requireScreenerLink: z.boolean().optional(),
  autoConfirm: z.boolean().optional(),
  publicResults: z.boolean().optional(),
  dcpRequired: z.boolean().optional(),
  trackingPrefix: z.string().nullable().optional(),
  trackingSuffix: z.string().nullable().optional(),
  trackingStartNumber: z.number().int().min(1).optional(),

  // Admin Controls
  isOnHome: z.boolean().optional(),
  isOnSponsoredGrid: z.boolean().optional(),

  // Child lists — when present, the list is MERGED by row id: rows that are sent are updated in
  // place (so everything we don't edit here — deadline fees, venue date assignments, awards'
  // icons, organizer photos, screening schedules — stays attached), rows with no matching id are
  // created, and rows that were left out are removed. Omit a key entirely to leave that list untouched.
  deadlines: z.array(deadlineItemSchema).max(5).optional(),
  eventDates: z.array(eventDateItemSchema).optional(),
  venues: z.array(venueItemSchema).optional(),
  organizers: z.array(organizerItemSchema).optional(),
  rules: z.array(ruleItemSchema).optional(),
  awards: z.array(awardItemSchema).optional(),
  attachments: z.array(attachmentItemSchema).optional(),
  socialLinks: z.array(socialLinkItemSchema).optional(),
});

class AdminConflictError extends Error {}

// Merge a submitted list into a festival's existing child rows by id (see patchSchema above):
// update the rows that are still there, create the new ones, remove only what was left out.
async function syncList<I extends { id?: string }>(
  items: I[],
  existingIds: string[],
  ops: {
    remove: (ids: string[]) => Promise<unknown>;
    update: (id: string, item: I, index: number) => Promise<unknown>;
    create: (item: I, index: number) => Promise<unknown>;
  },
  // A brand-new row that is still blank (an "Add" button clicked and left empty) is ignored,
  // so it can't create junk rows or blank out a date derived from the last row.
  isBlankNew: (item: I) => boolean = () => false,
) {
  const existing = new Set(existingIds);
  const keep = new Set(items.map((i) => i.id).filter((id): id is string => !!id && existing.has(id)));
  const removed = existingIds.filter((id) => !keep.has(id));
  if (removed.length) await ops.remove(removed);
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.id && existing.has(item.id)) await ops.update(item.id, item, i);
    else if (!isBlankNew(item)) await ops.create(item, i);
  }
  return removed;
}

const sameDay = (a: Date | null | undefined, b: Date | null | undefined) => (a?.getTime() ?? null) === (b?.getTime() ?? null);

export async function PATCH(req: Request) {
  const { session, error } = await requireChannelPermission("festivals", "edit");
  if (error) return error;

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const {
    festivalId,
    venueVerificationStatus,
    venueVerificationNote,
    deadlines,
    eventDates,
    venues,
    organizers,
    rules,
    awards,
    attachments,
    socialLinks,
    openDate,
    submissionCloseDate,
    notificationDate,
    resultPublishDate,
    eventStartDate,
    eventEndDate,
    votingStartAt,
    votingEndAt,
    ...scalarUpdates
  } = parsed.data;

  const before = await prisma.festival.findUnique({
    where: { id: festivalId },
    select: { venues:{orderBy:{sortOrder:"asc"}}, streamingPlatform:true, externalStreamLinks:true,
      venueVerification:{select:{eventMode:true,status:true,venueNameAddress:true,streamingPlatform:true,platformLinks:true}}, approvalStatus: true, suspended: true, organizerId: true, name: true, trackingNextNumber: true, currency: true, visibility: true, eventMode: true },
  });
  if (!before) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });
  }

  // Event format has two columns (isOnline + eventMode); the organizer's own save always keeps them
  // in step (isOnline = eventMode is "online"), so do the same here instead of letting them disagree.
  if (scalarUpdates.eventMode !== undefined) {
    scalarUpdates.isOnline = scalarUpdates.eventMode === "online";
  } else if (scalarUpdates.isOnline !== undefined) {
    scalarUpdates.eventMode = scalarUpdates.isOnline ? "online" : before.eventMode && before.eventMode !== "online" ? before.eventMode : "physical";
  }
  const mode = scalarUpdates.eventMode ?? before.eventMode;
  const review=before.venueVerification;
  const matches=review && verificationTarget(review.eventMode,review.venueNameAddress,review.streamingPlatform,review.platformLinks)===
    verificationTarget(mode,venueSummary(before.venues),before.streamingPlatform,before.externalStreamLinks);
  if (venueVerificationStatus==="approved" && !matches) return NextResponse.json({error:{message:"Review the verification for the current venue or screening links."}},{status:409});
  if (scalarUpdates.visibility && !["draft","private"].includes(scalarUpdates.visibility) && ["draft","private"].includes(before.visibility) && mode!=="manage_only" &&
      (!matches || (venueVerificationStatus ?? review.status)!=="approved")) {
    return NextResponse.json({error:{message:"Event verification must be approved before publication."}},{status:409});
  }
  // A changed currency must be one we support ("INR (₹)" label or a bare "INR"
  // code); an unrecognised value would silently price the festival in USD.
  // Re-sending the festival's current value is always fine.
  if (scalarUpdates.currency !== undefined && scalarUpdates.currency !== before.currency) {
    const c = scalarUpdates.currency.trim();
    if (!/^[A-Za-z]{3}\b/.test(c) || !isSupportedCurrency(parseCurrencyCode(c))) {
      return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Unsupported currency." } }, { status: 400 });
    }
  }

  // Only persist rejectionReason when actually rejecting; clear it once
  // approved so a stale reason doesn't linger after the organizer fixes it.
  const data = {
    ...scalarUpdates,
    ...(openDate !== undefined ? { openDate: toDateOrNull(openDate) } : {}),
    ...(submissionCloseDate !== undefined ? { submissionCloseDate: toDateOrNull(submissionCloseDate) } : {}),
    ...(notificationDate !== undefined ? { notificationDate: toDateOrNull(notificationDate) } : {}),
    ...(resultPublishDate !== undefined ? { resultPublishDate: toDateOrNull(resultPublishDate) } : {}),
    ...(eventStartDate !== undefined ? { eventStartDate: toDateOrNull(eventStartDate) } : {}),
    ...(eventEndDate !== undefined ? { eventEndDate: toDateOrNull(eventEndDate) } : {}),
    ...(votingStartAt !== undefined ? { votingStartAt: toDateOrNull(votingStartAt) } : {}),
    ...(votingEndAt !== undefined ? { votingEndAt: toDateOrNull(votingEndAt) } : {}),
    ...(scalarUpdates.approvalStatus === "rejected"
      ? { rejectionReason: scalarUpdates.rejectionReason ?? null }
      : scalarUpdates.approvalStatus === "approved"
        ? { rejectionReason: null }
        : {}),
    ...(venueVerificationStatus ? { isVerified: venueVerificationStatus==="approved" } : {}),
    // A new starting number only moves the sequence forward: codes already
    // handed out are on invoices and emails, and reissuing one would hit the
    // (festivalId, trackingCode) unique index.
    ...(scalarUpdates.trackingStartNumber !== undefined
      ? { trackingNextNumber: Math.max(scalarUpdates.trackingStartNumber, before.trackingNextNumber ?? scalarUpdates.trackingStartNumber) }
      : {}),
  };

  try {
  await prisma.$transaction(async (tx) => {
    if (Object.keys(data).length > 0) {
      await tx.festival.update({ where: { id: festivalId }, data });
    }

    // ---- Dates & Deadlines -------------------------------------------------
    // Deadlines: merged by id so each category's per-deadline fees (CategoryDeadlinePrice) survive.
    if (deadlines) {
      const existing = await tx.festivalDeadline.findMany({ where: { festivalId }, select: { id: true } });
      const removed = await syncList(deadlines, existing.map((r) => r.id), {
        remove: (ids) => tx.festivalDeadline.deleteMany({ where: { festivalId, id: { in: ids } } }),
        update: (id, d, i) => tx.festivalDeadline.update({ where: { id }, data: { title: d.title, date: toDateOrNull(d.date), sortOrder: i } }),
        create: (d, i) => tx.festivalDeadline.create({ data: { festivalId, title: d.title, date: toDateOrNull(d.date), sortOrder: i } }),
      }, (d) => !d.title.trim() && !d.date);
      if (removed.length) {
        // Categories point at their deadlines by id — drop the ids of the deadlines that are gone.
        const cats = await tx.festivalCategory.findMany({ where: { festivalId, deadlineIds: { hasSome: removed } }, select: { id: true, deadlineIds: true } });
        for (const c of cats) {
          await tx.festivalCategory.update({ where: { id: c.id }, data: { deadlineIds: c.deadlineIds.filter((x) => !removed.includes(x)) } });
        }
      }
    }

    // Event dates: merged by id. Venues point at them by id (assignedDates) and screening playlists
    // are scheduled on them, so recreating them would silently detach both.
    if (eventDates) {
      const existing = await tx.festivalEventDate.findMany({ where: { festivalId }, select: { id: true } });
      const removed = await syncList(eventDates, existing.map((r) => r.id), {
        remove: async (ids) => {
          const scheduled = await tx.screeningPlaylistSchedule.count({ where: { eventDateId: { in: ids } } });
          if (scheduled > 0) {
            throw new AdminConflictError("An event date you removed has screening playlists scheduled on it. Remove those schedules first.");
          }
          await tx.festivalEventDate.deleteMany({ where: { festivalId, id: { in: ids } } });
        },
        update: (id, d, i) =>
          tx.festivalEventDate.update({
            where: { id },
            data: { title: d.title || null, date: toDateOrNull(d.date), timingFrom: d.timingFrom || null, timingTo: d.timingTo || null, timezone: d.timezone || null, sortOrder: i },
          }),
        create: (d, i) =>
          tx.festivalEventDate.create({
            data: { festivalId, title: d.title || null, date: toDateOrNull(d.date), timingFrom: d.timingFrom || null, timingTo: d.timingTo || null, timezone: d.timezone || null, sortOrder: i },
          }),
      }, (d) => !d.title?.trim() && !d.date && !d.timingFrom);
      if (removed.length) {
        const vs = await tx.festivalVenue.findMany({ where: { festivalId, assignedDates: { hasSome: removed } }, select: { id: true, assignedDates: true } });
        for (const v of vs) {
          await tx.festivalVenue.update({ where: { id: v.id }, data: { assignedDates: v.assignedDates.filter((x) => !removed.includes(x)) } });
        }
      }
    }

    // ---- Keep the festival's own date columns and its deadline / event-date rows in step ----------
    // The organizer's Manage Festival reads the rows while the public page reads the columns, so a
    // date set on one side must show on the other (same mapping the organizer's own save uses:
    // submission close = last deadline, event start/end = first/last event date, times = first row).
    const dl = await tx.festivalDeadline.findMany({ where: { festivalId }, orderBy: { sortOrder: "asc" } });
    const ev = await tx.festivalEventDate.findMany({ where: { festivalId }, orderBy: { sortOrder: "asc" } });
    const derived: Record<string, Date | string | null> = {};

    if (deadlines) {
      derived.submissionCloseDate = dl[dl.length - 1]?.date ?? null;
    } else if (submissionCloseDate !== undefined) {
      const want = toDateOrNull(submissionCloseDate);
      const last = dl[dl.length - 1];
      if (last) {
        if (!sameDay(last.date, want)) await tx.festivalDeadline.update({ where: { id: last.id }, data: { date: want } });
      } else if (want) {
        await tx.festivalDeadline.create({ data: { festivalId, title: "Final Deadline", date: want, sortOrder: 0 } });
      }
    }

    if (eventDates) {
      derived.eventStartDate = ev[0]?.date ?? null;
      derived.eventEndDate = ev[ev.length - 1]?.date ?? null;
      derived.fromTime = ev[0]?.timingFrom ?? null;
      derived.toTime = ev[0]?.timingTo ?? null;
      if (ev[0]?.timezone) derived.timezone = ev[0].timezone;
    } else {
      const first = ev[0];
      if (eventStartDate !== undefined) {
        const want = toDateOrNull(eventStartDate);
        if (first) {
          if (!sameDay(first.date, want)) await tx.festivalEventDate.update({ where: { id: first.id }, data: { date: want } });
        } else if (want) {
          await tx.festivalEventDate.create({ data: { festivalId, title: null, date: want, sortOrder: 0 } });
        }
      }
      if (eventEndDate !== undefined) {
        const want = toDateOrNull(eventEndDate);
        const rows = await tx.festivalEventDate.findMany({ where: { festivalId }, orderBy: { sortOrder: "asc" } });
        if (rows.length > 1) {
          const endRow = rows[rows.length - 1];
          if (!sameDay(endRow.date, want)) await tx.festivalEventDate.update({ where: { id: endRow.id }, data: { date: want } });
        } else if (want && !sameDay(rows[0]?.date ?? null, want)) {
          // One-day -> multi-day: add a closing row after the first.
          await tx.festivalEventDate.create({ data: { festivalId, title: null, date: want, sortOrder: rows.length } });
        }
      }
      // The festival's time zone mirrors its first session's zone (the organizer's form shows the zone per session).
      if (scalarUpdates.timezone !== undefined) {
        const firstNow = (await tx.festivalEventDate.findMany({ where: { festivalId }, orderBy: { sortOrder: "asc" } }))[0];
        if (firstNow) await tx.festivalEventDate.update({ where: { id: firstNow.id }, data: { timezone: scalarUpdates.timezone || null } });
      }
      if (scalarUpdates.fromTime !== undefined || scalarUpdates.toTime !== undefined) {
        const firstNow = (await tx.festivalEventDate.findMany({ where: { festivalId }, orderBy: { sortOrder: "asc" } }))[0];
        if (firstNow) {
          await tx.festivalEventDate.update({
            where: { id: firstNow.id },
            data: {
              ...(scalarUpdates.fromTime !== undefined ? { timingFrom: scalarUpdates.fromTime || null } : {}),
              ...(scalarUpdates.toTime !== undefined ? { timingTo: scalarUpdates.toTime || null } : {}),
            },
          });
        }
      }
    }
    if (Object.keys(derived).length > 0) {
      await tx.festival.update({ where: { id: festivalId }, data: derived });
    }

    // ---- Venues ----------------------------------------------------------------------
    // Merged by id so each venue keeps its date assignments; a venue that already has ticket slots
    // or orders can't be removed from here (the slots would be deleted with it).
    if (venues) {
      const existing = await tx.festivalVenue.findMany({ where: { festivalId }, select: { id: true, name: true } });
      await syncList(venues, existing.map((r) => r.id), {
        remove: async (ids) => {
          const inUse = await tx.festivalVenue.findMany({
            where: { id: { in: ids }, OR: [{ ticketVenueDates: { some: {} } }, { ticketOrders: { some: {} } }] },
            select: { name: true },
          });
          if (inUse.length) {
            throw new AdminConflictError(`Venue "${inUse[0].name}" is used by ticket sales and can't be removed here. Remove it from its tickets first.`);
          }
          await tx.festivalVenue.deleteMany({ where: { festivalId, id: { in: ids } } });
        },
        update: (id, v, i) => tx.festivalVenue.update({ where: { id }, data: { name: v.name, address: v.address || null, mapUrl: v.mapUrl || null, sortOrder: i } }),
        create: (v, i) => tx.festivalVenue.create({ data: { festivalId, name: v.name, address: v.address || null, mapUrl: v.mapUrl || null, assignedDates: [], sortOrder: i } }),
      }, (v) => !v.name.trim());
    }

    // ---- Simple lists (merged by id so photos / icons we don't edit here are kept) ----------
    if (organizers) {
      const existing = await tx.festivalOrganizer.findMany({ where: { festivalId }, select: { id: true } });
      await syncList(organizers, existing.map((r) => r.id), {
        remove: (ids) => tx.festivalOrganizer.deleteMany({ where: { festivalId, id: { in: ids } } }),
        update: (id, o, i) => tx.festivalOrganizer.update({ where: { id }, data: { name: o.name, designation: o.designation || null, sortOrder: i } }),
        create: (o, i) => tx.festivalOrganizer.create({ data: { festivalId, name: o.name, designation: o.designation || null, sortOrder: i } }),
      }, (o) => !o.name.trim());
    }
    if (rules) {
      const existing = await tx.festivalRule.findMany({ where: { festivalId }, select: { id: true } });
      await syncList(rules, existing.map((r) => r.id), {
        remove: (ids) => tx.festivalRule.deleteMany({ where: { festivalId, id: { in: ids } } }),
        update: (id, r, i) => tx.festivalRule.update({ where: { id }, data: { title: r.title, description: r.description || null, sortOrder: i } }),
        create: (r, i) => tx.festivalRule.create({ data: { festivalId, title: r.title, description: r.description || null, sortOrder: i } }),
      }, (r) => !r.title.trim());
    }
    if (awards) {
      const existing = await tx.festivalAward.findMany({ where: { festivalId }, select: { id: true } });
      await syncList(awards, existing.map((r) => r.id), {
        remove: (ids) => tx.festivalAward.deleteMany({ where: { festivalId, id: { in: ids } } }),
        update: (id, a, i) => tx.festivalAward.update({ where: { id }, data: { title: a.title, description: a.description || null, sortOrder: i } }),
        create: (a, i) => tx.festivalAward.create({ data: { festivalId, title: a.title, description: a.description || null, sortOrder: i } }),
      }, (a) => !a.title.trim());
    }
    if (attachments) {
      const existing = await tx.festivalAttachment.findMany({ where: { festivalId }, select: { id: true } });
      await syncList(attachments, existing.map((r) => r.id), {
        remove: (ids) => tx.festivalAttachment.deleteMany({ where: { festivalId, id: { in: ids } } }),
        update: (id, a, i) => tx.festivalAttachment.update({ where: { id }, data: { title: a.title, url: a.url, type: a.type, sortOrder: i } }),
        create: (a, i) => tx.festivalAttachment.create({ data: { festivalId, title: a.title, url: a.url, type: a.type, sortOrder: i } }),
      }, (a) => !a.title.trim() && !a.url.trim());
    }
    if (socialLinks) {
      const existing = await tx.festivalSocialLink.findMany({ where: { festivalId }, select: { id: true } });
      await syncList(socialLinks.filter((x) => x.url.trim()), existing.map((r) => r.id), {
        remove: (ids) => tx.festivalSocialLink.deleteMany({ where: { festivalId, id: { in: ids } } }),
        update: (id, x) => tx.festivalSocialLink.update({ where: { id }, data: { platform: x.platform, url: x.url } }),
        create: (x) => tx.festivalSocialLink.create({ data: { festivalId, platform: x.platform, url: x.url } }),
      });
    }

    // Dates must run in order (open <= deadlines <= final deadline <= notification <= event & voting
    // dates <= result). Checked on the saved result, only when this edit touched a date, so an unrelated
    // edit to a festival with older out-of-order dates isn't blocked. A violation rolls the whole edit back.
    const touchedDates =
      deadlines !== undefined || eventDates !== undefined ||
      [openDate, submissionCloseDate, notificationDate, resultPublishDate, eventStartDate, eventEndDate, votingStartAt, votingEndAt].some((v) => v !== undefined);
    if (touchedDates) {
      const saved = await tx.festival.findUnique({
        where: { id: festivalId },
        select: {
          openDate: true, submissionCloseDate: true, notificationDate: true, resultPublishDate: true, votingStartAt: true, votingEndAt: true,
          eventStartDate: true, eventEndDate: true,
          deadlines: { select: { title: true, date: true }, orderBy: { sortOrder: "asc" } },
          eventDates: { select: { date: true }, orderBy: { sortOrder: "asc" } },
        },
      });
      if (saved?.eventStartDate && saved.eventEndDate && saved.eventStartDate > saved.eventEndDate) {
        throw new AdminConflictError("The event cannot end before it starts.");
      }
      const problem = saved && checkFestivalDateOrder({
        openDate: saved.openDate,
        deadlines: saved.deadlines.length ? saved.deadlines : [{ date: saved.submissionCloseDate }],
        notificationDate: saved.notificationDate,
        eventDates: [saved.eventStartDate, ...saved.eventDates.map((e) => e.date), saved.eventEndDate],
        votingStart: saved.votingStartAt,
        votingEnd: saved.votingEndAt,
        resultDate: saved.resultPublishDate,
      });
      if (problem) throw new AdminConflictError(problem);
    }
  });
  } catch (err) {
    if (err instanceof AdminConflictError) {
      return NextResponse.json({ error: { code: "CONFLICT", message: err.message } }, { status: 409 });
    }
    throw err;
  }

  let venueVerification = null;
  if (venueVerificationStatus) {
    venueVerification = await prisma.festivalVenueVerification.update({
      where: { festivalId },
      data: {
        status: venueVerificationStatus,
        reviewedAt: new Date(),
        reviewedById: session!.user.id,
        reviewNote: venueVerificationNote ?? null,
      },
    });

    await createNotification(prisma, {
      userId: before.organizerId,
      source: "Super Admin",
      title: venueVerificationStatus === "approved" ? "Venue Verification Approved" : "Venue Verification Rejected",
      body: venueVerificationStatus === "approved"
        ? `${before.name}'s venue verification has been approved.`
        : venueVerificationNote
          ? `${before.name}'s venue verification was rejected: ${venueVerificationNote}`
          : `${before.name}'s venue verification was rejected. Please review and resubmit.`,
      audience: "organizer",
    });
  }

  const reqMeta = requestMeta(await headers());
  const admin = { id: session!.user.id, role: "admin" as const, name: session!.user.name, email: session!.user.email };

  if (scalarUpdates.approvalStatus && scalarUpdates.approvalStatus !== before.approvalStatus) {
    if (scalarUpdates.approvalStatus === "approved") {
      const effectiveVisibility = scalarUpdates.visibility ?? before.visibility;
      const hiddenAfterApproval = effectiveVisibility === "draft" || effectiveVisibility === "private";
      await notifyOrganizer({
        organizerId: before.organizerId,
        category: "verification_status",
        source: "Super Admin",
        title: "Festival Approved",
        // Approval alone doesn't publish: a festival still in Draft (or Private) stays hidden
        // until the organizer sets its visibility, so don't claim it is live.
        body: hiddenAfterApproval
          ? `${before.name} has been approved. It is still ${effectiveVisibility === "draft" ? "a draft" : "private"} — set its visibility to Public in Manage Festival → Publish to take it live.`
          : `${before.name} has been approved and is now live.`,
        link: "/organizer-dashboard?section=manage-festivals",
        linkLabel: "Open Manage Festival",
      });
      await logActivity(prisma, {
        action: "festival.approve",
        actor: admin,
        entityType: "Festival",
        entityId: festivalId,
        summary: `Admin approved festival "${before.name}".`,
        request: reqMeta,
      });
    } else if (scalarUpdates.approvalStatus === "rejected") {
      await notifyOrganizer({
        organizerId: before.organizerId,
        category: "verification_status",
        source: "Super Admin",
        title: "Festival Rejected",
        body: scalarUpdates.rejectionReason
          ? `${before.name} was rejected: ${scalarUpdates.rejectionReason}`
          : `${before.name} was rejected. Please review and resubmit.`,
        link: "/organizer-dashboard?section=manage-festivals",
        linkLabel: "Open Manage Festival",
      });
      await logActivity(prisma, {
        action: "festival.reject",
        actor: admin,
        entityType: "Festival",
        entityId: festivalId,
        summary: `Admin rejected festival "${before.name}".`,
        metadata: scalarUpdates.rejectionReason ? { rejectionReason: scalarUpdates.rejectionReason } : undefined,
        request: reqMeta,
      });
    }
  }

  if (scalarUpdates.suspended !== undefined && scalarUpdates.suspended !== before.suspended) {
    await createNotification(prisma, {
      userId: before.organizerId,
      source: "Super Admin",
      title: scalarUpdates.suspended ? "Festival Suspended" : "Festival Unsuspended",
      body: scalarUpdates.suspended
        ? `${before.name} has been suspended and is no longer visible to the public.`
        : `${before.name} has been unsuspended and is visible again.`,
      audience: "organizer",
    });
    await logActivity(prisma, {
      action: scalarUpdates.suspended ? "festival.suspend" : "festival.unsuspend",
      actor: admin,
      entityType: "Festival",
      entityId: festivalId,
      summary: `Admin ${scalarUpdates.suspended ? "suspended" : "unsuspended"} festival "${before.name}".`,
      request: reqMeta,
    });
  }

  // The moderation actions above (approve/reject/suspend) already log their
  // own specific action — only log the generic "update" when this PATCH
  // also touched actual festival content, so a plain suspend toggle doesn't
  // produce two log rows.
  const CONTENT_EDIT_KEYS = [
    "name", "description", "location", "language", "timezone", "isOnline", "eventMode", "eventTypes", "badge", "badgeIsManual",
    "yearsRunning", "awardsDescription", "tags", "eventCategories", "phone", "email", "address", "website", "companyName",
    "companyRegistrationNumber", "openDate", "submissionCloseDate", "notificationDate", "resultPublishDate",
    "eventStartDate", "eventEndDate", "fromTime", "toTime", "votingStartAt", "votingEndAt", "showVoting",
    "hasTickets", "currency", "showEntryFees", "creatorCouponCode", "creatorCouponDiscount", "buyerCouponCode",
    "buyerCouponDiscount", "acceptDonation", "visibility", "acceptSubmissions", "allowMultipleSubmissions",
    "requireScreenerLink", "autoConfirm", "publicResults", "dcpRequired", "trackingPrefix", "trackingSuffix", "trackingStartNumber",
    "isOnHome", "isOnSponsoredGrid", "deadlines", "eventDates", "venues", "organizers", "rules", "awards",
    "attachments", "socialLinks",
  ];
  if (body && typeof body === "object" && CONTENT_EDIT_KEYS.some((k) => k in (body as Record<string, unknown>))) {
    await logActivity(prisma, {
      action: "festival.update",
      actor: admin,
      entityType: "Festival",
      entityId: festivalId,
      summary: `Admin edited festival "${before.name}"'s details.`,
      request: reqMeta,
    });
  }

  const updated = await prisma.festival.findUnique({ where: { id: festivalId }, include: FESTIVAL_DETAIL_INCLUDE });
  return NextResponse.json({ data: venueVerification ? { ...updated, venueVerification } : updated });
}
