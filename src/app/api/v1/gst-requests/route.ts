import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import {
  calculateGstBreakdown,
  DEFAULT_GST_SETTINGS,
  gstInvoiceRequestInputSchema,
  type GstInvoiceRequestRecord,
  type GstSettings,
} from "@/lib/gst";
import { kvGet, kvList, kvSet } from "@/lib/server/boz-store";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user || session.user.suspended) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, { status: 401, headers: NO_STORE });
  }
  const all = await kvList<GstInvoiceRequestRecord>("gst-request", 500);
  const mine = all.map((r) => r.value).filter((r) => r.userId === session.user.id);
  return NextResponse.json({ data: mine }, { headers: NO_STORE });
}

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user || session.user.suspended) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, { status: 401, headers: NO_STORE });
  }
  const parsed = gstInvoiceRequestInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: parsed.error.issues[0]?.message || "Invalid GST invoice details." } },
      { status: 400, headers: NO_STORE },
    );
  }
  const d = parsed.data;
  const settings = (await kvGet<GstSettings>("gst-settings", "config")) ?? DEFAULT_GST_SETTINGS;
  const breakdown = calculateGstBreakdown({
    grossPaidAmount: d.amount,
    buyerCountry: d.billingCountry,
    buyerState: d.billingState,
    settings,
  });

  const existing = (await kvList<GstInvoiceRequestRecord>("gst-request", 500)).find(
    (r) => r.value.userId === session.user.id && r.value.transactionRef.toUpperCase() === d.transactionRef.toUpperCase(),
  );
  if (existing) {
    return NextResponse.json({ data: existing.value, duplicate: true }, { headers: NO_STORE });
  }

  const id = crypto.randomUUID();
  const invoiceNumber = `GST-${new Date().getUTCFullYear()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const record: GstInvoiceRequestRecord = {
    id,
    invoiceNumber,
    userId: session.user.id,
    userEmail: session.user.email,
    transactionRef: d.transactionRef.toUpperCase(),
    sourceType: d.sourceType,
    currency: d.currency.toUpperCase(),
    buyerLegalName: d.buyerLegalName,
    buyerTaxId: d.buyerTaxId,
    billingAddress: d.billingAddress,
    billingState: d.billingState,
    billingCountry: d.billingCountry,
    breakdown,
    sellerLegalName: settings.companyLegalName,
    sellerGstin: settings.gstin,
    sellerAddress: settings.companyAddress,
    sacHsn: settings.defaultSacHsn,
    status: "requested",
    adminNote: "",
    requestedAt: new Date().toISOString(),
    reviewedAt: null,
  };

  await kvSet("gst-request", id, record);
  return NextResponse.json({ data: record }, { status: 201, headers: NO_STORE });
}
