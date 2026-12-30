import { projectImageId } from "@/lib/project-media-link";
import { NextResponse } from "next/server";
import { z } from "zod";
import { BunnyUploadError } from "@/lib/bunny";
import { deleteClaimableVideo, issueAnonymousVideoUpload } from "@/lib/server/video-assets";
import { saveProjectImage, deleteProjectImage } from "@/lib/server/project-image";
import { isLocalMediaUrl, LocalMediaError } from "@/lib/local-media";

// Backs the "Add Your Project" no-login flow's file-upload option — anyone
// can hit this, so size is capped tighter than the authenticated creator
// routes and video uploads are rate limited. An image is stored on local
// disk; a video goes direct to Bunny on a signed ticket, and the claim token
// returned with it is the caller's only proof that the upload is theirs.
const MAX_VIDEO_MB = 500;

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
      const data = await saveProjectImage(b.videoData, undefined, req.headers.get("cf-connecting-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null);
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

  let issued;
  try {
    // The site sits behind Cloudflare, so x-forwarded-for only ever holds
    // Cloudflare's own address — a limit keyed on that would be shared by
    // every visitor routed through the same edge server.
    const ip = req.headers.get("cf-connecting-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
    issued = await issueAnonymousVideoUpload({ title: b.title, sizeBytes: b.sizeBytes, ip });
  } catch (err) {
    if (err instanceof BunnyUploadError) {
      console.error("Quick-project video upload failed");
      return NextResponse.json({ error: { code: "UPLOAD_FAILED", message: "Couldn't start that upload. Please try again." } }, { status: 502 });
    }
    throw err;
  }
  if (!issued) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many uploads right now. Please try again later." } },
      { status: 429 },
    );
  }

  return NextResponse.json(
    { data: { link: issued.ticket.link, claimToken: issued.claimToken, ticket: issued.ticket } },
    { status: 201 },
  );
}

const deleteSchema = z.object({ link: z.string().min(1), claimToken: z.string().optional() });

export async function DELETE(req: Request) {
  const parsed = deleteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Missing link." } }, { status: 400 });
  }

  if (projectImageId(parsed.data.link) || isLocalMediaUrl(parsed.data.link)) {
    await deleteProjectImage(parsed.data.link, undefined, parsed.data.claimToken);
  } else {
    await deleteClaimableVideo(parsed.data.link, parsed.data.claimToken);
  }
  return NextResponse.json({ data: { ok: true } });
}
