import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { createNotification } from "@/lib/notifications";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { isDiscountCodeUsable } from "@/lib/discount-code";
import { sendSubmissionEmails } from "@/lib/server/submission-emails";
import { purchaseMembership, MembershipActionError } from "@/lib/server/membership-actions";
import { getMembershipPricing } from "@/lib/server/pricing";
import { getFestivalSubmissionFeePct } from "@/lib/server/submission-fee";
import { allocateTrackingCode } from "@/lib/server/submission-tracking";
import { resolveSubmissionProtection } from "@/lib/server/submission-protection";
import { settleOrganizerDebtFromRevenue } from "@/lib/server/organizer-wallet";
import { getExchangeRate } from "@/lib/server/geo-currency";
import { parseCurrencyCode } from "@/lib/currency";
import { notifyDiscountCodeRedeemed } from "@/lib/server/discount-code-emails";
import { submissionOrder, orderRejected, confirmSubmissionPayPal, confirmSubmissionRazorpay } from "@/lib/server/submission-order";
import { PayPalError } from "@/lib/paypal";
import { RazorpayError } from "@/lib/razorpay";
import { missingRequiredSubmissionAnswers, snapshotSubmissionFormAnswers, type SubmissionCustomQuestion } from "@/lib/submission-form-config";
import { projectEligibilityError, submissionRound } from "@/lib/server/submission-eligibility";
import { festivalDirectLinkOr } from "@/lib/server/public-festivals";
import { effectiveStudentFee, studentEligibilityError, checkStudentIdImage } from "@/lib/student-fee";

const bodySchema = z.object({
  projectId: z.string().min(1),
  festivalId: z.string().min(1),
  categoryId: z.string().min(1),
  // Which round of this category the submitter picked — determines both the
  // fee (a category can price each deadline differently, see
  // CategoryDeadlinePrice) and the deadline gate below. Optional for older
  // clients; omitted, the category's latest linked round and flat fee are
  // used, same as before per-deadline pricing existed.
  deadlineId: z.string().optional(),
  tier: z.enum(["Standard", "Pro", "Premium"]).optional().default("Standard"),
  // Submitting at the Student rate — requires the institute ID card image below (re-checked here, never
  // trusted from the client). Required for Student Project Only categories.
  asStudent: z.boolean().optional().default(false),
  studentIdImage: z.string().optional(),
  studentIdFilename: z.string().max(200).optional(),
  coverLetter: z.string().optional(),
  // Answers to this festival's SubmissionForm.customQuestions (question id ->
  // answer) — see src/lib/submission-form-config.ts. Re-sent on every
  // per-category request in a cart item, same as coverLetter, and
  // independently re-validated against the required questions below rather
  // than trusting SubmitToFestivalModal's own client-side gate.
  customFormAnswers: z.record(z.string(), z.string()).optional().default({}),
  discountCode: z.string().optional(),
  // Sent by the client on exactly one category request when the invited
  // project has an active, single-use invitation discount — the client
  // decides which one category carries it (so the UI and the actual charge
  // agree on which category's fee gets discounted), but the server still
  // independently re-derives the invite and its percent, and atomically
  // consumes it, so this is only ever a "try to apply it here" hint.
  applyInvitationDiscount: z.boolean().optional().default(false),
  // Sent once per checkout batch (the client only includes this on the
  // first category's request) when the creator bundled a membership
  // upgrade with their submission for the discounted per-order rate.
  membershipUpgrade: z
    .object({
      tier: z.enum(["Pro", "Premium"]),
      paidVia: z.enum(["razorpay", "paypal"]),
    })
    .optional(),
  // The verified Razorpay payment or captured PayPal order this submission
  // fee was actually charged against (see submissions/razorpay/verify and
  // submissions/paypal/capture) — a single checkout can create several
  // Submission rows off one payment (one per cart item x category, like
  // TicketOrder rows sharing a bookingRef), so every row gets the same
  // reference. Both omitted for free submissions.
  razorpayOrderId: z.string().optional(),
  razorpayPaymentId: z.string().optional(),
  // Required alongside razorpayOrderId/razorpayPaymentId whenever a payment
  // is actually being claimed — without it this endpoint can't verify the
  // payment really happened (see the verification block below).
  razorpaySignature: z.string().optional(),
  paypalOrderId: z.string().optional(),
  paypalCaptureId: z.string().optional(),
  // Required whenever the chosen category has FestivalCategory.password set
  // (checked below) — never trust the client's claim that it's "correct",
  // always compare against the real stored value.
  categoryPassword: z.string().optional(),
});

