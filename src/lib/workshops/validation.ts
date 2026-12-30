import { z } from "zod";
import {
  WORKSHOP_CATEGORIES,
  WORKSHOP_CERTIFICATE_RULES,
  WORKSHOP_CERTIFICATE_TYPES,
  WORKSHOP_DELIVERY_STYLES,
  WORKSHOP_FORMATS,
  WORKSHOP_MODES,
  WORKSHOP_PAYOUT_METHODS,
  WORKSHOP_SKILL_LEVELS,
  WORKSHOP_STATUSES,
} from "./constants";

const categoryNames = WORKSHOP_CATEGORIES.map((c) => c.category) as [string, ...string[]];
const payoutMethodValues = WORKSHOP_PAYOUT_METHODS.map((m) => m.value) as [string, ...string[]];
const deliveryStyleValues = WORKSHOP_DELIVERY_STYLES.map((d) => d.value) as [string, ...string[]];
const certRuleValues = WORKSHOP_CERTIFICATE_RULES.map((r) => r.value) as [string, ...string[]];

const safeUrlSchema = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || v.startsWith("https://") || v.startsWith("http://") || (v.startsWith("/") && !v.startsWith("//")),
    "Enter a valid http(s) or relative path URL."
  );

export const providerProfileSchema = z.object({
  displayName: z.string().trim().min(2).max(120),
  providerType: z.enum(["individual", "trainer", "institution", "organization"]).default("individual"),
  designation: z.string().trim().max(120).optional().nullable(),
  bio: z.string().trim().max(3000).optional().nullable(),
  profileImage: safeUrlSchema.optional().nullable(),
  contactEmail: z.string().trim().email().max(180),
  contactPhone: z.string().trim().max(40).optional().nullable(),
  websiteUrl: safeUrlSchema.optional().nullable(),
  credentials: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(140),
        issuer: z.string().trim().max(140).optional(),
        year: z.string().trim().max(12).optional(),
      })
    )
    .max(20)
    .default([]),
  payoutMethod: z.enum(payoutMethodValues).default("bank_transfer"),
  payoutDetails: z.string().trim().max(1000).optional().nullable(),
});

export const sessionInputSchema = z.object({
  title: z.string().trim().min(2).max(140),
  description: z.string().trim().max(1000).optional().nullable(),
  startAt: z.string().datetime(),
  endAt: z.string().datetime(),
  meetingLink: safeUrlSchema.optional().nullable(),
  venueNote: z.string().trim().max(240).optional().nullable(),
});

export const ticketTypeInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(600).optional().nullable(),
  price: z.number().finite().min(0).max(1_000_000),
  currency: z.string().trim().length(3).default("USD"),
  capacity: z.number().int().min(1).max(100_000),
  maxPerBooking: z.number().int().min(1).max(500).default(10),
  allowTransfer: z.boolean().default(false),
  isGroupTier: z.boolean().default(false),
  saleStartAt: z.string().datetime().optional().nullable(),
  saleEndAt: z.string().datetime().optional().nullable(),
});

export const discountCodeInputSchema = z.object({
  code: z.string().trim().min(3).max(32).transform((v) => v.toUpperCase()),
  type: z.enum(["percentage", "fixed"]).default("percentage"),
  value: z.number().finite().min(0).max(100_000),
  maxUses: z.number().int().min(1).max(100_000).optional().nullable(),
  expiresAt: z.string().datetime().optional().nullable(),
  isActive: z.boolean().default(true),
});

