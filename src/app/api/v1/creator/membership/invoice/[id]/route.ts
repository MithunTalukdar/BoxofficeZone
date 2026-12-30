import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreator } from "@/lib/creator-auth";
import { buildInvoiceBufferForSubscription, invoiceNumberFor } from "@/lib/server/membership-invoice";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireCreator();
  if (error) return error;
  const { id } = await params;

  const sub = await prisma.membershipSubscription.findFirst({
    where: { id, userId: session!.user.id, role: "creator" },
  });
  if (!sub) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Invoice not found." } }, { status: 404 });
  }

  const user = await prisma.user.findUniqueOrThrow({ where: { id: session!.user.id }, select: { name: true, email: true } });
  const pdf = await buildInvoiceBufferForSubscription(user, sub);

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${invoiceNumberFor(sub)}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
