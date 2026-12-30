import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth, prisma } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "You must be signed in." } }, { status: 401 });
  }

  const { id } = await params;
  const ticket = await prisma.supportTicket.findUnique({
    where: { id },
    include: {
      messages: { orderBy: { createdAt: "asc" }, include: { attachments: true } },
    },
  });

  if (!ticket || ticket.requesterId !== session.user.id) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Ticket not found." } }, { status: 404 });
  }

  if (ticket.unreadForRequester) {
    await prisma.supportTicket.update({ where: { id }, data: { unreadForRequester: false } });
    ticket.unreadForRequester = false;
  }

  return NextResponse.json({ data: { ticket } });
}