export const createWorkshopSchema = z.object({
  title: z.string().trim().min(4).max(160),
  description: z.string().trim().max(8000).default(""),
  learningObjectives: z.string().trim().max(4000).default(""),
  whatYouWillLearn: z.string().trim().max(4000).default(""),
  topicsCovered: z.string().trim().max(4000).default(""),
  rulesAndRegulations: z.string().trim().max(5000).default(""),
  category: z.enum(categoryNames),
  subject: z.string().trim().max(120).default(""),
  formatType: z.enum(WORKSHOP_FORMATS).default("Master Class"),
  skillLevel: z.enum(WORKSHOP_SKILL_LEVELS).default("All Levels"),
  mode: z.enum(WORKSHOP_MODES).default("Online / Virtual"),
  targetAudience: z.enum(["creator", "organizer", "all"]).default("all"),
  deliveryStyle: z.enum(deliveryStyleValues).default("both"),
  prerequisiteRequired: z.boolean().default(false),
  prerequisiteDetails: z.string().trim().max(1000).optional().nullable(),
  coverImage: safeUrlSchema.optional().nullable(),
  promoMediaUrl: safeUrlSchema.optional().nullable(),
  gallery: z.array(safeUrlSchema).max(20).default([]),
  speakers: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(120),
        designation: z.string().trim().max(140).optional(),
        image: safeUrlSchema.optional(),
      })
    )
    .max(20)
    .default([]),
  minAge: z.number().int().min(0).max(100).optional().nullable(),
  language: z.string().trim().min(2).max(60).default("English"),
  instructorIsDelivering: z.boolean().default(true),
  hasGuestSpeakers: z.boolean().default(false),
  hasAssignments: z.boolean().default(false),
  hasFeedback: z.boolean().default(true),
  hasQaSession: z.boolean().default(true),
  hasRecordings: z.boolean().default(false),
  hasLearningMaterials: z.boolean().default(false),
  certificateIncluded: z.boolean().default(false),
  certificateType: z.enum(WORKSHOP_CERTIFICATE_TYPES).default("Certificate of Attendance"),
  certificateRule: z.enum(certRuleValues).default("attendance_complete"),
  minAttendancePct: z.number().int().min(0).max(100).default(75),
  authorizedSignature: z.string().trim().max(120).optional().nullable(),
  venueName: z.string().trim().max(180).optional().nullable(),
  venueAddress: z.string().trim().max(600).optional().nullable(),
  meetingLink: safeUrlSchema.optional().nullable(),
  timezone: z.string().trim().max(80).default("Asia/Kolkata"),
  durationMinutes: z.number().int().min(15).max(10_000).default(120),
  startAt: z.string().datetime().optional().nullable(),
  endAt: z.string().datetime().optional().nullable(),
  registrationCloseAt: z.string().datetime().optional().nullable(),
  currency: z.string().trim().length(3).default("USD"),
  sessions: z.array(sessionInputSchema).max(50).default([]),
  ticketTypes: z.array(ticketTypeInputSchema).max(20).default([]),
  discountCodes: z.array(discountCodeInputSchema).max(30).default([]),
});

export const updateWorkshopSchema = createWorkshopSchema.partial().extend({
  nextStatus: z.enum(WORKSHOP_STATUSES).optional(),
});

export const workshopBookingSchema = z.object({
  ticketTypeId: z.string().trim().min(1),
  attendeeName: z.string().trim().min(2).max(120),
  attendeeEmail: z.string().trim().email().max(180),
  attendeePhone: z.string().trim().max(40).optional().nullable(),
  country: z.string().trim().max(100).default(""),
  city: z.string().trim().max(100).default(""),
  seats: z.number().int().min(1).max(200).default(1),
  discountCode: z.string().trim().max(32).optional().nullable(),
  emailProof: z.string().trim().max(140).optional().nullable(),
  groupMembers: z
    .array(
      z.object({
        fullName: z.string().trim().min(2).max(120),
        email: z.string().trim().email().max(180),
        phone: z.string().trim().max(40).optional().nullable(),
      })
    )
    .max(200)
    .optional(),
  additionalAnswers: z
    .object({
      professionRole: z.string().trim().max(200).optional(),
      organization: z.string().trim().max(200).optional(),
      experienceLevel: z.string().trim().max(120).optional(),
      areaOfInterest: z.string().trim().max(200).optional(),
      whyAttending: z.string().trim().max(1000).optional(),
      expectToLearn: z.string().trim().max(1000).optional(),
      instructorQuestions: z.string().trim().max(1000).optional(),
    })
    .default({}),
});

export const waitlistSchema = z.object({
  ticketTypeId: z.string().trim().optional().nullable(),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  seatsWanted: z.number().int().min(1).max(100).default(1),
});

export const attendanceUpdateSchema = z.object({
  attendeeId: z.string().trim().min(1).optional(),
  qrCode: z.string().trim().min(1).optional(),
  checkedIn: z.boolean().optional(),
  sessionsAttended: z.number().int().min(0).max(500).optional(),
  attendancePct: z.number().int().min(0).max(100).optional(),
  assignmentSubmitted: z.boolean().optional(),
  instructorApproved: z.boolean().optional(),
  assessmentPassed: z.boolean().optional(),
});

export const issueCertificatesSchema = z.object({
  attendeeIds: z.array(z.string().trim().min(1)).max(500).optional(),
  forceManual: z.boolean().default(false),
});

export const workshopReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).default(""),
  authorName: z.string().trim().min(2).max(120).optional(),
});

export const adminWorkshopActionSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("workshop_status"),
    workshopId: z.string().trim().min(1),
    nextStatus: z.enum(WORKSHOP_STATUSES),
    adminNote: z.string().trim().max(2000).optional().nullable(),
    paidCommissionPct: z.number().finite().min(0).max(60).optional(),
  }),
  z.object({
    kind: z.literal("provider_verification"),
    providerId: z.string().trim().min(1),
    verificationStatus: z.enum(["pending", "verified", "rejected", "suspended"]),
    verificationNote: z.string().trim().max(2000).optional().nullable(),
  }),
]);
