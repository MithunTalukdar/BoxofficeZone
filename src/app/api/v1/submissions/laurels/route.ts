import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { QUALIFYING_SELECTION_STATUSES, normalizeSelectionStatusLabel } from "@/lib/submission-status";

function formatDate(d: Date | null) {
  if (!d) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const LAUREL_COLORS = [
  "from-[#0177cf] to-[#014a80]",
  "from-[#e22635] to-[#b01c28]",
  "from-amber-500 to-amber-700",
  "from-[#1cac78] to-[#0d7a54]",
  "from-purple-500 to-purple-700",
];

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("creative", "view");
  if (error) return error;

  const submissions = await prisma.submission.findMany({
    where: { creatorId: creatorId!, selectionStatus: { in: [...QUALIFYING_SELECTION_STATUSES] } },
    include: { project: true, festival: true },
    orderBy: { submittedAt: "desc" },
  });

  const data = submissions.map((s, i) => ({
    id: s.id,
    festival: s.festival.name,
    festivalLogo: s.festival.logo,
    award: normalizeSelectionStatusLabel(s.selectionStatus),
    project: s.project.title,
    date: formatDate(s.laurelSentAt ?? s.festival.notificationDate ?? s.festival.eventStartDate),
    status: s.hasCertificate && s.laurelImageUrl ? "Available" : "Pending",
    color: LAUREL_COLORS[i % LAUREL_COLORS.length],
    files: s.hasCertificate && s.laurelImageUrl
      ? [{ id: `${s.id}-laurel`, name: "Official Laurel", type: "image" as const, url: s.laurelImageUrl }]
      : [],
  }));

  return NextResponse.json({ data });
}
