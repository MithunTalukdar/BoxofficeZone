import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";
import { getPlatformSettings } from "@/lib/platform-settings";
import { normalizePlanTier, resolveTicketFeePct } from "@/lib/server/ticket-fee";
import { resolveSubmissionFeePct } from "@/lib/server/submission-fee";
import { getPaymentProcessingConfig } from "@/lib/server/payment-processing";
import { getOnDemandPayoutConfig } from "@/lib/server/on-demand-payout";

// Read-only pricing context for the organizer's "Setup → Pricing Settings"
// tab: their current plan tier and the BoxOfficeZone ticket + submission
// fees for each tier (with any admin-set per-organizer override folded in).
export async function GET() {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const [settings, user, paymentProcessing, onDemandPayout] = await Promise.all([
    getPlatformSettings(prisma),
    prisma.user.findUnique({
      where: { id: session!.user.id },
      select: { organizerMembership: true, organizerTicketFeePct: true, organizerSubmissionFeePct: true },
    }),
    getPaymentProcessingConfig(prisma),
    getOnDemandPayoutConfig(prisma),
  ]);

  const tier = normalizePlanTier(user?.organizerMembership);
  const ticketOverride = user?.organizerTicketFeePct != null ? Number(user.organizerTicketFeePct) : null;
  const submissionOverride = user?.organizerSubmissionFeePct != null ? Number(user.organizerSubmissionFeePct) : null;
  const ticketPro = Number(settings.ticketFeeProPct);
  const ticketPremium = Number(settings.ticketFeePremiumPct);
  const submissionPro = Number(settings.submissionFeeProPct);
  const submissionPremium = Number(settings.submissionFeePremiumPct);

  return NextResponse.json({
    data: {
      tier,
      hasOverride: ticketOverride != null || submissionOverride != null,
      ticketFee: {
        standard: 0,
        pro: ticketOverride != null && tier === "pro" ? ticketOverride : ticketPro,
        premium: ticketOverride != null && tier === "premium" ? ticketOverride : ticketPremium,
      },
      submissionFee: {
        standard: 0,
        pro: submissionOverride != null && tier === "pro" ? submissionOverride : submissionPro,
        premium: submissionOverride != null && tier === "premium" ? submissionOverride : submissionPremium,
      },
      effectiveTicketFeePct: resolveTicketFeePct({ tier, organizerOverridePct: ticketOverride, proPct: ticketPro, premiumPct: ticketPremium }),
      effectiveSubmissionFeePct: resolveSubmissionFeePct({ tier, organizerOverridePct: submissionOverride, proPct: submissionPro, premiumPct: submissionPremium }),
      paymentProcessing,
      onDemandPayout,
    },
  });
}
