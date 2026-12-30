import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

// Serves one uploaded promo asset for a marketing booking as a real image
// response (decoded from its stored data URL), so the review queue can open it
// in a new tab without shipping every booking's multi-MB data URLs in the list.
export async function GET(req: Request, { params }: { params: Promise<{ id: string; assetId: string }> }) {
  const { error } = await requireChannelPermission("marketing-requests", "view");
  if (error) return error;

  const { id, assetId } = await params;
  const download = new URL(req.url).searchParams.get("download") === "1";
  const asset = await prisma.marketingBookingAsset.findUnique({ where: { id: assetId } });
  if (!asset || asset.bookingId !== id) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Asset not found." } }, { status: 404 });
  }

  const comma = asset.url.indexOf(",");
  if (!asset.url.startsWith("data:") || comma === -1) {
    return NextResponse.json({ error: { code: "BAD_ASSET", message: "Stored asset is not a data URL." } }, { status: 422 });
  }
  const meta = asset.url.slice(5, comma); // e.g. "image/png;base64"
  const payload = asset.url.slice(comma + 1);
  const isBase64 = meta.endsWith(";base64");
  const contentType = (isBase64 ? meta.slice(0, -7) : meta) || "application/octet-stream";
  const body = isBase64 ? Buffer.from(payload, "base64") : Buffer.from(decodeURIComponent(payload), "utf-8");

  const safeName = asset.filename.replace(/["\\\r\n]/g, "");
  return new NextResponse(body, {
    headers: {
      "Content-Type": contentType || "application/octet-stream",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${safeName}"`,
      "Cache-Control": "private, max-age=300",
    },
  });
}
