import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET() {
  const { error } = await requireChannelPermission("feedback", "view");
  if (error) return error;

  const feedback = await prisma.feedback.findMany({
    orderBy: { createdAt: "desc" },
    include: { user: { select: { name: true, email: true, role: true, hasOrganizerAccount: true } } },
    take: 200,
  });

  return NextResponse.json({
    data: feedback.map(f => ({
      id: f.id,
      subject: f.subject,
      message: f.message,
      page: f.page,
      imageUrl: f.imageUrl,
      imageFileName: f.imageFileName,
      status: f.status,
      createdAt: f.createdAt.toISOString(),
      submitter: f.user
        ? { name: f.user.name, email: f.user.email, role: f.user.hasOrganizerAccount ? "organizer" : f.user.role }
        : null,
    })),
  });
}
