import { requireCreatorAccess } from "@/lib/creator-auth";
import { prisma } from "@/lib/auth";
import { readProjectImage } from "@/lib/server/project-storage";
import { validImageGrant } from "@/lib/server/image-grant";
import { projectImageId } from "@/lib/project-media-link";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = projectImageId(url.pathname);
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin", "Referrer-Policy": "no-referrer" };
  const unavailable = () => new Response(null, { status: 404, headers });
  if (!id) return unavailable();
  const asset = await prisma.videoAsset.findFirst({
    where: { id, purpose: "project-image" }, select: { ownerUserId: true },
  });
  if (!asset?.ownerUserId) return unavailable();
  if (!await validImageGrant(url, asset.ownerUserId)) {
    const access = await requireCreatorAccess("projects", "view");
    if (access.error || access.creatorId !== asset.ownerUserId) return unavailable();
  }
  const bytes = await readProjectImage(id).catch(() => null);
  return bytes ? new Response(new Uint8Array(bytes), { headers: { ...headers, "Content-Type": "image/webp" } }) : unavailable();
}
