import { projectImageId } from "@/lib/project-media-link";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { BunnyUploadError, signBunnyEmbed } from "@/lib/bunny";
import { isBunnyUrl } from "@/lib/bunny-shared";
import { deleteOwnedVideo, getOwnedVideo, reserveAndIssueProjectVideoUpload, StorageQuotaExceededError } from "@/lib/server/video-assets";
import { saveProjectImage, deleteProjectImage } from "@/lib/server/project-image";
import { isLocalMediaUrl, LocalMediaError } from "@/lib/local-media";

// Backs both the "Add Project" upload tab and the "Manage Project" edit
// form's trailer/main-video file uploads. An image (png/jpg/webp/…) arrives
// inline and is stored privately. A video never touches this server: the
// caller sends its size, gets back a signed ticket, and uploads direct to
// Bunny (see src/lib/uploadVideo.ts).
const MAX_VIDEO_MB = 2048;

const bodySchema = z.union([
  z.object({
    title: z.string().min(1).max(200),
    videoData: z.string().regex(/^data:image\//, "Expected an image file."),
  }),
  z.object({
    title: z.string().min(1).max(200),
    sizeBytes: z.number().int().positive(),
  }),
]);

export async function POST(req: Request) {
  const { creatorId, error } = await requireCreatorAccess("projects", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;

  if ("videoData" in b) {
    try {
      const data = await saveProjectImage(b.videoData, creatorId!);
      return NextResponse.json({ data }, { status: 201, headers: { "Cache-Control": "no-store" } });
    } catch (err) {
      if (err instanceof LocalMediaError) {
        return NextResponse.json({ error: { code: "UPLOAD_FAILED", message: err.message } }, { status: 400 });
      }
      throw err;
    }
  }

  const sizeMB = b.sizeBytes / (1024 * 1024);
  if (sizeMB > MAX_VIDEO_MB) {
    return NextResponse.json(
      { error: { code: "UPLOAD_FAILED", message: `Video must be under ${MAX_VIDEO_MB}MB.` } },
      { status: 400 },
    );
  }

  let ticket;
  try {
    ticket = await reserveAndIssueProjectVideoUpload({ title: b.title, ownerUserId: creatorId!, sizeBytes: b.sizeBytes });
  } catch (err) {
    if (err instanceof StorageQuotaExceededError) {
      return NextResponse.json(
        { error: { code: "STORAGE_LIMIT_EXCEEDED", message: err.message } },
        { status: 409 },
      );
    }
    if (err instanceof BunnyUploadError) {
      console.error("Creator video upload failed");
      return NextResponse.json({ error: { code: "UPLOAD_FAILED", message: "Couldn't start that upload. Please try again." } }, { status: 502 });
    }
    throw err;
  }

  return NextResponse.json(
    { data: { link: ticket.link, sizeMB: Math.round(sizeMB * 100) / 100, ticket } },
    { status: 201 },
  );
}

// Signed player URL for previewing one of the creator's own uploads.
export async function GET(req: Request) {
  const { creatorId, error } = await requireCreatorAccess("projects", "manage");
  if (error) return error;

  const link = new URL(req.url).searchParams.get("link");
  if (!link || !isBunnyUrl(link) || !(await getOwnedVideo(link, creatorId!))) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Video not found." } }, { status: 404 });
  }
  return NextResponse.json({ data: { embedUrl: signBunnyEmbed(link) } });
}

const deleteSchema = z.object({ link: z.string().min(1) });

export async function DELETE(req: Request) {
  const { creatorId, error } = await requireCreatorAccess("projects", "manage");
  if (error) return error;

  const parsed = deleteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Missing link." } }, { status: 400 });
  }
  const { link } = parsed.data;

  if (projectImageId(link) || isLocalMediaUrl(link)) {
    await deleteProjectImage(link, creatorId!);
  } else {
    await deleteOwnedVideo(link, creatorId!);
  }
  return NextResponse.json({ data: { ok: true } });
}
