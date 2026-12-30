import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { getBunnyDownload } from "@/lib/bunny";

// Resolves a Bunny-hosted video's time-limited download URL — the admin
// equivalent of the organizer download-request flow — so an admin can pull a
// copy of suspicious content.
async function resolve(idOrLink: string) {
  const download = await getBunnyDownload(idOrLink);
  return download ? { url: download.link, quality: download.quality } : null;
}

const UNAVAILABLE = {
  code: "DOWNLOAD_UNAVAILABLE",
  message: "A download isn't available for this video right now.",
};

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("video-storage", "view");
  if (error) return error;

  const sp = new URL(req.url).searchParams;
  const type = sp.get("type");

  if (type === "screening") {
    const itemId = sp.get("itemId");
    if (!itemId) return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Missing itemId." } }, { status: 400 });
    const item = await prisma.screeningPlaylistItem.findUnique({ where: { id: itemId }, select: { title: true, bunnyVideoId: true } });
    const src = item?.bunnyVideoId;
    if (!src) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Video not found." } }, { status: 404 });
    const got = await resolve(src);
    return got
      ? NextResponse.json({ data: { files: [{ title: item!.title, ...got }] } })
      : NextResponse.json({ error: UNAVAILABLE }, { status: 502 });
  }

  if (type === "playlist") {
    const playlistId = sp.get("playlistId");
    if (!playlistId) return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Missing playlistId." } }, { status: 400 });
    const items = await prisma.screeningPlaylistItem.findMany({
      where: { playlistId },
      orderBy: { sortOrder: "asc" },
      select: { title: true, bunnyVideoId: true },
    });
    const files = (
      await Promise.all(
        items.map(async (v) => {
          const src = v.bunnyVideoId;
          if (!src) return null;
          const got = await resolve(src);
          return got ? { title: v.title, ...got } : null;
        }),
      )
    ).filter((f): f is NonNullable<typeof f> => !!f);
    return files.length
      ? NextResponse.json({ data: { files } })
      : NextResponse.json({ error: UNAVAILABLE }, { status: 502 });
  }

  if (type === "project") {
    const projectId = sp.get("projectId");
    const target = sp.get("target");
    if (!projectId || (target !== "trailer" && target !== "main")) {
      return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Need projectId and target=trailer|main." } }, { status: 400 });
    }
    const project = await prisma.project.findUnique({ where: { id: projectId }, select: { title: true, trailerUrl: true, mainProjectUrl: true } });
    const src = target === "trailer" ? project?.trailerUrl : project?.mainProjectUrl;
    if (!src) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Video not found." } }, { status: 404 });
    const got = await resolve(src);
    return got
      ? NextResponse.json({ data: { files: [{ title: `${project!.title} — ${target}`, ...got }] } })
      : NextResponse.json({ error: UNAVAILABLE }, { status: 502 });
  }

  return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Unknown type." } }, { status: 400 });
}
