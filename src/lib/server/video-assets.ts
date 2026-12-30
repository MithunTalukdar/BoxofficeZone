import { projectImageId } from "@/lib/project-media-link";
import { imageSigner } from "./image-grant";
import type { Prisma } from "@/generated/prisma/client";
import { createHash, randomBytes, randomUUID } from "crypto";
import { prisma } from "@/lib/auth";
import { getCreatorStorageQuota, incrementCreatorStorageUsed, refundCreatorStorageUsed } from "./creator-storage";
import { getBunnyVideoState, removeBunnyVideo, createBunnyUpload, deleteBunnyVideo, signBunnyEmbed, EMBED_TTL_SEC } from "@/lib/bunny";
import { bunnyIdFromUrl, isBunnyUrl } from "@/lib/bunny-shared";

// Bunny has no concept of our users, so VideoAsset records who each uploaded
// video belongs to. Nothing is deleted or signed for playback on the strength
// of a URL alone — a pasted link to someone else's video must not be able to
// remove it or play it from another project's page.

// The no-login upload can be reached by anyone and every byte is billed.
const ANON_UPLOADS_PER_IP_PER_HOUR = 5;
const ANON_UPLOADS_GLOBAL_PER_HOUR = 50;

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export class StorageQuotaExceededError extends Error {
  remainingMB: number;
  constructor(remainingMB: number) {
    super(`This upload would exceed your storage quota — only ${(remainingMB / 1024).toFixed(2)} GB remaining.`);
    this.remainingMB = remainingMB;
  }
}

/**
 * Reserves creator storage quota atomically inside a locked transaction BEFORE
 * contacting Bunny so concurrent uploads cannot exceed the plan quota, then
 * swaps the temporary placeholder for the real VideoAsset (or rolls back the
 * reservation cleanly if Bunny fails).
 */
