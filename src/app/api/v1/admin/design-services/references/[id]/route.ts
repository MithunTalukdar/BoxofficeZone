import { NextResponse } from "next/server";
import { requireChannelPermission } from "@/lib/admin-auth";
import { prisma } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("design-services", "view");
  if (error) return error;
  const { id } = await params;
  const reference = await prisma.designReference.findUnique({ where: { id }, select: { content: true, mimeType: true } });
  if (!reference) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(reference.content), { headers: {
    "Content-Type": reference.mimeType,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  } });
}
