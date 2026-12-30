import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function randomSuffix() {
  return Math.random().toString(36).slice(2, 6);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = searchParams.get("slug") ?? searchParams.get("title") ?? "";
  const slug = slugify(raw);
  if (!slug) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Provide a slug or title to check." } },
      { status: 400 },
    );
  }

  const existing = await prisma.project.findUnique({ where: { slug }, select: { id: true } });
  if (!existing) {
    return NextResponse.json({ data: { slug, available: true } });
  }

  // Slug's taken — suggest a variant with a short random suffix, re-checked
  // for availability (collision on the suggestion itself is astronomically
  // unlikely, but don't hand back a taken one just in case).
  let suggestion = `${slug}-${randomSuffix()}`;
  for (let i = 0; i < 3; i++) {
    const taken = await prisma.project.findUnique({ where: { slug: suggestion }, select: { id: true } });
    if (!taken) break;
    suggestion = `${slug}-${randomSuffix()}`;
  }

  return NextResponse.json({ data: { slug, available: false, suggestion } });
}
