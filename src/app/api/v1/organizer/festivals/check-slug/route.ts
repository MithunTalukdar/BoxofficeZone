import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizer, getOrganizerFestival } from "@/lib/organizer-auth";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function isAvailable(slug: string, ownFestivalId: string | undefined) {
  const existing = await prisma.festival.findUnique({ where: { slug }, select: { id: true } });
  return !existing || existing.id === ownFestivalId;
}

export async function GET(request: Request) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("slug") ?? "";
  const slug = slugify(raw);

  if (!slug) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Enter a URL to check." } }, { status: 400 });
  }

  const own = await getOrganizerFestival(session!.user.id);
  const available = await isAvailable(slug, own?.id);

  if (available) {
    return NextResponse.json({ data: { slug, available: true, suggestions: [] } });
  }

  const suggestions: string[] = [];
  for (let n = 2; n <= 5 && suggestions.length < 3; n++) {
    const candidate = `${slug}-${n}`;
    if (await isAvailable(candidate, own?.id)) suggestions.push(candidate);
  }
  while (suggestions.length < 3) {
    const candidate = `${slug}-${Math.floor(1000 + Math.random() * 9000)}`;
    if (await isAvailable(candidate, own?.id) && !suggestions.includes(candidate)) suggestions.push(candidate);
  }

  return NextResponse.json({ data: { slug, available: false, suggestions } });
}
