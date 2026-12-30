import { projectImageId } from "@/lib/project-media-link";
import { isBunnyUrl } from "@/lib/bunny-shared";
import { NextResponse } from "next/server";
import { deleteOwnedVideo, getOwnedVideo } from "@/lib/server/video-assets";
import { deleteProjectImage } from "@/lib/server/project-image";
import { isLocalMediaUrl } from "@/lib/local-media";

type ProjectMedia = {
  trailerUrl?: string;
  mainProjectUrl?: string;
  trailerSizeMB?: number;
  mainFileSizeMB?: number;
};

// The upload ticket determines the charged size. A client editing a title
// cannot reduce that size or attach a screening or another creator's upload.
export async function validateProjectUploads(data: ProjectMedia, creatorId: string) {
  for (const [urlField, sizeField] of [["trailerUrl", "trailerSizeMB"], ["mainProjectUrl", "mainFileSizeMB"]] as const) {
    const url = data[urlField];
    if (!url || (!isBunnyUrl(url) && !projectImageId(url))) continue;
    const asset = await getOwnedVideo(url, creatorId);
    if (!asset) {
      return NextResponse.json({ error: { code: "INVALID_UPLOAD", message: "Choose a project file from this workspace." } }, { status: 400 });
    }
    data[urlField] = url.split(/[?#]/)[0];
    data[sizeField] = asset.sizeMB;
  }
}

// Database updates have already committed. A cleanup failure must never
// cause a retry of a successful edit.
export function cleanupReplacedMedia(oldUrl: string | null | undefined, newUrl: string | null | undefined, creatorId: string) {
  if (!oldUrl || oldUrl === newUrl) return;
  if (isBunnyUrl(oldUrl)) void deleteOwnedVideo(oldUrl, creatorId).catch(() => {});
  else if (projectImageId(oldUrl) || isLocalMediaUrl(oldUrl)) void deleteProjectImage(oldUrl, creatorId).catch(() => {});
}
