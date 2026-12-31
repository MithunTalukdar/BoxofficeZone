export const WORKSHOP_STATUSES = [
  "draft",
  "submitted_for_review",
  "under_review",
  "approved",
  "published",
  "booking_open",
  "booking_closed",
  "in_progress",
  "completed",
  "settlement_pending",
  "settled",
  "rejected",
  "suspended",
  "cancelled",
  "postponed",
] as const;

export type WorkshopStatus = (typeof WORKSHOP_STATUSES)[number];

export const WORKSHOP_STATUS_LABELS: Record<WorkshopStatus, string> = {
  draft: "Draft",
  submitted_for_review: "Submitted for Review",
  under_review: "Under Review",
  approved: "Approved",
  published: "Published",
  booking_open: "Booking Open",
  booking_closed: "Booking Closed",
  in_progress: "In Progress",
  completed: "Completed",
  settlement_pending: "Settlement Pending",
  settled: "Settled",
  rejected: "Rejected",
  suspended: "Suspended",
  cancelled: "Cancelled",
  postponed: "Postponed",
};

export const PUBLIC_WORKSHOP_STATUSES: readonly WorkshopStatus[] = [
  "published",
  "booking_open",
  "booking_closed",
  "in_progress",
  "completed",
  "postponed",
];

export const WORKSHOP_PROVIDER_TRANSITIONS: Partial<Record<WorkshopStatus, WorkshopStatus[]>> = {
  draft: ["submitted_for_review", "cancelled"],
  rejected: ["draft", "submitted_for_review"],
  approved: ["published", "postponed", "cancelled"],
  published: ["booking_open", "postponed", "cancelled"],
  booking_open: ["booking_closed", "in_progress", "postponed", "cancelled"],
  booking_closed: ["booking_open", "in_progress", "postponed", "cancelled"],
  in_progress: ["completed", "postponed", "cancelled"],
  completed: ["settlement_pending"],
  postponed: ["published", "booking_open", "cancelled"],
};

export const WORKSHOP_ADMIN_TRANSITIONS: Record<WorkshopStatus, WorkshopStatus[]> = {
  draft: ["under_review", "approved", "rejected", "suspended", "cancelled"],
  submitted_for_review: ["under_review", "approved", "rejected", "suspended"],
  under_review: ["approved", "rejected", "suspended"],
  approved: ["published", "suspended", "cancelled", "postponed"],
  published: ["booking_open", "suspended", "cancelled", "postponed"],
  booking_open: ["booking_closed", "in_progress", "suspended", "cancelled", "postponed"],
  booking_closed: ["booking_open", "in_progress", "suspended", "cancelled", "postponed"],
  in_progress: ["completed", "suspended", "cancelled", "postponed"],
  completed: ["settlement_pending", "settled"],
  settlement_pending: ["settled"],
  settled: [],
  rejected: ["draft", "under_review", "approved"],
  suspended: ["published", "booking_open", "cancelled"],
  cancelled: [],
  postponed: ["published", "booking_open", "cancelled"],
};

export function canTransitionWorkshopStatus(
  from: string,
  to: WorkshopStatus,
  actor: "provider" | "admin"
): boolean {
  const fromStatus = from as WorkshopStatus;
  if (!WORKSHOP_STATUSES.includes(fromStatus)) return false;
  if (actor === "admin") {
    return WORKSHOP_ADMIN_TRANSITIONS[fromStatus].includes(to);
  }
  return (WORKSHOP_PROVIDER_TRANSITIONS[fromStatus] ?? []).includes(to);
}

