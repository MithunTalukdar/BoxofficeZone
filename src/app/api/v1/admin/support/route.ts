import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("support", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const status = searchParams.get("status");
  const submitterType = searchParams.get("submitterType");

  const tickets = await prisma.supportTicket.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(submitterType ? { submitterType } : {}),
      ...(q
        ? {
            OR: [
              { subject: { contains: q, mode: "insensitive" } },
              { category: { contains: q, mode: "insensitive" } },
              { requester: { name: { contains: q, mode: "insensitive" } } },
              { requester: { email: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      seq: true,
      subject: true,
      category: true,
      priority: true,
      status: true,
      submitterType: true,
      unreadForAdmin: true,
      createdAt: true,
      updatedAt: true,
      requester: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          image: true,
          creatorProfile: { select: { username: true } },
          organizerProfile: { select: { orgName: true } },
        },
      },
      _count: { select: { messages: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 300,
  });

  return NextResponse.json({ data: { tickets, total: tickets.length } });
}
