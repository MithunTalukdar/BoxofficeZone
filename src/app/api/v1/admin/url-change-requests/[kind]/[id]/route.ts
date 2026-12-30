import { NextResponse } from "next/server";
import { z } from "zod";
import { requireChannelPermission } from "@/lib/admin-auth";
import { decideUrlChange, type UrlChangeKind } from "@/lib/server/url-change-requests";

const VALID_KINDS: UrlChangeKind[] = ["festival-slug", "creator-username", "project-slug", "ticket-url"];
const bodySchema = z.object({ status: z.enum(["approved", "rejected"]), reviewNote: z.string().optional() });

export async function PATCH(req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { session, error } = await requireChannelPermission("url-requests", "edit");
  if (error) return error;

  const { kind, id } = await params;
  if (!VALID_KINDS.includes(kind as UrlChangeKind)) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Unknown request kind." } }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }

  const result = await decideUrlChange(kind as UrlChangeKind, id, session!.user.id, parsed.data.status, parsed.data.reviewNote);
  if (!result) {
    return NextResponse.json(
      { error: { code: "CONFLICT", message: "This request has already been resolved or doesn't exist." } },
      { status: 409 },
    );
  }

  return NextResponse.json({ data: result });
}
