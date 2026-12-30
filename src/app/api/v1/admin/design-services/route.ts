import { createNotification } from "@/lib/notifications";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const STATUS_OPTIONS = ["New", "Contacted", "In Progress", "Completed", "Closed"] as const;

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("design-services", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const status = searchParams.get("status");
  const role = searchParams.get("role");

  const requests = await prisma.designServiceRequest.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(role ? { requesterRole: role } : {}),
      ...(q
        ? {
            OR: [
              { serviceTitle: { contains: q, mode: "insensitive" } },
              { designName: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
              { requester: { name: { contains: q, mode: "insensitive" } } },
              { requester: { email: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      serviceId: true,
      serviceTitle: true,
      designName: true,
      description: true,
      referenceImage: true,
      references: { select: { id: true }, orderBy: { position: "asc" } },
      requesterRole: true,
      status: true,
      createdAt: true,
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
    },
    orderBy: { createdAt: "desc" },
    take: 300,
  });

  return NextResponse.json({ data: { requests, total: requests.length } });
}

const patchSchema = z.object({
  requestId: z.string().min(1),
  status: z.enum(STATUS_OPTIONS),
});

export async function PATCH(req: Request) {
  const { error } = await requireChannelPermission("design-services", "edit");
  if (error) return error;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }

  const { requestId: id, status } = parsed.data;
  const result = await prisma.$transaction(async (tx) => {
    const current = await tx.designServiceRequest.findUnique({
      where: { id }, select: { id: true, status: true, requesterId: true, requesterRole: true },
    });
    if (!current) return "missing";
    if (current.status === status) return "unchanged";
    const changed = await tx.designServiceRequest.updateMany({
      where: { id, status: current.status }, data: { status },
    });
    if (!changed.count) return "conflict";
    await createNotification(tx, {
      userId: current.requesterId, audience: current.requesterRole === "organizer" ? "organizer" : "creator",
      source: "Platform Admin", title: "Design request update", body: "Your design request is now " + status + ".",
    });
    await tx.designStatusEmail.create({ data: { requestId: id, status } });
    return "changed";
  });
  if (result === "missing") return NextResponse.json({ error: { code: "NOT_FOUND", message: "Request not found." } }, { status: 404 });
  if (result === "conflict") return NextResponse.json({ error: { code: "CONFLICT", message: "The status changed. Refresh before trying again." } }, { status: 409 });
  return NextResponse.json({ data: { id, status } });
}
