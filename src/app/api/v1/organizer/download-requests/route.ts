import { submissionMediaAccess } from "@/lib/server/project-file-access";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { ownedVideoSigner } from "@/lib/server/video-assets";

function formatDate(d: Date | null) {
  if (!d) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "view");
  if (error) return error;

  const requests = await prisma.downloadRequest.findMany({
    where: { organizerId, submission: { organizerId, submissionStatus: { not: "Withdrawn" } } },
    include: { submission: { include: { project: true, creator: true, festival: { select: { name: true } } } } },
    orderBy: { requestedAt: "desc" },
  });

  const sign = await ownedVideoSigner(requests.map((r) => r.submission.project.mainProjectUrl));

  const data = requests.map((r) => {
    // A password-protected project keeps its password until the creator has
    // approved this request: before that the screener link is withheld and View
    // asks for the password (…/[id]/screener). Once approved, access is granted.
    const access = submissionMediaAccess(r.submission.project, r.submission.submissionStatus, r.status);
    return {
    id: r.id,
    project: r.submission.project.title,
    projectImage: r.submission.project.coverImage ?? "",
    creator: r.submission.creator.name,
    festival: r.submission.festival.name,
    screenerUrl: access !== "granted" ? "" : sign(r.submission.project.mainProjectUrl, r.submission.project.creatorId),
    screenerPasswordRequired: access === "password_required",
    status: r.status,
    requestedAt: formatDate(r.requestedAt),
    respondedAt: formatDate(r.respondedAt),
    };
  });

  return NextResponse.json({ data }, { headers: { "Cache-Control": "private, no-store" } });
}
