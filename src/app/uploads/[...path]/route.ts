import { NextResponse } from "next/server";
import { stat, readFile } from "fs/promises";
import path from "path";

// This build of Next.js snapshots the `public/` directory listing once at
// server boot and serves matches from that snapshot directly — a file
// written to `public/uploads/**` (e.g. an admin image upload) after boot
// isn't in the snapshot, so it 404s instead of falling through to a route.
// This app route is the fallback: it only ever gets hit for an /uploads/*
// request the boot-time snapshot missed (a snapshotted file is served by
// the fast static path before routing reaches here), and serves the file
// straight off disk so newly uploaded media works without a server restart.
const UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");

const CONTENT_TYPE_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".bmp": "image/bmp",
  ".svg": "image/svg+xml",
  ".tif": "image/tiff",
  ".tiff": "image/tiff",
  ".heic": "image/heic",
  ".heif": "image/heif",
};

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;

  // Reject traversal outside UPLOAD_ROOT (".." segments, absolute paths, etc.)
  const resolved = path.resolve(UPLOAD_ROOT, ...segments);
  if (resolved !== UPLOAD_ROOT && !resolved.startsWith(UPLOAD_ROOT + path.sep)) {
    return new NextResponse(null, { status: 400 });
  }

  const contentType = CONTENT_TYPE_BY_EXT[path.extname(resolved).toLowerCase()];
  if (!contentType) {
    return new NextResponse(null, { status: 404 });
  }

  try {
    const stats = await stat(resolved);
    if (!stats.isFile()) return new NextResponse(null, { status: 404 });
    const buffer = await readFile(resolved);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(stats.size),
        "Cache-Control": "public, max-age=0, must-revalidate",
        "X-Content-Type-Options": "nosniff",
        // Uploaded SVGs must never run script if opened directly.
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
