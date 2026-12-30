import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";
import { readBackupZip } from "@/lib/server/festival-backup-storage";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireOrganizer();
  if (error) return error;
  const { id } = await params;

  const archive = await prisma.festivalArchive.findUnique({ where: { id } });
  if (!archive || archive.organizerId !== session!.user.id) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Backup not found." } }, { status: 404, headers });
  }

  let zipBuffer: Buffer;
  try {
    zipBuffer = await readBackupZip(archive.backupFilename);
  } catch {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "This backup file is no longer available." } }, { status: 404, headers });
  }

  const safeSlug = archive.slug.replace(/[^a-zA-Z0-9_-]/g, "") || "festival";
  const safeName = `${safeSlug}-${archive.archivedAt.toISOString().slice(0, 10)}.zip`;
  return new NextResponse(new Uint8Array(zipBuffer), {
    headers: {
      ...headers,
      "X-Content-Type-Options": "nosniff",
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${safeName}"`,
    },
  });
}
