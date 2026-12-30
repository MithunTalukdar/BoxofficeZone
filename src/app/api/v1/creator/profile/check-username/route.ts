import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { slugifyValue } from "@/lib/server/url-change-requests";

async function isAvailable(username: string, ownUserId: string) {
  const existing = await prisma.creatorProfile.findUnique({ where: { username }, select: { userId: true } });
  return !existing || existing.userId === ownUserId;
}

export async function GET(request: Request) {
  const { creatorId, error } = await requireCreatorAccess("settings", "view");
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("username") ?? "";
  const username = slugifyValue(raw);

  if (!username) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Enter a URL to check." } }, { status: 400 });
  }

  const ownUserId = creatorId!;
  const available = await isAvailable(username, ownUserId);

  if (available) {
    return NextResponse.json({ data: { username, available: true, suggestions: [] } });
  }

  const suggestions: string[] = [];
  for (let n = 2; n <= 5 && suggestions.length < 3; n++) {
    const candidate = `${username}-${n}`;
    if (await isAvailable(candidate, ownUserId)) suggestions.push(candidate);
  }
  while (suggestions.length < 3) {
    const candidate = `${username}-${Math.floor(1000 + Math.random() * 9000)}`;
    if (await isAvailable(candidate, ownUserId) && !suggestions.includes(candidate)) suggestions.push(candidate);
  }

  return NextResponse.json({ data: { username, available: false, suggestions } });
}
