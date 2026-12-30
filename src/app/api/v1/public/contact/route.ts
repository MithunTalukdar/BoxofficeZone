import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { auth, prisma } from "@/lib/auth";

export const dynamic = "force-dynamic";

const CONTACT_ROLES = [
  "Creator",
  "Festival",
  "Attendees",
  "Participants",
  "Buyer",
  "Others",
] as const;

const contactSchema = z.object({
  whoIAm: z.enum(CONTACT_ROLES),
  name: z.string().trim().min(2, "Please enter your name.").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(180),
  subject: z.string().trim().min(3, "Please enter a subject.").max(160),
  message: z.string().trim().min(10, "Message must be at least 10 characters.").max(4000),
});

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  const raw = await req.json().catch(() => null);
  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "BAD_REQUEST",
          message: parsed.error.issues[0]?.message || "Invalid contact submission.",
          details: parsed.error.issues,
        },
      },
      { status: 400, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const { whoIAm, name, email, subject, message } = parsed.data;
  const formattedMessage = [
    `[Contact Form]`,
    `Who I am: ${whoIAm}`,
    `Name: ${name}`,
    `Email: ${email}`,
    `Subject: ${subject}`,
    "",
    message,
  ].join("\n");

  const record = await prisma.feedback.create({
    data: {
      userId: session?.user?.id ?? null,
      subject: "other",
      page: "/contact",
      message: formattedMessage,
    },
    select: { id: true },
  });

  return NextResponse.json(
    { data: { ok: true, id: record.id } },
    { status: 201, headers: { "Cache-Control": "private, no-store" } }
  );
}
