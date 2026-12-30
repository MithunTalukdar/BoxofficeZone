import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { signBunnyEmbed } from "@/lib/bunny";
import { BUNNY_EMBED_MARKER, isBunnyUrl } from "@/lib/bunny-shared";

export async function GET() {
  const { error } = await requireChannelPermission("video-storage", "view");
  if (error) return error;

  const projects = await prisma.project.findMany({
    where: { OR: [{ trailerUrl: { contains: BUNNY_EMBED_MARKER } }, { mainProjectUrl: { contains: BUNNY_EMBED_MARKER } }] },
    select: {
      id: true,
      title: true,
      slug: true,
      projectType: true,
      visibility: true,
      suspended: true,
      suspendReason: true,
      trailerUrl: true,
      mainProjectUrl: true,
      trailerSizeMB: true,
      mainFileSizeMB: true,
      createdAt: true,
      creator: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const rows = projects.map((p) => {
    const trailerMB = isBunnyUrl(p.trailerUrl) ? p.trailerSizeMB ?? 0 : 0;
    const mainMB = isBunnyUrl(p.mainProjectUrl) ? p.mainFileSizeMB ?? 0 : 0;
    return {
      id: p.id,
      title: p.title,
      slug: p.slug,
      projectType: p.projectType,
      visibility: p.visibility,
      suspended: p.suspended,
      suspendReason: p.suspendReason,
      createdAt: p.createdAt.toISOString(),
      creator: p.creator ? { id: p.creator.id, name: p.creator.name, email: p.creator.email } : null,
      trailer: isBunnyUrl(p.trailerUrl)
        ? { url: signBunnyEmbed(p.trailerUrl), sizeMB: p.trailerSizeMB, measured: p.trailerSizeMB != null }
        : null,
      main: isBunnyUrl(p.mainProjectUrl)
        ? { url: signBunnyEmbed(p.mainProjectUrl), sizeMB: p.mainFileSizeMB, measured: p.mainFileSizeMB != null }
        : null,
      totalSizeMB: trailerMB + mainMB,
    };
  });

  const creatorsMap = new Map<string, { id: string; name: string; email: string; projectCount: number; totalSizeMB: number }>();
  for (const r of rows) {
    if (!r.creator) continue;
    const c = creatorsMap.get(r.creator.id) ?? { ...r.creator, projectCount: 0, totalSizeMB: 0 };
    c.projectCount += 1;
    c.totalSizeMB += r.totalSizeMB;
    creatorsMap.set(r.creator.id, c);
  }

  return NextResponse.json({
    data: {
      projects: rows,
      creators: [...creatorsMap.values()].sort((a, b) => b.totalSizeMB - a.totalSizeMB),
    },
  });
}