const MEMBERSHIP_TIER_RANK: Record<string, number> = { free: 0, pro: 1, premium: 2 };

class SubmissionPaymentRequiredError extends Error {}
// Distinct from SubmissionPaymentRequiredError: a payment reference was
// supplied and is genuinely valid, but no unclaimed SubmissionPaymentBatchItem
// exists for this exact (project, festival, category, tier) under it — either
// the order was never priced for this category, or another request already
// claimed it. See the create-order routes and submission-pricing.ts.
class SubmissionPaymentClaimError extends Error {}
class PromotionUnavailableError extends Error {}

export async function POST(request: Request) {
  const { session, creatorId, isTeamMember, error } = await requireCreatorAccess("submissions", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const { projectId, festivalId, categoryId, deadlineId, tier, asStudent, studentIdImage, studentIdFilename, coverLetter, customFormAnswers, discountCode, applyInvitationDiscount, membershipUpgrade, razorpayOrderId, razorpayPaymentId, razorpaySignature, paypalOrderId, categoryPassword } = parsed.data;

  // Buying/upgrading a plan is the account owner's call, never a team member's.
  if (isTeamMember && membershipUpgrade) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Only the account owner can upgrade the plan." } },
      { status: 403 },
    );
  }

  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project || project.suspended || project.creatorId !== creatorId!) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, { status: 404 });
  }

  const festival = await prisma.festival.findFirst({ where: { id: festivalId, OR: festivalDirectLinkOr() } });
  if (!festival || !festival.acceptSubmissions || (festival.openDate && festival.openDate > new Date()) || festival.approvalStatus !== "approved" || festival.suspended) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "This festival is not accepting submissions." } },
      { status: 400 },
    );
  }

  // Never trust SubmitToFestivalModal's own client-side "don't add to cart
  // until required questions are answered" gate — re-check server-side
  // against the festival's live SubmissionForm before the submission is
  // created at all.
  const submissionForm = await prisma.submissionForm.findUnique({ where: { festivalId: festival.id } });
  const submissionQuestions = (submissionForm?.customQuestions ?? []) as unknown as SubmissionCustomQuestion[];
  if (missingRequiredSubmissionAnswers(submissionQuestions, customFormAnswers)) {
    return NextResponse.json(
      { error: { code: "MISSING_REQUIRED_ANSWERS", message: "Answer this festival's required submission questions before continuing." } },
      { status: 400 },
    );
  }
  const submissionFormAnswers = snapshotSubmissionFormAnswers(submissionQuestions, customFormAnswers);

  const category = await prisma.festivalCategory.findUnique({
    where: { id: categoryId },
    include: { deadlinePrices: deadlineId ? { where: { deadlineId } } : false },
  });
  if (!category || category.festivalId !== festival.id) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Category does not belong to this festival." } },
      { status: 400 },
    );
  }

  // Category password gate — previously captured by the edit form and saved,
  // but never actually checked here, so it had no effect at all.
  if (category.password && category.password !== categoryPassword) {
    return NextResponse.json(
      { error: { code: "INVALID_CATEGORY_PASSWORD", message: "That category password is incorrect." } },
      { status: 403 },
    );
  }

  const eligibilityError = projectEligibilityError(category, project);
  if (eligibilityError) return NextResponse.json({ error: eligibilityError }, { status: 400 });

  const existing = await prisma.submission.findFirst({ where: { projectId, festivalId, categoryId } });
  if (existing) {
    return NextResponse.json(
      { error: { code: "CONFLICT", message: "This project has already been submitted to this category." } },
      { status: 409 },
    );
  }

  // An explicit per-deadline override wins for whichever fee field it sets;
  // any field it leaves blank falls back to the category's own flat fee —
  // same fallback rule as the public price display in festival-mapper.ts.
  const priceOverride = category.deadlinePrices && category.deadlinePrices.length > 0 ? category.deadlinePrices[0] : null;

  // Student rule: Student Project Only categories take student creators only, and anyone submitting at the
  // Student rate must attach a picture of their institute ID card (checked before any payment is verified).
  const studentProblem = studentEligibilityError(category, priceOverride, asStudent);
  if (studentProblem) {
    return NextResponse.json({ error: { code: "STUDENT_ONLY", message: studentProblem } }, { status: 400 });
  }
  if (asStudent) {
    const idProblem = checkStudentIdImage(studentIdImage);
    if (idProblem) {
      return NextResponse.json({ error: { code: "STUDENT_ID_REQUIRED", message: idProblem } }, { status: 400 });
    }
  }

  const tierFee =
    asStudent
      ? effectiveStudentFee(category, priceOverride)
      : tier === "Premium"
      ? priceOverride?.premiumFee || category.premiumFee
      : tier === "Pro"
        ? priceOverride?.proFee || category.proFee
        : priceOverride?.standardFee || category.standardFee;
  const baseFee = Number(tierFee) || 0;

  let discountAmount = 0;
  let appliedCode: string | null = null;
  let redeemedCode: { id: string; type: string; value: unknown; isDeadlineWaiver: boolean; extendDays: number | null } | null = null;
  if (discountCode) {
    const code = await prisma.discountCode.findUnique({
      where: { festivalId_code: { festivalId, code: discountCode.toUpperCase() } },
    });
    // isDiscountCodeUsable requires status === "active" — a Deadline Waiver
    // code sits at "pending_admin" (or "rejected") until an admin approves
    // it (see POST /api/v1/organizer/discount-codes), so an unapproved one
    // is never usable here, same as any other inactive code.
    if (code && isDiscountCodeUsable(code, "submissions")) {
      discountAmount = code.type === "percentage" ? (baseFee * Number(code.value)) / 100 : Math.min(Number(code.value), baseFee);
      appliedCode = code.code;
      redeemedCode = { id: code.id, type: code.type, value: code.value, isDeadlineWaiver: code.isDeadlineWaiver, extendDays: code.extendDays };
    }
  }

  const round = await submissionRound(prisma, category, festival.submissionCloseDate, deadlineId, redeemedCode);
  if (round.error) return NextResponse.json({ error: round.error }, { status: 400 });

  // A category-scoped invitation discount can also reduce the fee to zero —
  // peeked here (read-only) purely to decide whether payment verification
  // below is even required. The atomic consume-it-once logic still lives
  // inside the transaction below; this estimate only ever under-counts the
  // discount (never over-counts), so at worst we verify a payment that
  // turns out not to have been strictly necessary — never the reverse.
  let invitationDiscountEstimate = 0;
  if (applyInvitationDiscount) {
    const invite = await prisma.festivalInvite.findUnique({ where: { festivalId_projectId: { festivalId, projectId } } });
    if (invite && invite.status === "active") {
      invitationDiscountEstimate = (baseFee * Number(invite.discountPercent)) / 100;
    }
  }
  const estimatedFee = Math.round(Math.max(0, baseFee - discountAmount - invitationDiscountEstimate) * 100) / 100;

  // A plan that includes Submission Protection for free (admin setting) covers
  // this submission without any add-on fee. A paid add-on is instead recorded on the
  // claimed payment line below — never taken from a client-sent flag.
  const premiumProtection = (await resolveSubmissionProtection(prisma, creatorId!, {
    requested: false,
    upgradeTier: membershipUpgrade?.tier ?? null,
  })).freeByPlan;

  const account = await prisma.user.findUniqueOrThrow({ where: { id: creatorId! }, select: { creatorMembership: true } });
  const currentLevel = MEMBERSHIP_TIER_RANK[account.creatorMembership ?? "free"] ?? 0;
  const requestedLevel = MEMBERSHIP_TIER_RANK[tier.toLowerCase()] ?? 0;
  const needsOrder = estimatedFee > 0 || !!membershipUpgrade || (!asStudent && requestedLevel > currentLevel);
  let verifiedPaypalCaptureId: string | null = null;
  let verifiedOrderId: string | null = null;
  // Pre-fetch FX rate before capturing any gateway payment or opening the DB
  // transaction so a rate outage never settles organizer debt at a wrong 1:1 rate.
  const festivalCurrency = parseCurrencyCode(festival.currency);
  const preFetchedUsdRate = festivalCurrency === "USD" ? 1 : await getExchangeRate(festivalCurrency, "USD");
  if (estimatedFee > 0 && (!preFetchedUsdRate || !Number.isFinite(preFetchedUsdRate) || preFetchedUsdRate <= 0)) {
    return NextResponse.json(
      { error: { code: "RATE_UNAVAILABLE", message: "Could not confirm the exchange rate. Please retry." } },
      { status: 503 },
    );
  }

  if (needsOrder) {
    const gateway = razorpayPaymentId ? "razorpay" : "paypal";
    const orderId = razorpayPaymentId ? razorpayOrderId : paypalOrderId;
    if (!orderId) {
      return NextResponse.json({ error: { code: "PAYMENT_REQUIRED", message: "Payment is required for this order." } }, { status: 402 });
    }
    const order = await submissionOrder(creatorId!, gateway, orderId);
    if (!order || (isTeamMember && order.upgradeTier)) return orderRejected();
    if (membershipUpgrade && (order.upgradeTier !== membershipUpgrade.tier || membershipUpgrade.paidVia !== gateway || order.upgradeClaimed)) {
      return orderRejected();
    }
    const bundledLevel = MEMBERSHIP_TIER_RANK[order.upgradeTier?.toLowerCase() ?? "free"] ?? 0;
    if (!asStudent && requestedLevel > Math.max(currentLevel, bundledLevel)) return orderRejected();
    const line = await prisma.submissionPaymentBatchItem.findFirst({
      where: { batchId: order.id, projectId, festivalId, categoryId, tier, claimed: false },
      select: { expectedFee: true },
    });
    if (!line || Math.round(Number(line.expectedFee) * 100) !== Math.round(estimatedFee * 100)) return orderRejected();
    try {
      if (gateway === "razorpay") {
        await confirmSubmissionRazorpay(order, razorpayPaymentId!, razorpaySignature ?? "");
      } else {
        verifiedPaypalCaptureId = (await confirmSubmissionPayPal(order)).captureId;
      }
    } catch (err) {
      if (err instanceof PayPalError || err instanceof RazorpayError) {
        return NextResponse.json({ error: { code: "PAYMENT_UNVERIFIED", message: "Payment could not be confirmed." } }, { status: err.status });
      }
      throw err;
    }
    verifiedOrderId = order.id;
  }

  // The findFirst above is only an early, friendly rejection — it reads before
  // this transaction writes, so two identical requests arriving together (the
  // checkout fires one per cart item x category, in parallel) can both pass it.
  // The @@unique on (projectId, festivalId, categoryId) is what actually
  // settles it; a loser lands here as P2002 and gets the same 409.
  let txResult;
  try {
    txResult = await prisma.$transaction(async (tx) => {
      // A project-specific invitation discount, re-derived server-side (never
      // trusted from the client) from the (festivalId, projectId) pair.
      // Single-use: only attempted when the client flags this one category
      // request as the one carrying it, and only actually applied if the
      // atomic status flip (active -> used) below wins — guarding against a
      // race where two requests try to consume the same invite at once.
      let invitationId: string | null = null;
      let invitationDiscountAmount = 0;
      let invitationDiscountPercent: number | undefined;
      if (applyInvitationDiscount) {
        const invite = await tx.festivalInvite.findUnique({
          where: { festivalId_projectId: { festivalId, projectId } },
        });
        if (invite && invite.status === "active") {
          const consumed = await tx.festivalInvite.updateMany({
            where: { id: invite.id, status: "active" },
            data: { status: "used", usedAt: new Date() },
          });
          if (consumed.count === 1) {
            invitationId = invite.id;
            invitationDiscountPercent = Number(invite.discountPercent);
            invitationDiscountAmount = (baseFee * invitationDiscountPercent) / 100;
          }
        }
      }

      const totalDiscount = discountAmount + invitationDiscountAmount;
      const fee = Math.round(Math.max(0, baseFee - totalDiscount) * 100) / 100;

      // Guards a narrow race: the pre-transaction estimatedFee assumed the
      // invitation discount above would apply, but its atomic consume just
      // lost (a duplicate/racing request for this same project+festival
      // already used it) — so the real fee came back higher than expected,
      // and payment verification was never run. Refuse rather than create
      // an unpaid "paid" submission; the client can retry once the account
      // reflects the invite as used, at which point it'll correctly no
      // longer try to apply it.
      if (fee > 0 && !verifiedOrderId) {
        throw new SubmissionPaymentRequiredError();
      }

      // Close the trust-boundary gap: a verified payment reference only
      // proves *some* real payment happened, never that it was ever priced to
      // cover this category — and without this, the very same reference could
      // otherwise be replayed across unlimited Submission rows. Claim exactly
      // one matching, still-unclaimed SubmissionPaymentBatchItem (created by
      // the create-order route from the server's own cart pricing) before a
      // fee-bearing Submission is allowed to exist against this order.
      let claimedBatchItemId: string | null = null;
      let claimedProtection = false;
      if (verifiedOrderId) {
        const claimItem = await tx.submissionPaymentBatchItem.findFirst({
          where: { batchId: verifiedOrderId, claimed: false, projectId, festivalId, categoryId, tier, expectedFee: fee },
        });
        if (membershipUpgrade) {
          const upgrade = await tx.submissionPaymentBatch.updateMany({
            where: { id: verifiedOrderId, upgradeTier: membershipUpgrade.tier, upgradeClaimed: false },
            data: { upgradeClaimed: true },
          });
          if (upgrade.count !== 1) throw new SubmissionPaymentClaimError();
        }
        if (!claimItem) {
          throw new SubmissionPaymentClaimError();
        }
        const claim = await tx.submissionPaymentBatchItem.updateMany({
          where: { id: claimItem.id, claimed: false },
          data: { claimed: true, claimedAt: new Date() },
        });
        if (claim.count !== 1) {
          throw new SubmissionPaymentClaimError();
        }
        claimedBatchItemId = claimItem.id;
        claimedProtection = claimItem.protection;
      }

      // BoxOfficeZone's cut of the submission fee — always borne by the
      // organizer, never surcharged to the creator. 0 for free submissions
      // and Standard-tier hosts.
      const feePct = fee > 0 ? await getFestivalSubmissionFeePct(tx, festival) : 0;
      const platformFeeAmount = Math.round(((fee * feePct) / 100) * 100) / 100;
      const organizerNet = Math.round((fee - platformFeeAmount) * 100) / 100;

      // The festival's own tracking sequence (prefix + per-festival number),
      // taken inside the transaction so a rolled-back submission gives its
      // number back instead of leaving a hole.
      const trackingCode = await allocateTrackingCode(tx, festivalId);

      const created = await tx.submission.create({
        data: {
          projectId,
          festivalId,
          categoryId,
          creatorId: creatorId!,
          organizerId: festival.organizerId,
          submissionStatus: "In Consideration",
          selectionStatus: "Under Review",
          ...(asStudent
            ? { isStudentSubmission: true, studentIdImage: studentIdImage!, studentIdFilename: studentIdFilename || null, studentIdStatus: "pending" }
            : {}),
          country: project.country,
          city: project.city,
          totalPaid: fee,
          currency: festival.currency,
          // Drives the withdrawal refund rate: covered submissions refund 100%.
          submissionProtection: premiumProtection || claimedProtection,
          paidVia: fee > 0 && razorpayPaymentId ? "razorpay" : fee > 0 && verifiedPaypalCaptureId ? "paypal" : null,
          razorpayOrderId: fee > 0 ? (razorpayOrderId ?? null) : null,
          razorpayPaymentId: fee > 0 ? (razorpayPaymentId ?? null) : null,
          paypalOrderId: fee > 0 ? (paypalOrderId ?? null) : null,
          // The id PayPal itself returned for this order's capture, not the
          // client's claimed paypalCaptureId — see the verification block
          // above.
          paypalCaptureId: fee > 0 ? verifiedPaypalCaptureId : null,
          platformFeePct: feePct,
          platformFeeAmount,
          organizerNet,
          trackingCode,
          deadlineAt: round.deadline,
          deadlineLabel: round.title,
          notes: coverLetter?.trim() || null,
          submissionFormAnswers: submissionFormAnswers.length > 0 ? submissionFormAnswers : undefined,
          discountCode: appliedCode,
          discountAmount: appliedCode || invitationId ? totalDiscount : null,
          invitationId,
          categoryFees: {
            create: [{ categoryName: category.name, amount: fee, sortOrder: 0 }],
          },
        },
      });

      if (claimedBatchItemId) {
        await tx.submissionPaymentBatchItem.update({ where: { id: claimedBatchItemId }, data: { submissionId: created.id } });
      }

      // Real submission revenue for the organizer, net of the BoxOfficeZone
      // fee, pays down any outstanding "Pay Later" wallet debt first.
      if (organizerNet > 0 && preFetchedUsdRate && preFetchedUsdRate > 0) {
        await settleOrganizerDebtFromRevenue(tx, festival.organizerId, Math.round(organizerNet * preFetchedUsdRate * 100) / 100);
      }
      if (appliedCode && redeemedCode) {
        const consumed = await tx.discountCode.updateMany({
          where: {
            id: redeemedCode.id, festivalId, code: appliedCode, status: "active",
            appliesTo: { in: ["submissions", "both"] },
            OR: [{ maxUses: null }, { currentUses: { lt: tx.discountCode.fields.maxUses } }],
            AND: [{ OR: [{ expiryDate: null }, { expiryDate: { gte: new Date() } }] }],
            type: redeemedCode.type, value: Number(redeemedCode.value),
            isDeadlineWaiver: redeemedCode.isDeadlineWaiver, extendDays: redeemedCode.extendDays,
          },
          data: { currentUses: { increment: 1 } },
        });
        if (consumed.count !== 1) throw new PromotionUnavailableError();
      }

      await logActivity(tx, {
        action: "submission.create",
        actor: { id: session!.user.id, role: "creator", name: session!.user.name, email: session!.user.email },
        entityType: "Submission",
        entityId: created.id,
        summary: `${session!.user.name} submitted "${project.title}" to ${category.name} at ${festival.name}.`,
        metadata: { festivalId, categoryId, tier, totalPaid: fee },
        request: requestMeta(await headers()),
      });

      return { submission: created, invitationDiscountAmount, invitationDiscountPercent };
    });
  } catch (err) {
    if (typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002") {
      return NextResponse.json(
        { error: { code: "CONFLICT", message: "This project has already been submitted to this category." } },
        { status: 409 },
      );
    }
    if (err instanceof PromotionUnavailableError) {
      return NextResponse.json({ error: { code: "COUPON_UNAVAILABLE", message: "The discount is no longer available." } }, { status: 409 });
    }
    if (err instanceof SubmissionPaymentRequiredError) {
      return NextResponse.json(
        { error: { code: "PAYMENT_REQUIRED", message: "Payment is required for this category. Please try again." } },
        { status: 402 },
      );
    }
    if (err instanceof SubmissionPaymentClaimError) {
      return NextResponse.json(
        { error: { code: "PAYMENT_NOT_APPLICABLE", message: "This payment doesn't cover this category, or has already been used. Please start checkout again." } },
        { status: 402 },
      );
    }
    throw err;
  }
  const { submission, invitationDiscountAmount, invitationDiscountPercent } = txResult;

  await createNotification(prisma, {
    userId: festival.organizerId,
    source: "System",
    title: "New Submission Received",
    body: `"${project.title}" was submitted to ${category.name} at ${festival.name}.${asStudent ? " It is a student submission — review the attached institute ID in your submissions list." : ""}`,
    audience: "organizer",
    category: "new_submissions",
  });

  if (membershipUpgrade) {
    const requestedPlanId = membershipUpgrade.tier.toLowerCase() as "pro" | "premium";
    const current = await prisma.user.findUnique({ where: { id: creatorId! }, select: { creatorMembership: true } });
    const currentRank = MEMBERSHIP_TIER_RANK[current?.creatorMembership ?? "free"] ?? 0;
    // Guards against double-purchasing: the client sends this payload once
    // per checkout batch, but if it ever arrives more than once (retry,
    // multiple categories), only act while the account is still below the
    // requested tier.
    if (currentRank < MEMBERSHIP_TIER_RANK[requestedPlanId]) {
      try {
        const creatorPricing = await getMembershipPricing("creator");
        await purchaseMembership(creatorId!, "creator", {
          planId: requestedPlanId,
          billing: "monthly",
          paidVia: membershipUpgrade.paidVia,
          amountOverride: creatorPricing[requestedPlanId].monthly,
        });
      } catch (err) {
        if (!(err instanceof MembershipActionError)) throw err;
        console.error("Failed to apply bundled membership upgrade during submission", err);
      }
    }
  }

  const [creator, organizer] = await Promise.all([
    prisma.user.findUnique({ where: { id: creatorId! }, select: { name: true, email: true } }),
    prisma.user.findUnique({ where: { id: festival.organizerId }, select: { name: true, email: true } }),
  ]);
  if (creator && organizer) {
    await sendSubmissionEmails({
      submission, project, festival, category, creator, organizer, tier,
      couponAmount: discountAmount || undefined,
      invitationAmount: invitationDiscountAmount || undefined,
      invitationDiscountPercent,
    }).catch((err) => console.error("Failed to send submission emails", err));

    if (appliedCode && redeemedCode) {
      notifyDiscountCodeRedeemed({
        organizer: { id: festival.organizerId, name: organizer.name, email: organizer.email },
        code: appliedCode,
        type: redeemedCode.type,
        value: Number(redeemedCode.value),
        isWaiver: redeemedCode.isDeadlineWaiver,
        redeemerName: creator.name,
        context: `"${project.title}" — ${category.name}`,
        festivalName: festival.name,
      }).catch((err) => console.error("[submissions] discount code notification failed:", err));
    }
  }

  return NextResponse.json({ data: { ...submission, studentIdImage: undefined } }, { status: 201 });
}
