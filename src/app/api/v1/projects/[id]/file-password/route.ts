import { verifyProjectPassword } from "@/lib/server/project-password";
import { canViewProjectListing } from "@/lib/server/project-file-access";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth, prisma } from "@/lib/auth";
import { ownedVideoSigner } from "@/lib/server/video-assets";

// Verifies a project's file password without ever putting the real password
// (or the gated URL, before it's earned) into the page's server-rendered
// payload — see resolveProjectFileAccess for the rest of the file-privacy gate.
// The dynamic segment is the project's slug (named `id` only because Next.js
// requires a consistent segment name across all routes under this parent
// path, and a sibling route already claims `[id]` for the real DB id).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: slug } = await params;
  const body = (await request.json().catch(() => null)) as { password?: string } | null;
  const password = typeof body?.password === "string" ? body.password.trim() : "";
  if (!password) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Password is required." } }, { status: 400 });
  }

  const session = await auth.api.getSession({ headers: await headers() });
  const project = await prisma.project.findUnique({
    where: { slug },
    select: { id: true, visibility: true, suspended: true, creator: { select: { suspended: true, deletionScheduledAt: true } }, filePrivacy: true, filePassword: true, mainProjectUrl: true, creatorId: true },
  });
  if (!project || !canViewProjectListing(project, session?.user) || project.filePrivacy !== "password") {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, { status: 404 });
  }
  if (!(await verifyProjectPassword(prisma, project, password))) {
    return NextResponse.json({ error: { code: "INVALID_PASSWORD", message: "Incorrect password." } }, { status: 403 });
  }

  const sign = await ownedVideoSigner([project.mainProjectUrl]);
  return NextResponse.json({ data: { mainProjectUrl: sign(project.mainProjectUrl, project.creatorId) } }, { headers: { "Cache-Control": "private, no-store" } });
}
