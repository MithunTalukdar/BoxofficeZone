import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";

// Public image URL for a festival's cover / logo, used by custom emails (email
// clients can't load the inline base64 `data:` URLs these images are stored as).
// Keyed by the festival id (not guessable), and only ever returns the one image.
export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string; kind: string }> }) {
  const { id, kind } = await params;
  if (kind !== "cover" && kind !== "logo") return new NextResponse(null, { status: 404 });

  const festival = await prisma.festival.findUnique({ where: { id }, select: { logo: true, coverImage: true } });
  const value = (kind === "cover" ? festival?.coverImage : festival?.logo)?.trim();
  if (!value) return new NextResponse(null, { status: 404 });

  if (/^https?:\/\//i.test(value)) return NextResponse.redirect(value);
  if (value.startsWith("/") && !value.startsWith("//")) return NextResponse.redirect(new URL(value, request.url));

  const match = /^data:(image\/[a-z0-9.+-]+);base64,([\s\S]+)$/i.exec(value);
  if (!match) return new NextResponse(null, { status: 404 });

  return new NextResponse(Buffer.from(match[2], "base64"), {
    headers: {
      "Content-Type": match[1].toLowerCase(),
      // The `?v=` in the email URL changes whenever the festival is edited, so it's safe to cache hard.
      "Cache-Control": "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      // An SVG opened directly must never be able to run script.
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
