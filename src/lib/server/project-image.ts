import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import sharp from "sharp";
import { getCreatorStorageQuota, incrementCreatorStorageUsed } from "./creator-storage";
import { anonymousUploadAllowed, hashToken } from "./video-assets";
import { removeProjectImage, writeProjectImage } from "./project-storage";
import { projectImageId } from "@/lib/project-media-link";
import { auth, prisma } from "@/lib/auth";
import { imageMaxMB } from "@/lib/image-upload";
import { deleteLocalMedia, LocalMediaError } from "@/lib/local-media";

// A project image URL may be visible to anyone. Bind cleanup to its creator
// workspace or the separate random receipt issued for this anonymous upload.
async function ownershipTag(id: string, creatorId?: string, claimToken?: string) {
  const identity = creatorId ? ["creator", creatorId] : ["quick", claimToken];
  return createHmac("sha256", (await auth.$context).secret)
    .update(JSON.stringify(["project-image", id, ...identity])).digest("hex");
}

export async function saveProjectImage(dataUrl: string, creatorId?: string, ip: string | null = null) {
  const limit = imageMaxMB() * 1024 * 1024;
  const payload = /^data:image\/[a-z0-9.+-]+;base64,/i.exec(dataUrl);
  if (!payload || dataUrl.length - payload[0].length > 4 * Math.ceil(limit / 3)) {
    throw new LocalMediaError("Choose a supported image within the upload limit.");
  }
  const bytes = Buffer.from(dataUrl.slice(payload[0].length), "base64");
  if (!bytes.length || bytes.length > limit) throw new LocalMediaError("Image exceeds the upload limit.");
  // Decode the bytes and strip metadata. Never serve active markup from a
  // project upload, even if the browser labels it as a raster image.
  const encoded = await sharp(bytes, { limitInputPixels: 40_000_000, animated: true })
    .rotate().webp({ quality: 90 }).toBuffer().catch(() => null);
  if (!encoded) throw new LocalMediaError("Choose a valid image.");
  if (encoded.length > limit) throw new LocalMediaError("Image exceeds the upload limit.");
  const sizeMB = encoded.length / (1024 * 1024);
  if (creatorId) {
    const quota = await getCreatorStorageQuota(creatorId);
    if (!quota.unlimited && sizeMB > quota.remainingMB) throw new LocalMediaError("Storage limit reached.");
  } else if (!(await anonymousUploadAllowed(ip))) {
    throw new LocalMediaError("Too many uploads. Please try again later.");
  }
  const claimToken = creatorId ? undefined : randomUUID();
  const id = await writeProjectImage(encoded).catch(() => {
    throw new LocalMediaError("Project storage unavailable. Please try again later.");
  });
  try {
    await prisma.$transaction(async tx => {
      await tx.videoAsset.create({ data: {
        id, ownerUserId: creatorId, purpose: creatorId ? "project-image" : "quick-image", sizeMB,
        claimTokenHash: claimToken ? hashToken(claimToken) : null, createdIp: ip,
      } });
      if (creatorId) await incrementCreatorStorageUsed(creatorId, sizeMB, tx);
    });
  } catch (error) {
    await removeProjectImage(id).catch(() => {});
    throw error;
  }
  return { link: "/api/v1/project-images/" + id + ".webp", claimToken, sizeMB };
}

export async function deletePrivateImage(id: string, creatorId?: string, token?: string) {
  if (!creatorId && !token) return;
  const where = creatorId ? { id, ownerUserId: creatorId, purpose: "project-image" }
    : { id, ownerUserId: null, purpose: "quick-image", claimTokenHash: hashToken(token!) };
  if (creatorId && await prisma.project.findFirst({
    where: { creatorId, OR: [{ mainProjectUrl: { contains: id } }, { trailerUrl: { contains: id } }] },
    select: { id: true },
  })) return;
  // Reserve before network I/O. Quick-project claims use the same conditional update.
  const reservation = { id, purpose: "image-removing" };
  const lock = await prisma.videoAsset.updateMany({ where, data: { purpose: reservation.purpose } });
  if (!lock.count) return;
  try {
    await removeProjectImage(id);
  } catch {
    await prisma.videoAsset.updateMany({ where: reservation, data: { purpose: where.purpose } });
    return;
  }
  await prisma.videoAsset.deleteMany({ where: reservation });
}

export async function deleteProjectImage(link: string, creatorId?: string, claimToken?: string) {
  const image = projectImageId(link);
  if (image) return deletePrivateImage(image, creatorId, claimToken);
  const match = /^\/uploads\/projects\/([a-f0-9-]{36})-([a-f0-9]{64})\.webp$/.exec(link);
  if (!match || (!creatorId && !claimToken)) return;
  const expected = await ownershipTag(match[1], creatorId, claimToken);
  if (timingSafeEqual(Buffer.from(match[2]), Buffer.from(expected))) await deleteLocalMedia(link);
}
