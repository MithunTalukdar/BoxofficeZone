import { NextResponse } from "next/server";
import { z } from "zod";
import sharp from "sharp";
import { requireChannelPermission } from "@/lib/admin-auth";
import { imageMaxBytes, imageTooLargeMessage } from "@/lib/image-upload";

const RASTER_TYPES = new Set(["image/png", "image/jpeg", "image/jpg"]);

const bodySchema = z.object({
  // A full "data:<mime>;base64,<data>" URI as produced by FileReader.readAsDataURL.
  dataUrl: z.string().trim().min(1),
});

// PNG/JPG uploads get converted to webp for a lighter marquee; SVG uploads
// pass straight through since they're already vector and tiny.
export async function POST(req: Request) {
  const { error } = await requireChannelPermission("brand-logos", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }

  const match = /^data:([^;]+);base64,(.+)$/.exec(parsed.data.dataUrl);
  if (!match) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Expected a base64 data URL." } }, { status: 400 });
  }
  const [, mimeType, base64] = match;
  const buffer = Buffer.from(base64, "base64");
  if (buffer.byteLength > imageMaxBytes()) {
    return NextResponse.json({ error: { code: "TOO_LARGE", message: imageTooLargeMessage() } }, { status: 400 });
  }

  if (mimeType === "image/svg+xml") {
    return NextResponse.json({ data: { dataUrl: parsed.data.dataUrl } });
  }

  if (!RASTER_TYPES.has(mimeType)) {
    return NextResponse.json({ error: { code: "UNSUPPORTED_TYPE", message: "Please upload a PNG, JPG, or SVG image." } }, { status: 400 });
  }

  try {
    const webp = await sharp(buffer).webp({ quality: 85 }).toBuffer();
    return NextResponse.json({ data: { dataUrl: `data:image/webp;base64,${webp.toString("base64")}` } });
  } catch (err) {
    console.error("Brand logo image conversion failed:", err);
    return NextResponse.json({ error: { code: "CONVERT_FAILED", message: "Couldn't process that image. Please try another file." } }, { status: 500 });
  }
}
