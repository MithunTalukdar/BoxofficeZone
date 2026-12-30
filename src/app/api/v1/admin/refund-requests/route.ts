import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { formatMoney } from "@/lib/currency";
import { getOrganizerAvailableBalance, OrganizerTransactionRateUnavailableError } from "@/lib/server/organizer-transactions";
import { describeEntity } from "@/lib/server/refund-entity";

export async function GET(request: Request) {
  const { error } = await requireChannelPermission("refunds", "view");
  if (error) return error;

  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const entityType = url.searchParams.get("entityType");
  const festivalId = url.searchParams.get("festivalId");

  // RefundRequest is polymorphic (entityType/entityId) with no festivalId
  // column of its own, so a festival filter can't be pushed into this query
  // — it's applied below, after describeEntity() resolves each row's real
  // festival. Fetch a wider page when filtering so the 200-row cap doesn't
  // starve the filtered result before the filter even runs.
  const requests = await prisma.refundRequest.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(entityType ? { entityType } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: festivalId ? 1000 : 200,
  });

  const organizerIds = [...new Set(requests.map((r) => r.organizerId).filter((id): id is string => !!id))];
  let organizersAndBalances: [
    Awaited<ReturnType<typeof prisma.user.findMany<{ select: { id: true; name: true; organizerWalletDebt: true } }>>>,
    readonly (readonly [string, { availableBalance: number; pendingBalance: number }])[],
  ];
  try {
    organizersAndBalances = await Promise.all([
      organizerIds.length
        ? prisma.user.findMany({
            where: { id: { in: organizerIds } },
            select: { id: true, name: true, organizerWalletDebt: true },
          })
        : Promise.resolve([]),
      // Whether the organizer could actually cover a wallet-refund clawback —
      // organizerWalletDebt alone reads as "$0.00" (misleadingly "nothing
      // owed/available") even when the organizer has real pending/available
      // earnings a clawback would eventually be deducted against.
      Promise.all(organizerIds.map(async (id) => [id, await getOrganizerAvailableBalance(id)] as const)),
    ]);
  } catch (err) {
    if (err instanceof OrganizerTransactionRateUnavailableError) {
      return NextResponse.json(
        { error: { code: err.code, message: "Exchange rates are temporarily unavailable. Please try again shortly." } },
        { status: 503, headers: { "Cache-Control": "private, no-store" } },
      );
    }
    throw err;
  }
  const [organizers, organizerBalances] = organizersAndBalances;
  const organizerById = new Map(organizers.map((o) => [o.id, o]));
  const organizerBalanceById = new Map(organizerBalances);

  const data = await Promise.all(
    requests.map(async (r) => {
      const entity = await describeEntity(r.entityType, r.entityId);
      const organizer = r.organizerId ? organizerById.get(r.organizerId) : null;
      const balance = r.organizerId ? organizerBalanceById.get(r.organizerId) : null;
      return {
        id: r.id,
        entityType: r.entityType,
        entityId: r.entityId,
        status: r.status,
        reason: r.reason,
        requestedByRole: r.requestedByRole,
        requestedAmount: formatMoney(Number(r.requestedAmount), r.currency),
        requestedAmountRaw: Number(r.requestedAmount),
        approvedAmount: r.approvedAmount ? formatMoney(Number(r.approvedAmount), r.currency) : null,
        currency: r.currency,
        gateway: r.gateway,
        createdAt: r.createdAt.toISOString(),
        organizerDecisionAt: r.organizerDecisionAt?.toISOString() ?? null,
        adminDecisionAt: r.adminDecisionAt?.toISOString() ?? null,
        refundedAt: r.refundedAt?.toISOString() ?? null,
        failureReason: r.failureReason,
        organizerName: organizer?.name ?? null,
        // Always USD by design (see OrgUpgradeCheckoutPanel / the wallet
        // fields elsewhere) — not the refund's own currency, so left as a
        // plain $ figure rather than run through formatMoney.
        organizerWalletDebt: organizer ? Number(organizer.organizerWalletDebt) : null,
        // Total USD the organizer could actually draw on to cover a wallet
        // clawback — settled/available revenue plus what's still pending
        // (not yet in a completed payout period), already net of any
        // existing wallet debt (see getOrganizerAvailableBalance).
        organizerAvailableBalance: balance ? balance.availableBalance : null,
        organizerPendingBalance: balance ? balance.pendingBalance : null,
        festivalId: entity?.festivalId ?? null,
        festivalName: entity?.festivalName ?? null,
        festivalSlug: entity?.festivalSlug ?? null,
        requesterName: entity?.requesterName ?? null,
        requesterEmail: entity?.requesterEmail ?? null,
        summary: entity?.summary ?? null,
        protected: entity?.protected ?? null,
        purchasedAt: entity?.purchasedAt ?? null,
        fullAmount: entity?.fullAmount ?? null,
      };
    }),
  );

  const filtered = festivalId ? data.filter((r) => r.festivalId === festivalId) : data;
  return NextResponse.json({ data: festivalId ? filtered.slice(0, 200) : filtered });
}