export async function reserveAndIssueProjectVideoUpload(params: {
  title: string;
  ownerUserId: string;
  sizeBytes: number;
}) {
  const sizeMB = params.sizeBytes / (1024 * 1024);
  const reservationId = `pending-${randomUUID()}`;

  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${params.ownerUserId} FOR UPDATE`;
    const quota = await getCreatorStorageQuota(params.ownerUserId, tx);
    if (!quota.unlimited && sizeMB > quota.remainingMB) {
      throw new StorageQuotaExceededError(quota.remainingMB);
    }
    await tx.videoAsset.create({
      data: { id: reservationId, ownerUserId: params.ownerUserId, purpose: "project-pending", sizeMB },
    });
    await incrementCreatorStorageUsed(params.ownerUserId, sizeMB, tx);
  });

  const releaseReservation = async () => {
    await prisma.$transaction(async (tx) => {
      const removed = await tx.videoAsset.deleteMany({
        where: { id: reservationId, ownerUserId: params.ownerUserId, purpose: "project-pending" },
      });
      if (removed.count) await refundCreatorStorageUsed(params.ownerUserId, sizeMB, tx);
    });
  };

  let ticket;
  try {
    ticket = await createBunnyUpload(params.title, params.sizeBytes);
  } catch (error) {
    await releaseReservation();
    throw error;
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.videoAsset.deleteMany({
        where: { id: reservationId, ownerUserId: params.ownerUserId, purpose: "project-pending" },
      });
      await tx.videoAsset.create({
        data: { id: ticket.videoId, ownerUserId: params.ownerUserId, purpose: "project", sizeMB },
      });
    });
  } catch (error) {
    await deleteBunnyVideo(ticket.videoId);
    await releaseReservation();
    throw error;
  }

  return ticket;
}

export async function issueVideoUpload(params: {
  title: string;
  ownerUserId: string;
  purpose: "project" | "screening";
  sizeBytes: number;
}) {
  const ticket = await createBunnyUpload(params.title, params.sizeBytes);
  const sizeMB = params.sizeBytes / (1024 * 1024);
  try {
    await prisma.$transaction(async tx => {
      await tx.videoAsset.create({ data: {
        id: ticket.videoId, ownerUserId: params.ownerUserId, purpose: params.purpose, sizeMB,
      } });
      if (params.purpose === "project") await incrementCreatorStorageUsed(params.ownerUserId, sizeMB, tx);
    });
  } catch (error) {
    await deleteBunnyVideo(ticket.videoId);
    throw error;
  }
  return ticket;
}

export async function anonymousUploadAllowed(ip: string | null) {
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const [fromIp, overall] = await Promise.all([
    ip ? prisma.videoAsset.count({ where: { purpose: { in: ["quick", "quick-image"] }, createdIp: ip, createdAt: { gte: since } } }) : 0,
    prisma.videoAsset.count({ where: { purpose: { in: ["quick", "quick-image"] }, createdAt: { gte: since } } }),
  ]);
  return fromIp < ANON_UPLOADS_PER_IP_PER_HOUR && overall < ANON_UPLOADS_GLOBAL_PER_HOUR;
}

/** No account yet: the browser gets a claim token proving the upload is its own. */
export async function issueAnonymousVideoUpload(params: { title: string; sizeBytes: number; ip: string | null }) {
  if (!(await anonymousUploadAllowed(params.ip))) return null;
  const ticket = await createBunnyUpload(params.title, params.sizeBytes);
  const claimToken = randomBytes(24).toString("base64url");
  try {
    await prisma.videoAsset.create({
      data: {
        id: ticket.videoId,
        purpose: "quick",
        sizeMB: params.sizeBytes / (1024 * 1024),
        createdIp: params.ip,
        claimTokenHash: hashToken(claimToken),
      },
    });
  } catch (error) {
    await deleteBunnyVideo(ticket.videoId);
    throw error;
  }
  return { ticket, claimToken };
}

async function findClaimable(link: string, claimToken: string | undefined) {
  const image = projectImageId(link);
  const id = image ?? bunnyIdFromUrl(link);
  if (!id || !claimToken) return null;
  const asset = await prisma.videoAsset.findUnique({ where: { id } });
  return asset && asset.purpose === (image ? "quick-image" : "quick") && !asset.ownerUserId && asset.claimTokenHash === hashToken(claimToken) ? asset : null;
}

export async function canClaimVideo(link: string, claimToken: string | undefined) {
  return !!(await findClaimable(link, claimToken));
}

/** Hands an anonymous upload to the account created for it. */
export async function claimVideo(tx: Prisma.TransactionClient, link: string, claimToken: string | undefined, userId: string) {
  const image = projectImageId(link);
  const id = image ?? bunnyIdFromUrl(link);
  if (!id || !claimToken) throw new Error("Media claim unavailable");
  const result = await tx.videoAsset.updateMany({
    where: { id, ownerUserId: null, purpose: image ? "quick-image" : "quick", claimTokenHash: hashToken(claimToken) },
    data: { ownerUserId: userId, purpose: image ? "project-image" : "project", claimTokenHash: null },
  });
  if (!result.count) throw new Error("Media claim unavailable");
  const { sizeMB } = await tx.videoAsset.findUniqueOrThrow({ where: { id }, select: { sizeMB: true } });
  await incrementCreatorStorageUsed(userId, sizeMB, tx);
  return sizeMB;
}

export async function getOwnedVideo(link: string, ownerUserId: string) {
  const image = projectImageId(link);
  const id = image ?? bunnyIdFromUrl(link);
  if (!id) return null;
  return prisma.videoAsset.findFirst({ where: { id, ownerUserId, purpose: image ? "project-image" : "project" } });
}

// A saved file may still be used as a trailer or screener in another project.
// Remove only an unreferenced project upload. Leave the row on provider failure.
export async function deleteOwnedVideo(link: string, ownerUserId: string) {
  const asset = await getOwnedVideo(link, ownerUserId);
  if (!asset) return;
  const referenced = await prisma.project.findFirst({
    where: { creatorId: ownerUserId, OR: [
      { trailerUrl: { contains: asset.id } }, { mainProjectUrl: { contains: asset.id } },
    ] },
    select: { id: true },
  });
  if (referenced) return;
  const state = await getBunnyVideoState(asset.id);
  if (state === "unknown" || !(await removeBunnyVideo(asset.id))) return;
  await prisma.$transaction(async tx => {
    const removed = await tx.videoAsset.deleteMany({ where: { id: asset.id, ownerUserId, purpose: "project" } });
    if (removed.count && (state === "empty" || state === "failed")) {
      await refundCreatorStorageUsed(ownerUserId, asset.sizeMB, tx);
    }
  });
}

export async function deleteClaimableVideo(link: string, claimToken: string | undefined) {
  const asset = await findClaimable(link, claimToken);
  if (!asset) return false;
  const result = await prisma.videoAsset.deleteMany({
    where: { id: asset.id, ownerUserId: null, purpose: "quick", claimTokenHash: asset.claimTokenHash },
  });
  if (!result.count) return false;
  await deleteBunnyVideo(asset.id);
  return true;
}

/** Admin removal — moderation isn't limited to the owner. */
export async function deleteAnyVideo(link: string) {
  await deleteBunnyVideo(link);
  const id = bunnyIdFromUrl(link) ?? link;
  await prisma.videoAsset.deleteMany({ where: { id } }).catch(() => {});
}

/**
 * Prepares signing for a batch of stored links in one query. Non-Bunny links
 * (pasted YouTube/Vimeo/Drive URLs) pass through unchanged; a Bunny link that
 * doesn't belong to `ownerUserId` comes back empty.
 */
export async function ownedVideoSigner(links: (string | null | undefined)[], ttlSec: number = EMBED_TTL_SEC) {
  const images = links.map(projectImageId).filter((id): id is string => !!id);
  const signImage = images.length ? await imageSigner(ttlSec) : null;
  const imageOwners = new Map(images.length ? (await prisma.videoAsset.findMany({
    where: { id: { in: images }, purpose: "project-image" }, select: { id: true, ownerUserId: true },
  })).map(a => [a.id, a.ownerUserId] as const) : []);
  const ids = links.filter(isBunnyUrl).map((l) => bunnyIdFromUrl(l)!);
  const assets = ids.length
    ? await prisma.videoAsset.findMany({ where: { id: { in: ids }, purpose: "project" }, select: { id: true, ownerUserId: true } })
    : [];
  const owners = new Map(assets.map((a) => [a.id, a.ownerUserId]));

  return (link: string | null | undefined, ownerUserId: string): string => {
    if (!link) return "";
    const image = projectImageId(link);
    if (image) return signImage && imageOwners.get(image) === ownerUserId ? signImage(link.split("?")[0], ownerUserId) : "";
    if (!isBunnyUrl(link)) return link;
    const id = bunnyIdFromUrl(link)!;
    return owners.get(id) === ownerUserId ? signBunnyEmbed(id, ttlSec) : "";
  };
}