export const WORKSHOP_CATEGORIES: readonly { category: string; subjects: readonly string[] }[] = [
  { category: "Film & Filmmaking", subjects: ["Film Direction", "Cinematography", "Film Editing", "Film Production", "Film Distribution"] },
  { category: "Screenwriting", subjects: ["Feature Writing", "Short Film Writing", "TV Writing", "Web Series Writing", "Dialogue Writing", "Character Development"] },
  { category: "Acting", subjects: ["Method Acting", "Screen Acting", "Theatre Acting", "Voice & Speech", "Audition Training"] },
  { category: "Directing", subjects: ["Film Direction", "Theatre Direction", "Actor Direction", "Scene Direction"] },
  { category: "Cinematography", subjects: ["Camera Operation", "Lighting", "Composition", "Visual Storytelling", "Camera Movement"] },
  { category: "Film Editing", subjects: ["Narrative Editing", "Documentary Editing", "Commercial Editing", "Color Workflow"] },
  { category: "Photography", subjects: ["Portrait", "Fashion", "Street", "Wildlife", "Wedding", "Landscape", "Product", "Fine Art"] },
  { category: "Music", subjects: ["Vocal Training", "Music Composition", "Songwriting", "Music Production", "Music Arrangement"] },
  { category: "Dance", subjects: ["Classical", "Contemporary", "Hip-Hop", "Ballet", "Bollywood", "Folk", "Choreography"] },
  { category: "Drama / Theatre", subjects: ["Acting", "Playwriting", "Stage Direction", "Improvisation", "Theatre Production"] },
  { category: "Art & Craft", subjects: ["Painting", "Drawing", "Sculpture", "Pottery", "Textile Art", "Traditional Craft"] },
  { category: "Animation", subjects: ["2D Animation", "3D Animation", "Character Animation", "Motion Graphics"] },
  { category: "VFX & CGI", subjects: ["Visual Effects", "Compositing", "3D Modeling", "CGI", "Motion Tracking"] },
  { category: "Sound & Audio", subjects: ["Sound Design", "Foley", "Mixing", "Recording", "Podcast Production"] },
  { category: "Music Production", subjects: ["DAW", "Beat Making", "Mixing", "Mastering", "Sampling", "Sound Design"] },
  { category: "Film Makeup & Costume", subjects: ["Makeup", "Prosthetics", "Character Makeup", "Costume Design"] },
  { category: "Production Design", subjects: ["Set Design", "Art Direction", "Props", "Location Design"] },
  { category: "Fashion", subjects: ["Fashion Design", "Styling", "Fashion Photography", "Textile Design"] },
  { category: "Digital Media", subjects: ["Content Creation", "Social Media", "YouTube", "Reels", "Digital Storytelling"] },
  { category: "OTT & Web Content", subjects: ["OTT Production", "Web Series", "Episodic Content", "Digital Distribution"] },
  { category: "Festival & Distribution", subjects: ["Film Festival Strategy", "Festival Submission", "Distribution", "Film Marketing"] },
  { category: "Business & Career", subjects: ["Personal Branding", "Artist Management", "Freelancing", "Creative Entrepreneurship"] },
  { category: "Marketing", subjects: ["Digital Marketing", "Social Media Marketing", "Film Marketing", "Artist Promotion"] },
  { category: "AI & Creative Technology", subjects: ["AI Filmmaking", "AI Art", "AI Music", "AI Video", "Generative AI"] },
  { category: "XR / Immersive Media", subjects: ["AR", "VR", "MR", "360° Video", "Immersive Storytelling"] },
  { category: "Industry & Networking", subjects: ["Producer Meet", "Pitching", "Networking", "Industry Panels", "Career Development"] },
];

export const WORKSHOP_FORMATS = [
  "Master Class",
  "Hands-on Training",
  "Practical Session",
  "Practical Demonstration",
  "Lecture",
  "Interactive Session",
  "Bootcamp",
  "Intensive Course",
  "Mentorship Programs",
  "Coaching / Training",
  "Q&A Session",
  "Panel Discussion",
  "Industry Talk",
  "Networking Session",
  "Portfolio / Project Review",
  "One-to-One Mentoring",
  "Webinar",
  "Audience Development",
  "Production Business",
  "AI tools",
  "Festival Management",
  "Event Organize",
  "Project Pitching",
  "Sales & Marketing",
  "Distribution",
] as const;

export const WORKSHOP_SKILL_LEVELS = [
  "Beginner",
  "Elementary",
  "Intermediate",
  "Advanced",
  "Professional",
  "All Levels",
] as const;

export const WORKSHOP_MODES = [
  "Online / Virtual",
  "Physical / In Person",
  "Private / One-to-one",
  "Hybrid",
] as const;

export const WORKSHOP_TARGET_AUDIENCES = [
  { value: "creator", label: "Creators / Submitters" },
  { value: "organizer", label: "Festival Organizers" },
  { value: "all", label: "All (Creators & Organizers)" },
] as const;

export const WORKSHOP_DELIVERY_STYLES = [
  { value: "practical", label: "Practical" },
  { value: "theoretical", label: "Theoretical" },
  { value: "both", label: "Both Practical & Theoretical" },
] as const;

