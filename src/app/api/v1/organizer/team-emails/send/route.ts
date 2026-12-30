import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerMailOwner, getOrganizerFestival } from "@/lib/organizer-auth";
import { sendTeamBroadcastEmail, substituteBroadcastVariables } from "@/lib/server/team-broadcast-emails";

const bodySchema = z.object({
  groupType: z.enum(["judges", "role"]),
  roleId: z.string().min(1).optional(),
  recipientMode: z.enum(["all", "single"]),
  recipientId: z.string().min(1).optional(),
  subject: z.string().trim().min(1).regex(/^[^\r\n]+$/),
  bodyHtml: z.string().trim().min(1),
  projectAssignment: z.array(z.string()).optional().default([]),
});

type Recipient = { id: string; name: string; email: string; role: string; status: string };

export async function POST(request: Request) {
  const { session, error } = await requireOrganizerMailOwner();
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const { groupType, roleId, recipientMode, recipientId, subject, bodyHtml, projectAssignment } = parsed.data;

  const organizerId = session!.user.id;
  const festival = await getOrganizerFestival(organizerId);
  const festivalName = festival?.name ?? "your festival";
  const festivalYear = String((festival?.eventStartDate ?? new Date()).getFullYear());

  let groupKey: string;
  let groupLabel: string;
  let pool: Recipient[];

  if (groupType === "judges") {
    if (!festival) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "No festival found for this organizer." } }, { status: 404 });
    }
    const judges = await prisma.judge.findMany({ where: { festivalId: festival.id } });
    groupKey = "judges";
    groupLabel = "Judges";
    pool = judges.map((j) => ({ id: j.id, name: j.name, email: j.email, role: j.specialization, status: j.isActive ? "active" : "suspended" }));
  } else {
    if (!roleId) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "roleId is required for a role group." } }, { status: 400 });
    }
    const role = await prisma.organizerRole.findUnique({ where: { id: roleId } });
    if (!role || role.organizerId !== organizerId) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Role not found." } }, { status: 404 });
    }
    const members = await prisma.organizerTeamMember.findMany({ where: { organizerId, roleId } });
    groupKey = role.id;
    groupLabel = role.name;
    pool = members.map((m) => ({ id: m.id, name: m.name, email: m.email, role: role.name, status: m.status }));
  }

  let recipients: Recipient[];
  let toLabel: string;
  if (recipientMode === "single") {
    const single = pool.find((r) => r.id === recipientId);
    if (!single || single.status === "suspended") {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Recipient not found in this group." } }, { status: 404 });
    }
    recipients = [single];
    toLabel = single.name;
  } else {
    recipients = pool.filter((r) => r.status !== "suspended");
    toLabel = `All ${groupLabel}`;
  }

  if (recipients.length === 0) {
    return NextResponse.json({ error: { code: "NO_RECIPIENTS", message: "There are no recipients to send to." } }, { status: 400 });
  }

  const results = await Promise.allSettled(
    recipients.map((r) =>
      sendTeamBroadcastEmail({
        to: r.email,
        subject: substituteBroadcastVariables(subject, { recipientName: r.name, festivalName, festivalYear, role: r.role }),
        bodyHtml: substituteBroadcastVariables(bodyHtml, { recipientName: r.name, festivalName, festivalYear, role: r.role }, "html"),
        festivalName,
        festivalId: festival?.id,
      }),
    ),
  );
  const sentCount = results.filter((r) => r.status === "fulfilled").length;
  const failedCount = results.length - sentCount;
  results.forEach((r) => {
    if (r.status === "rejected") console.error("Failed to send team broadcast email");
  });

  if (sentCount === 0) {
    return NextResponse.json({ error: { code: "SEND_FAILED", message: "Couldn't send the email. Please try again." } }, { status: 502 });
  }

  const log = await prisma.organizerEmailLog.create({
    data: {
      organizerId,
      source: "team",
      groupKey,
      groupLabel,
      subject,
      bodyHtml,
      toLabel,
      recipientCount: sentCount,
      failedCount,
      projectAssignment,
    },
  });

  return NextResponse.json({ data: { sent: sentCount, failed: failedCount, log } }, { status: 201 });
}
