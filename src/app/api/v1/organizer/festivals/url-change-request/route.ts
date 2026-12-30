import { NextResponse } from "next/server";
import { z } from "zod";
import { requireOrganizer, getOrganizerFestival } from "@/lib/organizer-auth";
import { getUrlChangeState, submitUrlChange, cancelUrlChange } from "@/lib/server/url-change-requests";

export async function GET() {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const festival = await getOrganizerFestival(session!.user.id);
  if (!festival) return NextResponse.json({ data: null });

  const state = await getUrlChangeState("festival-slug", festival.id);
  return NextResponse.json({ data: state });
}

const bodySchema = z.object({ requestedValue: z.string().min(1) });

export async function POST(req: Request) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const festival = await getOrganizerFestival(session!.user.id);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Create a festival first." } }, { status: 404 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }

  const result = await submitUrlChange("festival-slug", festival.id, parsed.data.requestedValue);
  if (result.outcome === "invalid") {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Enter a valid URL." } }, { status: 400 });
  }
  if (result.outcome === "taken") {
    return NextResponse.json({ error: { code: "CONFLICT", message: "That URL is already taken." } }, { status: 409 });
  }

  return NextResponse.json({ data: result });
}

export async function DELETE() {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const festival = await getOrganizerFestival(session!.user.id);
  if (!festival) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });

  const cancelled = await cancelUrlChange("festival-slug", festival.id);
  if (!cancelled) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No pending request to cancel." } }, { status: 404 });
  }
  return NextResponse.json({ data: { cancelled: true } });
}
