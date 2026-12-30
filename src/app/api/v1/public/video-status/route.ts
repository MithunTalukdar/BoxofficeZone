import { NextResponse } from "next/server";
import { getBunnyVideoStatus } from "@/lib/bunny";
import { isBunnyUrl } from "@/lib/bunny-shared";

// Lets any client (the creator dashboard's own upload UI, or a visitor's
// project page) check whether a just-uploaded video has actually
// finished encoding, instead of assuming it's playable the moment the upload
// completes (the tus upload finishing only means the bytes arrived). No auth: video
// ready/not-ready is not sensitive, and this needs to work for anonymous
// visitors on a public project page too.
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const link = searchParams.get("link");
  if (!link) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Missing link." } }, { status: 400 });
  }
  if (!isBunnyUrl(link)) {
    // Not one of our Bunny uploads (a pasted YouTube/external link, or a
    // locally-stored image) — nothing to process, always "ready".
    return NextResponse.json({ data: { ready: true, failed: false, status: "external" } });
  }

  const status = await getBunnyVideoStatus(link);
  return NextResponse.json({ data: status });
}