export const WORKSHOP_PAYOUT_METHODS = [
  { value: "bank_transfer", label: "Direct Bank Transfer" },
  { value: "upi", label: "UPI" },
  { value: "paypal", label: "PayPal" },
  { value: "razorpay", label: "Razorpay" },
  { value: "stripe", label: "Stripe" },
  { value: "cashfree", label: "Cashfree" },
  { value: "card", label: "Credit / Debit Card (Last 4 only)" },
] as const;

export const WORKSHOP_CERTIFICATE_TYPES = [
  "Certificate of Attendance",
  "Certificate of Completion",
  "Certificate of Participation",
] as const;

export const WORKSHOP_CERTIFICATE_RULES = [
  { value: "attendance_complete", label: "Immediately when attendance is marked complete" },
  { value: "all_sessions_completed", label: "After all sessions are completed" },
  { value: "attendance_percentage", label: "When attendance reaches minimum percentage" },
  { value: "assignment_submitted", label: "After assignment submission" },
  { value: "instructor_approved", label: "After instructor approval" },
  { value: "final_assessment", label: "After final assessment" },
  { value: "manual", label: "Issued manually by provider or admin" },
] as const;

export const WORKSHOP_ADDITIONAL_QUESTIONS = [
  { key: "professionRole", label: "Profession / role" },
  { key: "organization", label: "Organization / institution" },
  { key: "experienceLevel", label: "Experience level" },
  { key: "areaOfInterest", label: "Area of interest" },
  { key: "whyAttending", label: "Why are you attending?" },
  { key: "expectToLearn", label: "What do you expect to learn?" },
  { key: "instructorQuestions", label: "Any questions for the instructor?" },
] as const;

export const DEFAULT_WORKSHOP_COMMISSION = {
  freeCommissionPct: 0,
  paidCommissionPct: 15,
  processingFeePct: 3,
  processingFeeFixed: 0.3,
} as const;

export function calculateWorkshopFees(input: {
  subtotal: number;
  discountAmount?: number;
  freeCommissionPct?: number;
  paidCommissionPct?: number;
  processingFeePct?: number;
  processingFeeFixed?: number;
}) {
  const subtotal = Math.max(0, roundMoney(input.subtotal));
  const discountAmount = Math.min(subtotal, Math.max(0, roundMoney(input.discountAmount ?? 0)));
  const taxableBase = Math.max(0, roundMoney(subtotal - discountAmount));
  if (taxableBase <= 0) {
    return {
      subtotal,
      discountAmount,
      totalAmount: 0,
      platformCommission: 0,
      processingFee: 0,
      netProviderAmount: 0,
    };
  }
  const commPct = input.paidCommissionPct ?? DEFAULT_WORKSHOP_COMMISSION.paidCommissionPct;
  const procPct = input.processingFeePct ?? DEFAULT_WORKSHOP_COMMISSION.processingFeePct;
  const procFixed = input.processingFeeFixed ?? DEFAULT_WORKSHOP_COMMISSION.processingFeeFixed;
  const platformCommission = roundMoney((taxableBase * commPct) / 100);
  const processingFee = roundMoney((taxableBase * procPct) / 100 + procFixed);
  const netProviderAmount = Math.max(0, roundMoney(taxableBase - platformCommission - processingFee));
  return {
    subtotal,
    discountAmount,
    totalAmount: taxableBase,
    platformCommission,
    processingFee,
    netProviderAmount,
  };
}

export function roundMoney(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function isAttendeeEligibleForCertificate(
  rule: string,
  minAttendancePct: number,
  attendee: {
    checkedIn: boolean;
    attendancePct: number;
    assignmentSubmitted: boolean;
    instructorApproved: boolean;
    assessmentPassed: boolean;
  }
): boolean {
  switch (rule) {
    case "attendance_complete":
      return attendee.checkedIn;
    case "all_sessions_completed":
      return attendee.checkedIn && attendee.attendancePct >= 100;
    case "attendance_percentage":
      return attendee.checkedIn && attendee.attendancePct >= Math.max(0, Math.min(100, minAttendancePct));
    case "assignment_submitted":
      return attendee.assignmentSubmitted;
    case "instructor_approved":
      return attendee.instructorApproved;
    case "final_assessment":
      return attendee.assessmentPassed;
    case "manual":
    default:
      return true;
  }
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
