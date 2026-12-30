import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth, prisma } from "@/lib/auth";
import { feedbackBodySchema, isDataUrlTooLarge, MAX_FEEDBACK_IMAGE_SIZE_MB } from "@/lib/feedback";

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);

  const parsed = feedbackBodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  if (b.image && isDataUrlTooLarge(b.image.url, MAX_FEEDBACK_IMAGE_SIZE_MB)) {
    return NextResponse.json({ error: { code: "IMAGE_TOO_LARGE", message: `Image must be under ${MAX_FEEDBACK_IMAGE_SIZE_MB}MB.` } }, { status: 400 });
  }

  await prisma.feedback.create({
    data: {
      userId: session?.user?.id ?? null,
      subject: b.subject,
      message: b.message,
      page: b.page,
      imageUrl: b.image?.url ?? null,
      imageFileName: b.image?.fileName ?? null,
    },
  });

  return NextResponse.json({ data: { ok: true } });
}
