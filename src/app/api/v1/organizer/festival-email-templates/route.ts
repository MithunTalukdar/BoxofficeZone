import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import {
  DEFAULT_SELECTION_TEMPLATES,
  DEFAULT_SUBMISSION_TEMPLATES,
  SELECTION_STATUSES,
  SUBMISSION_STATUSES,
  type DefaultFestivalTemplate,
} from "@/lib/festival-email-defaults";

export async function GET() {
  const { organizerId, permissions, error } = await requireOrganizerAccess("results", "view");
  if (error) return error;
  if (!organizerId) return NextResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 });

  const [saved, festival] = await Promise.all([
    prisma.festivalEmailTemplate.findMany({ where: { organizerId } }),
    getOrganizerFestival(organizerId),
  ]);
  const savedMap = new Map(saved.map((t) => [`${t.category}:${t.status}`, t]));

  const build = (defaults: DefaultFestivalTemplate[], category: "selection" | "submission") =>
    defaults.map((d) => {
      const row = savedMap.get(`${category}:${d.status}`);
      return {
        status: d.status,
        subject: row?.subject ?? d.subject,
        bodyHtml: row?.bodyHtml ?? d.bodyHtml,
        autoSend: row?.autoSend ?? d.autoSend,
      };
    });

  return NextResponse.json({
    data: {
      canManage: permissions?.results === "manage",
      selection: build(DEFAULT_SELECTION_TEMPLATES, "selection"),
      submission: build(DEFAULT_SUBMISSION_TEMPLATES, "submission"),
      resultNotifyMode: festival?.resultNotifyMode ?? "on-date",
      // The date the "on-date" mode waits for: the festival's Notification Date,
      // falling back to the Result Date when no Notification Date is set.
      notificationDate: (festival?.notificationDate ?? festival?.resultPublishDate)?.toISOString() ?? null,
    },
  });
}

const bodySchema = z.object({
  category: z.enum(["selection", "submission"]),
  status: z.string().min(1),
  subject: z.string().trim().min(1).regex(/^[^\r\n]+$/),
  bodyHtml: z.string().trim().min(1),
  autoSend: z.boolean(),
});

export async function PATCH(request: Request) {
  const { organizerId, error } = await requireOrganizerAccess("results", "manage");
  if (error) return error;
  if (!organizerId) return NextResponse.json({ error: { code: "FORBIDDEN" } }, { status: 403 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const { category, status, subject, bodyHtml, autoSend } = parsed.data;
  const validStatuses: string[] = category === "selection" ? SELECTION_STATUSES : SUBMISSION_STATUSES;
  if (!validStatuses.includes(status)) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Unknown status for this category." } }, { status: 400 });
  }

  const row = await prisma.festivalEmailTemplate.upsert({
    where: { organizerId_category_status: { organizerId, category, status } },
    create: { organizerId, category, status, subject, bodyHtml, autoSend },
    update: { subject, bodyHtml, autoSend },
  });

  return NextResponse.json({ data: row });
}
