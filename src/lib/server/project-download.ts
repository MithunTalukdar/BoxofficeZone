import { NextResponse } from "next/server";
import { getBunnyDownload } from "@/lib/bunny";
import { isBunnyUrl } from "@/lib/bunny-shared";
import { projectImageId } from "@/lib/project-media-link";
import { isSafeExternalUrl } from "@/lib/url-safety";
import { getOwnedVideo, ownedVideoSigner } from "./video-assets";

const headers = { "Cache-Control": "private, no-store" };
const missing = () => NextResponse.json(
  { error: { code: "NO_FILE", message: "No project file was found for this submission." } },
  { status: 404, headers },
);

// Call only after the submission or approved request was checked for the acting organizer.
export async function projectDownload(project: { creatorId: string; mainProjectUrl: string | null }) {
  const link = project.mainProjectUrl;
  if (!link) return missing();
  if (projectImageId(link)) {
    const sign = await ownedVideoSigner([link], 120);
    const url = sign(link, project.creatorId);
    return url ? NextResponse.json({ data: { url, quality: "WebP" } }, { headers }) : missing();
  }
  if (!isSafeExternalUrl(link)) return missing();
  if (!isBunnyUrl(link)) return NextResponse.json({ data: { url: link, external: true } }, { headers });
  if (!await getOwnedVideo(link, project.creatorId)) return missing();
  const best = await getBunnyDownload(link);
  if (!best) return NextResponse.json(
    { error: { code: "DOWNLOAD_UNAVAILABLE", message: "A download isn't available for this video right now." } },
    { status: 502, headers },
  );
  return NextResponse.json({ data: { url: best.link, quality: best.quality } }, { headers });
}
