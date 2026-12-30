import { randomUUID } from "node:crypto";
import type { ClientSession, Db, Filter } from "mongodb";
import { lockUserInTx } from "./client";
import { MongoAppError, type BozDoc } from "./decimal";

export interface PublicViewer {
  id?: string | null;
  isAdmin?: boolean;
}

// Public catalog query mirroring src/app/api/v1/festivals/route.ts visibility rules.
export async function listPublicFestivals(
  db: Db,
  opts: { search?: string | null; limit?: number; offset?: number } = {},
) {
  const limit = Math.min(100, Math.max(1, opts.limit ?? 24));
  const offset = Math.max(0, opts.offset ?? 0);
  const query: Filter<BozDoc> = {
    visibility: "public",
    approvalStatus: "approved",
    suspended: { $ne: true },
  };
  const q = opts.search?.trim();
  if (q) {
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = [
      { name: { $regex: safe, $options: "i" } },
      { slug: { $regex: safe, $options: "i" } },
    ];
  }
  const [items, total] = await Promise.all([
    db.collection<BozDoc>("festival")
      .find(query, {
        projection: {
          _id: 1,
          id: 1,
          slug: 1,
          name: 1,
          logo: 1,
          coverImage: 1,
          currency: 1,
          eventStartDate: 1,
          eventEndDate: 1,
          submissionCloseDate: 1,
          tags: 1,
          eventTypes: 1,
          createdAt: 1,
        },
      })
      .sort({ createdAt: -1 })
      .skip(offset)
      .limit(limit)
      .toArray(),
    db.collection<BozDoc>("festival").countDocuments(query),
  ]);
  return { items, total, limit, offset };
}

// Mirrors canViewProjectListing() publication and creator-status boundaries.
export async function getVisibleProjectBySlug(db: Db, slug: string, viewer?: PublicViewer) {
  const project = await db.collection<BozDoc>("project").findOne({ slug });
  if (!project) return null;
  const isOwner = Boolean(viewer?.id && project.creatorId === viewer.id);
  const isAdmin = Boolean(viewer?.isAdmin);
  if (isOwner || isAdmin) return project;

  if (project.visibility !== "public" || project.suspended === true) return null;
  const creator = await db.collection<BozDoc>("user").findOne(
    { _id: String(project.creatorId) },
    { projection: { suspended: 1, deletionScheduledAt: 1 } },
  );
  if (!creator || creator.suspended === true || creator.deletionScheduledAt) return null;
  return project;
}

// Atomic MongoDB port of Batch 77 BOZ-51 festival publish quota lock.
export async function publishFestivalInTx(
  db: Db,
  session: ClientSession,
  input: { organizerId: string; festivalId: string; maxFestivals: number },
) {
  await lockUserInTx(db, session, input.organizerId);
  const festival = await db.collection<BozDoc>("festival").findOne(
    { _id: input.festivalId, organizerId: input.organizerId },
    { session },
  );
  if (!festival) {
    throw new MongoAppError(404, "NOT_FOUND", "Festival not found.");
  }
  if (festival.publishedAt) {
    return { alreadyPublished: true, festival };
  }
  if (input.maxFestivals > 0) {
    const publishedCount = await db.collection<BozDoc>("festival").countDocuments(
      { organizerId: input.organizerId, publishedAt: { $ne: null } },
      { session },
    );
    if (publishedCount >= input.maxFestivals) {
      throw new MongoAppError(
        403,
        "FESTIVAL_LIMIT_REACHED",
        `Your current plan allows up to ${input.maxFestivals} published festival(s).`,
      );
    }
  }
  const now = new Date();
  const updated = await db.collection<BozDoc>("festival").findOneAndUpdate(
    { _id: input.festivalId, organizerId: input.organizerId, publishedAt: null },
    { $set: { publishedAt: now, visibility: "public", updatedAt: now } },
    { session, returnDocument: "after" },
  );
  if (!updated) {
    throw new MongoAppError(409, "CONFLICT", "Festival publish status changed concurrently.");
  }
  return { alreadyPublished: false, festival: updated };
}

// Judge scoring gate verifying active assignment, status lock, and permissions.
export async function submitJudgeScoreInTx(
  db: Db,
  session: ClientSession,
  input: { judgeUserId: string; submissionId: string; score: number; selectionStatus?: string | null },
) {
  if (!Number.isInteger(input.score) || input.score < 0 || input.score > 100) {
    throw new MongoAppError(400, "INVALID_SCORE", "Score must be an integer between 0 and 100.");
  }
  const submission = await db.collection<BozDoc>("submission").findOne({ _id: input.submissionId }, { session });
  if (!submission) throw new MongoAppError(404, "NOT_FOUND", "Submission not found.");
  if (submission.submissionStatus === "Withdrawn" || submission.submissionStatus === "Disqualified") {
    throw new MongoAppError(409, "SUBMISSION_LOCKED", "This submission can no longer be scored.");
  }
  if (!submission.judgeId) {
    throw new MongoAppError(403, "FORBIDDEN", "You are not assigned to this submission.");
  }
  const judge = await db.collection<BozDoc>("judge").findOne(
    { _id: String(submission.judgeId), userId: input.judgeUserId, isActive: { $ne: false } },
    { session },
  );
  if (!judge) {
    throw new MongoAppError(403, "FORBIDDEN", "Active judge assignment required.");
  }
  if (input.selectionStatus && !judge.canChangeSelectionStatus) {
    throw new MongoAppError(403, "FORBIDDEN", "Judge role cannot change selection status.");
  }
  const set: Record<string, unknown> = { score: input.score, updatedAt: new Date() };
  if (input.selectionStatus) set.selectionStatus = input.selectionStatus;
  return db.collection<BozDoc>("submission").findOneAndUpdate(
    { _id: input.submissionId, submissionStatus: { $nin: ["Withdrawn", "Disqualified"] } },
    { $set: set },
    { session, returnDocument: "after" },
  );
}

