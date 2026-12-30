import { planDenial } from "@/lib/server/plan-access";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { ORGANIZER_EVENT_IDS } from "@/lib/webhook-events";
import { validateWebhookUrl } from "@/lib/webhook-guard";

const bodySchema = z.object({
  name: z.string().min(1).optional(),
  url: z.string().url().optional(),
  events: z.array(z.enum(ORGANIZER_EVENT_IDS as [string, ...string[]])).optional(),
  active: z.boolean().optional(),
});

async function findOwned(id: string, organizerId: string) {
  const webhook = await prisma.organizerWebhook.findUnique({ where: { id } });
  if (!webhook || webhook.organizerId !== organizerId) return null;
  return webhook;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("integrations", "manage");
  if (error) return error;
  const denied = await planDenial(organizerId!, "organizer", "api-webhooks");
  if (denied) return denied;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const existing = await findOwned(id, organizerId!);
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Webhook not found." } }, { status: 404 });
  }

  if (parsed.data.url !== undefined) {
    const urlCheck = await validateWebhookUrl(parsed.data.url);
    if (!urlCheck.ok) {
      return NextResponse.json({ error: { code: "INVALID_URL", message: urlCheck.message } }, { status: 400 });
    }
  }

  const updated = await prisma.organizerWebhook.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.url !== undefined ? { url: parsed.data.url } : {}),
      ...(parsed.data.events !== undefined ? { events: parsed.data.events } : {}),
      ...(parsed.data.active !== undefined ? { active: parsed.data.active } : {}),
    },
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("integrations", "manage");
  if (error) return error;
  const denied = await planDenial(organizerId!, "organizer", "api-webhooks");
  if (denied) return denied;

  const { id } = await params;
  const existing = await findOwned(id, organizerId!);
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Webhook not found." } }, { status: 404 });
  }

  await prisma.organizerWebhook.delete({ where: { id } });
  return NextResponse.json({ data: { id } });
}
