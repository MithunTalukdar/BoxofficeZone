import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { slugifyValue } from "@/lib/server/url-change-requests";

async function isAvailable(slug: string, ownProjectId: string | null) {
  const existing = await prisma.project.findUnique({ where: { slug }, select: { id: true } });
  return !existing || existing.id === ownProjectId;
}

export async function GET(request: Request) {
  const { error } = await requireCreatorAccess("projects", "manage");
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("slug") ?? "";
  const projectId = searchParams.get("projectId");
  const slug = slugifyValue(raw);

  if (!slug) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Enter a URL to check." } }, { status: 400 });
  }

  const available = await isAvailable(slug, projectId);

  if (available) {
    return NextResponse.json({ data: { slug, available: true, suggestions: [] } });
  }

  const suggestions: string[] = [];
  for (let n = 2; n <= 5 && suggestions.length < 3; n++) {
    const candidate = `${slug}-${n}`;
    if (await isAvailable(candidate, projectId)) suggestions.push(candidate);
  }
  while (suggestions.length < 3) {
    const candidate = `${slug}-${Math.floor(1000 + Math.random() * 9000)}`;
    if (await isAvailable(candidate, projectId) && !suggestions.includes(candidate)) suggestions.push(candidate);
  }

  return NextResponse.json({ data: { slug, available: false, suggestions } });
}