export async function createNotificationMongo(
  db: Db,
  input: {
    userId: string;
    source: string;
    title: string;
    body: string;
    audience?: "creator" | "organizer" | null;
    link?: string | null;
    senderId?: string | null;
  },
  session?: ClientSession,
) {
  const id = randomUUID();
  const doc = {
    _id: id,
    id,
    userId: input.userId,
    senderId: input.senderId ?? null,
    source: input.source,
    title: input.title,
    body: input.body,
    link: input.link ?? null,
    read: false,
    audience: input.audience ?? null,
    createdAt: new Date(),
  };
  await db.collection<BozDoc>("notification").insertOne(doc, { session });
  return doc;
}

// Strict dashboard inbox isolation matching schema comment on Notification.audience.
export async function listNotificationsMongo(
  db: Db,
  userId: string,
  audience: "creator" | "organizer",
  limit = 50,
) {
  return db.collection<BozDoc>("notification")
    .find({
      userId,
      $or: [{ audience }, { audience: null }],
    })
    .sort({ createdAt: -1 })
    .limit(Math.min(100, Math.max(1, limit)))
    .toArray();
}

export async function markNotificationReadMongo(db: Db, userId: string, notificationId: string) {
  const res = await db.collection<BozDoc>("notification").updateOne(
    { _id: notificationId, userId },
    { $set: { read: true } },
  );
  return res.matchedCount === 1;
}

async function nextSequence(db: Db, name: string, session?: ClientSession): Promise<number> {
  const row = await db.collection<BozDoc>("_boz_sequences").findOneAndUpdate(
    { _id: name },
    { $inc: { value: 1 } },
    { session, upsert: true, returnDocument: "after" },
  );
  return Number(row?.value ?? 1);
}

export async function createSupportTicketMongo(
  db: Db,
  input: {
    requesterId: string;
    subject: string;
    category: string;
    submitterType: "creator" | "organizer" | "buyer" | "judge";
    priority?: "Low" | "Medium" | "High" | "Urgent";
  },
  session?: ClientSession,
) {
  const seq = await nextSequence(db, "support_ticket_seq", session);
  const id = randomUUID();
  const now = new Date();
  const doc = {
    _id: id,
    id,
    seq,
    requesterId: input.requesterId,
    subject: input.subject.trim(),
    category: input.category,
    priority: input.priority ?? "Medium",
    status: "Raised",
    submitterType: input.submitterType,
    unreadForRequester: false,
    unreadForAdmin: true,
    createdAt: now,
    updatedAt: now,
  };
  await db.collection<BozDoc>("support_ticket").insertOne(doc, { session });
  return doc;
}

export async function listSupportTicketsForRole(
  db: Db,
  opts: { requesterId?: string; isAdmin?: boolean; limit?: number },
) {
  if (!opts.isAdmin && !opts.requesterId) {
    throw new MongoAppError(401, "UNAUTHENTICATED", "Sign in to view support tickets.");
  }
  const query: Filter<BozDoc> = opts.isAdmin ? {} : { requesterId: opts.requesterId! };
  return db.collection<BozDoc>("support_ticket")
    .find(query)
    .sort({ createdAt: -1 })
    .limit(Math.min(100, Math.max(1, opts.limit ?? 50)))
    .toArray();
}

export async function getActiveScreeningPlaylist(db: Db, playlistId: string) {
  const playlist = await db.collection<BozDoc>("screening_playlist").findOne({ _id: playlistId });
  if (!playlist) throw new MongoAppError(404, "NOT_FOUND", "Screening playlist not found.");
  if (playlist.status === "suspended") {
    throw new MongoAppError(403, "PLAYLIST_SUSPENDED", "This screening playlist has been suspended.");
  }
  const items = await db.collection<BozDoc>("screening_playlist_item")
    .find({ playlistId })
    .sort({ sortOrder: 1 })
    .toArray();
  return { playlist, items };
}

export async function listPublicReviewsForFestival(db: Db, festivalId: string, limit = 50) {
  return db.collection<BozDoc>("review")
    .find({ festivalId, visibility: "public" })
    .sort({ createdAt: -1 })
    .limit(Math.min(100, Math.max(1, limit)))
    .toArray();
}

// MongoDB port of Batch 77 BOZ-33 orphaned pending video reservation cleanup.
export async function sweepOrphanedPendingVideoAssets(db: Db, olderThanMs = 15 * 60_000) {
  const cutoff = new Date(Date.now() - olderThanMs);
  const res = await db.collection<BozDoc>("video_asset").deleteMany({
    purpose: "project-pending",
    createdAt: { $lt: cutoff },
  });
  return res.deletedCount;
}
