import crypto from "node:crypto";
import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { requireSuperAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/auth";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * Validated CSV/XLSX bulk importer with dry-run preview mode.
 * Currently supports importing MembershipCoupons safely without creating
 * passwordless accounts or bypassing auth verification.
 */
export async function POST(req: Request) {
  const { session, error } = await requireSuperAdmin();
  if (error) return error;

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const mode = String(form?.get("mode") ?? "dry-run");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Upload a .csv or .xlsx file." } }, { status: 400, headers: NO_STORE });
  }
  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: { code: "FILE_TOO_LARGE", message: "Max import size is 5 MB." } }, { status: 400, headers: NO_STORE });
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const wb = XLSX.read(buf, { type: "buffer" });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  if (!sheet) {
    return NextResponse.json({ error: { code: "EMPTY_FILE", message: "Workbook contains no sheets." } }, { status: 400, headers: NO_STORE });
  }
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });
  const validRows: Array<{ code: string; discountPercent: number; maxUses: number | null; role: string }> = [];
  const errors: Array<{ row: number; message: string }> = [];

  rows.slice(0, 500).forEach((raw, idx) => {
    const code = String(raw.code ?? raw.Code ?? "").trim().toUpperCase();
    const pct = Number(raw.discountPercent ?? raw.Discount ?? raw.percent ?? 0);
    const maxUsesRaw = raw.maxUses ?? raw.MaxUses;
    const role = String(raw.role ?? raw.Role ?? "both").trim().toLowerCase();
    if (!code || code.length < 3 || !/^[A-Z0-9_-]+$/.test(code)) {
      errors.push({ row: idx + 2, message: `Invalid code "${code}"` });
      return;
    }
    if (!Number.isFinite(pct) || pct <= 0 || pct > 100) {
      errors.push({ row: idx + 2, message: `Invalid discountPercent "${pct}" (must be 1–100)` });
      return;
    }
    const maxUses = maxUsesRaw === "" || maxUsesRaw === undefined ? null : Math.max(1, Math.floor(Number(maxUsesRaw)));
    validRows.push({
      code,
      discountPercent: Math.round(pct),
      maxUses: maxUses && Number.isFinite(maxUses) ? maxUses : null,
      role: role === "creator" || role === "organizer" ? role : "both",
    });
  });

  if (mode !== "commit") {
    return NextResponse.json(
      { data: { mode: "dry-run", totalRows: rows.length, validCount: validRows.length, errorCount: errors.length, preview: validRows.slice(0, 20), errors } },
      { headers: NO_STORE },
    );
  }

  let imported = 0;
  for (const r of validRows) {
    try {
      await prisma.membershipCoupon.upsert({
        where: { code: r.code },
        create: {
          id: crypto.randomUUID(),
          code: r.code,
          role: r.role,
          discountPercent: r.discountPercent,
          maxRedemptions: r.maxUses,
          status: "active",
          createdBy: session!.user.id,
        },
        update: {
          discountPercent: r.discountPercent,
          maxRedemptions: r.maxUses,
        },
      });
      imported++;
    } catch {
      errors.push({ row: 0, message: `Failed to import code ${r.code}` });
    }
  }

  return NextResponse.json(
    { data: { mode: "commit", imported, errorCount: errors.length, errors } },
    { status: 201, headers: NO_STORE },
  );
}
