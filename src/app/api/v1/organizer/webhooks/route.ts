import { planDenial } from "@/lib/server/plan-access";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { ORGANIZER_EVENT_IDS } from "@/lib/webhook-events";
import { MAX_WEBHOOKS_PER_ACCOUNT, WEBHOOK_CREATE_COOLDOWN_MS, validateWebhookUrl } from "@/lib/webhook-guard";

export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("integrations", "view");
  if (error) return error;
  const denied = await planDenial(organizerId!, "organizer", "api-webhooks");
  if (denied) return denied;

  const webhooks = await prisma.organizerWebhook.findMany({
    where: { organizerId: organizerId! },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ data: webhooks });
}

const bodySchema = z.object({
  name: z.string().min(1),
  url: z.string().url(),
  events: z.array(z.enum(ORGANIZER_EVENT_IDS as [string, ...string[]])).default([]),
});

export async function POST(request: Request) {
  const { organizerId, error } = await requireOrganizerAccess("integrations", "manage");
  if (error) return error;
  const denied = await planDenial(organizerId!, "organizer", "api-webhooks");
  if (denied) return denied;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const [count, lastWebhook] = await Promise.all([
    prisma.organizerWebhook.count({ where: { organizerId: organizerId! } }),
    prisma.organizerWebhook.findFirst({ where: { organizerId: organizerId! }, orderBy: { createdAt: "desc" } }),
  ]);

  if (count >= MAX_WEBHOOKS_PER_ACCOUNT) {
    return NextResponse.json(
      { error: { code: "LIMIT_REACHED", message: `You can configure at most ${MAX_WEBHOOKS_PER_ACCOUNT} webhooks.` } },
      { status: 429 },
    );
  }

  if (lastWebhook && Date.now() - lastWebhook.createdAt.getTime() < WEBHOOK_CREATE_COOLDOWN_MS) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "You're adding webhooks too quickly. Please wait a moment and try again." } },
      { status: 429 },
    );
  }

  const urlCheck = await validateWebhookUrl(parsed.data.url);
  if (!urlCheck.ok) {
    return NextResponse.json({ error: { code: "INVALID_URL", message: urlCheck.message } }, { status: 400 });
  }

  const webhook = await prisma.organizerWebhook.create({
    data: {
      organizerId: organizerId!,
      name: parsed.data.name,
      url: parsed.data.url,
      events: parsed.data.events,
    },
  });

  return NextResponse.json({ data: webhook }, { status: 201 });
}
