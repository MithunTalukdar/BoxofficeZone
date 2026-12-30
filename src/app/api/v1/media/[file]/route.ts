import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { MEDIA_CACHE_DIR, MEDIA_CONTENT_TYPE_BY_EXT } from "@/lib/media-externalize";

// Serves the content-addressed files written by `externalizeMedia`. The name
// is the sha1 of the content, so the response is immutable.
const FILE_RE = /^[a-f0-9]{40}\.(png|jpg|webp|gif|avif|svg|pdf)$/;

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const match = FILE_RE.exec(file);
  if (!match) return new NextResponse(null, { status: 404 });

  try {
    const buffer = await readFile(path.join(MEDIA_CACHE_DIR, file));
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": MEDIA_CONTENT_TYPE_BY_EXT[match[1]],
        "Content-Length": String(buffer.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        // Uploaded SVGs must never run script if opened directly.
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
