import { NextRequest, NextResponse } from "next/server";
import { requireChannelPermission } from "@/lib/admin-auth";
import { getPeopleAnalytics } from "@/lib/admin-analytics/people";
import { getSubmissionAnalytics } from "@/lib/admin-analytics/submissions";
import { getTicketAnalytics } from "@/lib/admin-analytics/tickets";
import { getRevenueAnalytics } from "@/lib/admin-analytics/revenue";
import { getExpenseAnalytics } from "@/lib/admin-analytics/expenses";
import { getCommissionAnalytics } from "@/lib/admin-analytics/commission";
import { getRefundAnalytics } from "@/lib/admin-analytics/refunds";
import { getApprovalAnalytics } from "@/lib/admin-analytics/approvals";
import { getTopPerformersAnalytics } from "@/lib/admin-analytics/topPerformers";
import { parseAnalyticsQuery, type AnalyticsQuery } from "@/lib/admin-analytics/shared";

// Single dynamic endpoint for every Analytics & Reports tab, rather than
// one route file per report — each report is a thin function in
// src/lib/admin-analytics/*.ts, dispatched by the `report` path segment.
// Reports that don't need the shared date/country/festival query params
// (like "people") just ignore the second argument.
const REPORTS: Record<string, (q: AnalyticsQuery) => Promise<unknown>> = {
  people: getPeopleAnalytics,
  submissions: getSubmissionAnalytics,
  tickets: getTicketAnalytics,
  revenue: getRevenueAnalytics,
  expenses: getExpenseAnalytics,
  commission: getCommissionAnalytics,
  refunds: getRefundAnalytics,
  approvals: getApprovalAnalytics,
  "top-performers": getTopPerformersAnalytics,
};

export async function GET(req: NextRequest, { params }: { params: Promise<{ report: string }> }) {
  const { error } = await requireChannelPermission("analytics", "view");
  if (error) return error;

  const { report } = await params;
  const handler = REPORTS[report];
  if (!handler) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: `Unknown report "${report}"` } }, { status: 404 });
  }

  const data = await handler(parseAnalyticsQuery(req.nextUrl.searchParams));
  return NextResponse.json({ data });
}
