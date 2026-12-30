import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { getUrlChangeState, submitUrlChange, cancelUrlChange } from "@/lib/server/url-change-requests";

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("settings", "view");
  if (error) return error;

  const state = await getUrlChangeState("creator-username", creatorId!);
  return NextResponse.json({ data: state });
}

const bodySchema = z.object({ requestedValue: z.string().min(1) });

export async function POST(req: Request) {
  const { creatorId, error } = await requireCreatorAccess("settings", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }

  const result = await submitUrlChange("creator-username", creatorId!, parsed.data.requestedValue);
  if (result.outcome === "invalid") {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Enter a valid URL." } }, { status: 400 });
  }
  if (result.outcome === "taken") {
    return NextResponse.json({ error: { code: "CONFLICT", message: "That profile URL is already taken." } }, { status: 409 });
  }

  return NextResponse.json({ data: result });
}

export async function DELETE() {
  const { creatorId, error } = await requireCreatorAccess("settings", "manage");
  if (error) return error;

  const cancelled = await cancelUrlChange("creator-username", creatorId!);
  if (!cancelled) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No pending request to cancel." } }, { status: 404 });
  }
  return NextResponse.json({ data: { cancelled: true } });
}
