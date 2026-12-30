import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";

export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "view");
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId);
  if (!festival) return NextResponse.json({ data: { customQuestions: [] } });

  const form = await prisma.submissionForm.findUnique({ where: { festivalId: festival.id } });
  return NextResponse.json({ data: { customQuestions: form?.customQuestions ?? [] } });
}

const customQuestionSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["text", "paragraph", "yes_no", "dropdown", "checkbox"]),
  label: z.string(),
  options: z.array(z.string()),
  required: z.boolean(),
});

const bodySchema = z.object({ customQuestions: z.array(customQuestionSchema) });

export async function PUT(request: Request) {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const festival = await getOrganizerFestival(organizerId);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Create a festival before setting up a submission form." } }, { status: 404 });
  }

  const { customQuestions } = parsed.data;
  const form = await prisma.submissionForm.upsert({
    where: { festivalId: festival.id },
    create: { festivalId: festival.id, customQuestions },
    update: { customQuestions },
  });

  return NextResponse.json({ data: { customQuestions: form.customQuestions } });
}
