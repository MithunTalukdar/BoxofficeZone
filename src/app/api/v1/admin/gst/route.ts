import { NextResponse } from "next/server";
import { z } from "zod";
import { requireChannelPermission } from "@/lib/admin-auth";
import {
  DEFAULT_GST_SETTINGS,
  gstSettingsSchema,
  type GstInvoiceRequestRecord,
  type GstSettings,
} from "@/lib/gst";
import { kvGet, kvList, kvSet } from "@/lib/server/boz-store";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET() {
  const { error } = await requireChannelPermission("transactions", "view");
  if (error) return error;

  const [settings, rows] = await Promise.all([
    kvGet<GstSettings>("gst-settings", "config"),
    kvList<GstInvoiceRequestRecord>("gst-request", 500),
  ]);
  return NextResponse.json(
    { data: { settings: settings ?? DEFAULT_GST_SETTINGS, requests: rows.map((r) => r.value) } },
    { headers: NO_STORE },
  );
}

export async function PUT(req: Request) {
  const { error } = await requireChannelPermission("transactions", "edit");
  if (error) return error;

  const parsed = gstSettingsSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: parsed.error.issues[0]?.message || "Invalid GST settings." } },
      { status: 400, headers: NO_STORE },
    );
  }
  await kvSet("gst-settings", "config", parsed.data);
  return NextResponse.json({ data: parsed.data }, { headers: NO_STORE });
}

const reviewSchema = z.object({
  id: z.string().trim().min(4).max(80),
  status: z.enum(["issued", "rejected"]),
  adminNote: z.string().trim().max(500).optional().default(""),
});

export async function PATCH(req: Request) {
  const { error } = await requireChannelPermission("transactions", "edit");
  if (error) return error;

  const parsed = reviewSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid GST review payload." } }, { status: 400, headers: NO_STORE });
  }
  const existing = await kvGet<GstInvoiceRequestRecord>("gst-request", parsed.data.id);
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "GST request not found." } }, { status: 404, headers: NO_STORE });
  }
  const updated: GstInvoiceRequestRecord = {
    ...existing,
    status: parsed.data.status,
    adminNote: parsed.data.adminNote,
    reviewedAt: new Date().toISOString(),
  };
  await kvSet("gst-request", existing.id, updated);
  return NextResponse.json({ data: updated }, { headers: NO_STORE });
}
