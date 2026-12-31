"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Award, Calendar, CheckCircle2, Clock, Download, ExternalLink, Globe, MapPin, PlayCircle, ShieldCheck, Star, Users } from "lucide-react";
import { resolveStream, webUrl } from "@/lib/festival-setup";
import { useCurrency } from "@/context/CurrencyContext";
import QrCodeImage from "@/components/workshops/QrCodeImage";
import { downloadWorkshopTicketPdf } from "@/lib/workshops/pdf";
import ExtraGatewayButtons from "@/components/payments/ExtraGatewayButtons";
import {
  WORKSHOP_ADDITIONAL_QUESTIONS,
  WORKSHOP_STATUS_LABELS,
  type WorkshopStatus,
} from "@/lib/workshops/constants";

type WorkshopDetail = {
  id: string;
  slug: string;
  status: WorkshopStatus;
  title: string;
  description: string;
  learningObjectives: string;
  whatYouWillLearn: string;
  topicsCovered: string;
  rulesAndRegulations: string;
  category: string;
  subject: string;
  formatType: string;
  skillLevel: string;
  mode: string;
  targetAudience: string;
  deliveryStyle: string;
  prerequisiteRequired: boolean;
  prerequisiteDetails: string | null;
  coverImage: string | null;
  promoMediaUrl?: string | null;
  gallery: string[];
  speakers: Array<{ name: string; designation?: string; image?: string }>;
  minAge: number | null;
  language: string;
  instructorIsDelivering: boolean;
  hasGuestSpeakers: boolean;
  hasAssignments: boolean;
  hasFeedback: boolean;
  hasQaSession: boolean;
  hasRecordings: boolean;
  hasLearningMaterials: boolean;
  certificateIncluded: boolean;
  certificateType: string;
  minAttendancePct: number;
  venueName: string | null;
  venueAddress: string | null;
  timezone: string;
  durationMinutes: number;
  startAt: string | null;
  endAt: string | null;
  registrationCloseAt: string | null;
  currency?: string;
  availableSeats: number;
  totalCapacity: number;
  avgRating: number | null;
  reviewCount: number;
  provider: {
    displayName: string;
    designation: string | null;
    bio: string | null;
    profileImage: string | null;
    verificationStatus: string;
  } | null;
  sessions: Array<{ id: string; title: string; description: string | null; startAt: string; endAt: string; venueNote: string | null }>;
  ticketTypes: Array<{
    id: string;
    name: string;
    description: string | null;
    price: number;
    currency: string;
    capacity: number;
    remaining: number;
    maxPerBooking: number;
    allowTransfer: boolean;
    isGroupTier: boolean;
  }>;
};

type ReviewRow = { id: string; authorName: string; rating: number; comment: string; isVerifiedAttendee: boolean; createdAt: string };

export default function WorkshopDetailClient({ slug }: { slug: string }) {
  const { formatConverted } = useCurrency();
  const [workshop, setWorkshop] = useState<WorkshopDetail | null>(null);
  const [reviews, setReviews] = useState<ReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [ticketTypeId, setTicketTypeId] = useState("");
  const [seats, setSeats] = useState(1);
  const [attendeeName, setAttendeeName] = useState("");
  const [attendeeEmail, setAttendeeEmail] = useState("");
  const [emailProof, setEmailProof] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpMessage, setOtpMessage] = useState("");
  const [attendeePhone, setAttendeePhone] = useState("");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [discountCode, setDiscountCode] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingResult, setBookingResult] = useState<{
    ticketCode: string;
    status: string;
    message: string;
    totalAmount?: number;
    currency?: string;
    attendees: Array<{ fullName: string; qrCode: string }>;
  } | null>(null);
  const [ticketPdfBusy, setTicketPdfBusy] = useState(false);

  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistName, setWaitlistName] = useState("");
  const [waitlistDone, setWaitlistDone] = useState(false);
  const [waitlistError, setWaitlistError] = useState("");

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/v1/workshops/${encodeURIComponent(slug)}`);
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message || "Workshop not found.");
      const w: WorkshopDetail = json.data.workshop;
      setWorkshop(w);
      setReviews(json.data.reviews ?? []);
      if (w.ticketTypes.length > 0) setTicketTypeId((prev) => prev || w.ticketTypes[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load workshop.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const handleBook = async (e: FormEvent) => {
    e.preventDefault();
    if (!ticketTypeId || bookingBusy) return;
    setBookingBusy(true);
    setBookingError("");
    try {
      const res = await fetch(`/api/v1/workshops/${encodeURIComponent(slug)}/book`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketTypeId,
          seats,
          attendeeName,
          attendeeEmail,
          attendeePhone: attendeePhone || null,
          country,
          city,
          discountCode: discountCode || null,
          emailProof: emailProof || null,
          additionalAnswers: answers,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message || "Booking failed.");
      setBookingResult(json.data);
      void load();
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : "Booking failed.");
    } finally {
      setBookingBusy(false);
    }
  };

  const handleWaitlist = async (e: FormEvent) => {
    e.preventDefault();
    setWaitlistError("");
    try {
      const res = await fetch(`/api/v1/workshops/${encodeURIComponent(slug)}/waitlist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: waitlistName, email: waitlistEmail, ticketTypeId: ticketTypeId || null, seatsWanted: 1 }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message || "Could not join waitlist.");
      setWaitlistDone(true);
    } catch (err) {
      setWaitlistError(err instanceof Error ? err.message : "Could not join waitlist.");
    }
  };

  const handleReview = async (e: FormEvent) => {
    e.preventDefault();
    setReviewBusy(true);
    setReviewError("");
    try {
      const res = await fetch(`/api/v1/workshops/${encodeURIComponent(slug)}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message || "Could not submit review.");
      setReviews((prev) => [json.data, ...prev]);
      setReviewComment("");
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : "Could not submit review.");
    } finally {
      setReviewBusy(false);
    }
  };

  if (loading) return <div className="mx-auto max-w-6xl px-4 pb-24 pt-32 text-center text-sm text-slate-500">Loading workshop...</div>;
  if (error || !workshop) {
    return (
      <div className="mx-auto max-w-3xl px-4 pb-24 pt-32 text-center space-y-4">
        <p className="text-base font-bold text-red-600">{error || "Workshop not found."}</p>
        <Link href="/workshops" className="inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white">
          ← Back to Workshops
        </Link>
      </div>
    );
  }

  const selectedTicket = workshop.ticketTypes.find((tt) => tt.id === ticketTypeId) ?? null;
  const soldOut = workshop.totalCapacity > 0 && workshop.availableSeats <= 0;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-28 sm:px-6 lg:px-8">
      <Link href="/workshops" className="text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400">
        ← All Workshops
      </Link>

      <div className="mt-4 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Main Content */}
        <div className="lg:col-span-8 space-y-6">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-slate-900/70">
            {workshop.coverImage && (
              <img src={workshop.coverImage} alt={workshop.title} className="h-64 w-full object-cover sm:h-80" />
            )}
            <div className="p-6 sm:p-8 space-y-4">
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                  {WORKSHOP_STATUS_LABELS[workshop.status] ?? workshop.status}
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 dark:bg-white/10 dark:text-slate-200">
                  {workshop.formatType}
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 dark:bg-white/10 dark:text-slate-200">
                  {workshop.skillLevel}
                </span>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 dark:bg-white/10 dark:text-slate-200">
                  For: {workshop.targetAudience === "creator" ? "Creators" : workshop.targetAudience === "organizer" ? "Festival Organizers" : "All"}
                </span>
              </div>
              <h1 className="font-serif text-3xl font-black text-slate-900 dark:text-white sm:text-4xl">
                {workshop.title}
              </h1>
              <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
                {workshop.category} {workshop.subject ? `· ${workshop.subject}` : ""} · Language: {workshop.language}
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2 text-xs text-slate-600 sm:grid-cols-4 dark:text-slate-300">
                <div className="flex items-center gap-1.5">
                  {workshop.mode.includes("Online") ? <Globe className="h-4 w-4 text-indigo-500" /> : <MapPin className="h-4 w-4 text-indigo-500" />}
                  {workshop.mode}
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-indigo-500" />
                  {workshop.durationMinutes} min
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-indigo-500" />
                  {workshop.availableSeats} / {workshop.totalCapacity} open
                </div>
                {workshop.startAt && (
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-indigo-500" />
                    {new Date(workshop.startAt).toLocaleDateString()} ({workshop.timezone})
                  </div>
                )}
              </div>
            </div>
          </div>

          {workshop.promoMediaUrl && (() => {
            const raw = workshop.promoMediaUrl.trim();
            if (!webUrl(raw, true)) return null;
            const lower = raw.toLowerCase();
            const provider = lower.includes("youtube.com") || lower.includes("youtu.be") || lower.includes("youtube-nocookie.com")
              ? "YouTube"
              : lower.includes("vimeo.com")
                ? "Vimeo"
                : "External link";
            const { embed, error } = resolveStream({ provider, url: raw });
            if (error) return null;
            return (
              <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 dark:border-white/10 dark:bg-slate-900/70">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="flex items-center gap-2 text-xl font-black text-slate-900 dark:text-white">
                    <PlayCircle className="h-5 w-5 text-indigo-500" /> Preview Video
                  </h2>
                  {!embed && (
                    <a
                      href={raw}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2 text-xs font-bold text-indigo-600 hover:bg-indigo-500/15 dark:text-indigo-300"
                    >
                      Watch Video <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
                {embed && (
                  <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10">
                    <iframe
                      title={`${workshop.title} preview video`}
                      src={embed}
                      className="aspect-video w-full"
                      allow="fullscreen; encrypted-media"
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  </div>
                )}
              </section>
            );
          })()}

          <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5 dark:border-white/10 dark:bg-slate-900/70">
            <h2 className="text-xl font-black text-slate-900 dark:text-white">Overview &amp; Curriculum</h2>
            {workshop.description && <p className="whitespace-pre-line text-sm leading-7 text-slate-700 dark:text-slate-300">{workshop.description}</p>}
            {workshop.learningObjectives && (
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Learning Objectives</h3>
                <p className="mt-1 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">{workshop.learningObjectives}</p>
              </div>
            )}
            {workshop.whatYouWillLearn && (
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">What Participants Will Learn</h3>
                <p className="mt-1 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">{workshop.whatYouWillLearn}</p>
              </div>
            )}
            {workshop.topicsCovered && (
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Topics Covered</h3>
                <p className="mt-1 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">{workshop.topicsCovered}</p>
              </div>
            )}
            {workshop.prerequisiteRequired && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                <strong>Prerequisite Required:</strong> {workshop.prerequisiteDetails || "Please check with the instructor."}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-2">
              {workshop.hasQaSession && <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold dark:bg-white/10">Q&amp;A Session</span>}
              {workshop.hasAssignments && <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold dark:bg-white/10">Assignments</span>}
              {workshop.hasFeedback && <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold dark:bg-white/10">Instructor Feedback</span>}
              {workshop.hasRecordings && <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold dark:bg-white/10">Recordings Included</span>}
              {workshop.hasLearningMaterials && <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold dark:bg-white/10">Learning Materials</span>}
              {workshop.certificateIncluded && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                  <Award className="h-3.5 w-3.5" />
                  {workshop.certificateType} (Min {workshop.minAttendancePct}% attendance)
                </span>
              )}
            </div>
          </section>

          {workshop.sessions.length > 0 && (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 dark:border-white/10 dark:bg-slate-900/70">
              <h2 className="text-xl font-black text-slate-900 dark:text-white">Sessions Schedule</h2>
              <div className="space-y-3">
                {workshop.sessions.map((s) => (
                  <div key={s.id} className="rounded-xl border border-slate-200 p-4 dark:border-white/10">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{s.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(s.startAt).toLocaleString()} – {new Date(s.endAt).toLocaleTimeString()}
                    </p>
                    {s.description && <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{s.description}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}

          {workshop.provider && (
            <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3 dark:border-white/10 dark:bg-slate-900/70">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-slate-900 dark:text-white">Instructor / Organizer</h2>
                {workshop.provider.verificationStatus === "verified" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                    <ShieldCheck className="h-3.5 w-3.5" /> Verified Provider
                  </span>
                )}
              </div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {workshop.provider.displayName}
                {workshop.provider.designation ? ` · ${workshop.provider.designation}` : ""}
              </p>
              {workshop.provider.bio && <p className="text-sm text-slate-600 dark:text-slate-300">{workshop.provider.bio}</p>}
            </section>
          )}

          {/* Reviews */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5 dark:border-white/10 dark:bg-slate-900/70">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black text-slate-900 dark:text-white">Reviews &amp; Ratings</h2>
              {workshop.avgRating !== null && (
                <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-600">
                  <Star className="h-4 w-4 fill-current" /> {workshop.avgRating} ({workshop.reviewCount})
                </span>
              )}
            </div>
            <form onSubmit={handleReview} className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-white/10">
              {reviewError && <p className="text-xs font-semibold text-red-600">{reviewError}</p>}
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold">Rating:</label>
                <select value={reviewRating} onChange={(e) => setReviewRating(Number(e.target.value))} className="rounded-lg border border-slate-300 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800">
                  {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}
                </select>
              </div>
              <textarea
                rows={2}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your feedback (sign in required)..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
              <button type="submit" disabled={reviewBusy} className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white dark:bg-indigo-600">
                {reviewBusy ? "Submitting..." : "Post Review"}
              </button>
            </form>
            {reviews.length === 0 ? (
              <p className="text-xs text-slate-500">No reviews yet.</p>
            ) : (
              <div className="space-y-3">
                {reviews.map((r) => (
                  <div key={r.id} className="rounded-xl border border-slate-100 p-3 dark:border-white/10">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {r.authorName} {r.isVerifiedAttendee && <span className="ml-1 text-emerald-600">• Verified</span>}
                      </span>
                      <span className="font-bold text-amber-500">{r.rating} ★</span>
                    </div>
                    {r.comment && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{r.comment}</p>}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Booking Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/80 space-y-5">
            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              {soldOut ? "Join Waitlist" : "Book Your Seat"}
            </h2>

            {bookingResult ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 space-y-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-black">
                    <CheckCircle2 className="h-5 w-5" /> {bookingResult.ticketCode}
                  </div>
                </div>
                <p className="text-xs text-emerald-900 dark:text-emerald-100">{bookingResult.message}</p>
                <div className="space-y-2.5 pt-2">
                  {bookingResult.attendees.map((a) => (
                    <div key={a.qrCode} className="flex items-center gap-3 rounded-xl bg-white p-2.5 text-xs shadow-sm dark:bg-slate-900">
                      <QrCodeImage value={a.qrCode} size={76} alt={`Ticket QR for ${a.fullName}`} />
                      <div className="min-w-0 flex-1 space-y-1">
                        <span className="font-bold block truncate text-slate-900 dark:text-white">{a.fullName}</span>
                        <span className="font-mono text-[11px] text-slate-500 break-all block">QR: {a.qrCode}</span>
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold block">Show at check-in</span>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={ticketPdfBusy}
                  onClick={async () => {
                    setTicketPdfBusy(true);
                    try {
                      await downloadWorkshopTicketPdf({
                        ticketCode: bookingResult.ticketCode,
                        workshopTitle: workshop.title,
                        providerName: workshop.provider?.displayName || "BoxOfficeZone Workshop Provider",
                        dateLabel: workshop.startAt ? new Date(workshop.startAt).toLocaleString() : "TBA",
                        timezone: workshop.timezone || "UTC",
                        mode: workshop.mode,
                        venueOrNote: workshop.venueName || workshop.venueAddress || "Online link sent after confirmation",
                        status: bookingResult.status,
                        totalLabel:
                          (bookingResult.totalAmount ?? 0) <= 0
                            ? "Free"
                            : formatConverted(bookingResult.totalAmount ?? 0, bookingResult.currency || workshop.currency),
                        attendees: bookingResult.attendees,
                      });
                    } finally {
                      setTicketPdfBusy(false);
                    }
                  }}
                  className="btn-red w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-white disabled:opacity-60"
                >
                  <Download className="h-4 w-4" />
                  {ticketPdfBusy ? "Generating e-Ticket PDF…" : "Download e-Ticket PDF"}
                </button>
                {(bookingResult.totalAmount ?? 0) > 0 && bookingResult.status !== "confirmed" && (
                  <div className="pt-2">
                    <ExtraGatewayButtons
                      compact
                      flow="workshop"
                      amountLabel={formatConverted(bookingResult.totalAmount ?? 0, bookingResult.currency || workshop.currency)}
                      returnPath={`/workshops/${workshop.slug}`}
                      onError={(msg) => setBookingError(msg)}
                      payload={{ ticketCode: bookingResult.ticketCode }}
                    />
                  </div>
                )}
              </div>
            ) : soldOut ? (
              waitlistDone ? (
                <p className="text-sm font-semibold text-emerald-600">You&apos;re on the waitlist! We will notify you if a seat opens.</p>
              ) : (
                <form onSubmit={handleWaitlist} className="space-y-3">
                  {waitlistError && <p className="text-xs font-semibold text-red-600">{waitlistError}</p>}
                  <input required placeholder="Full Name" value={waitlistName} onChange={(e) => setWaitlistName(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                  <input required type="email" placeholder="Email Address" value={waitlistEmail} onChange={(e) => setWaitlistEmail(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                  <button type="submit" className="btn-red w-full rounded-xl py-3 text-sm font-bold">Join Waitlist</button>
                </form>
              )
            ) : (
              <form onSubmit={handleBook} className="space-y-3">
                {bookingError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-300">{bookingError}</p>}
                <div>
                  <label className="text-xs font-bold">Ticket Type</label>
                  <select value={ticketTypeId} onChange={(e) => setTicketTypeId(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800">
                    {workshop.ticketTypes.map((tt) => (
                      <option key={tt.id} value={tt.id}>
                        {tt.name} — {tt.price <= 0 ? "Free" : formatConverted(tt.price, tt.currency)} ({tt.remaining} left)
                      </option>
                    ))}
                  </select>
                </div>
                <input required placeholder="Full Name" value={attendeeName} onChange={(e) => setAttendeeName(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                <input required type="email" placeholder="Email Address" value={attendeeEmail} onChange={(e) => { setAttendeeEmail(e.target.value); setEmailProof(null); setOtpSent(false); setOtpMessage(""); }} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                {attendeeEmail.includes("@") && (
                  <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-slate-800/50 p-2.5 space-y-2 text-xs">
                    {emailProof ? (
                      <p className="font-bold text-emerald-600 dark:text-emerald-400">✓ Email verified for this booking</p>
                    ) : (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-600 dark:text-slate-300">Verify email (optional for signed-in users)</span>
                          <button
                            type="button"
                            disabled={otpBusy}
                            onClick={async () => {
                              setOtpBusy(true);
                              setOtpMessage("");
                              try {
                                const res = await fetch("/api/v1/workshops/otp/send", {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ email: attendeeEmail }),
                                });
                                const json = await res.json().catch(() => null);
                                if (!res.ok) throw new Error(json?.error?.message || "Could not send OTP.");
                                setOtpSent(true);
                                setOtpMessage("6-digit verification code sent.");
                              } catch (err) {
                                setOtpMessage(err instanceof Error ? err.message : "Could not send OTP.");
                              } finally {
                                setOtpBusy(false);
                              }
                            }}
                            className="font-bold text-violet-700 dark:text-cyan-300 underline shrink-0 disabled:opacity-50"
                          >
                            {otpSent ? "Resend" : "Send OTP"}
                          </button>
                        </div>
                        {otpSent && (
                          <div className="flex gap-2">
                            <input
                              placeholder="6-digit OTP"
                              value={otpCode}
                              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                              className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-mono dark:border-slate-700 dark:bg-slate-900"
                            />
                            <button
                              type="button"
                              disabled={otpBusy || otpCode.length !== 6}
                              onClick={async () => {
                                setOtpBusy(true);
                                setOtpMessage("");
                                try {
                                  const res = await fetch("/api/v1/workshops/otp/verify", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ email: attendeeEmail, code: otpCode }),
                                  });
                                  const json = await res.json().catch(() => null);
                                  if (!res.ok) throw new Error(json?.error?.message || "Invalid OTP.");
                                  setEmailProof(json.data.proof);
                                  setOtpMessage("Verified!");
                                } catch (err) {
                                  setOtpMessage(err instanceof Error ? err.message : "Invalid OTP.");
                                } finally {
                                  setOtpBusy(false);
                                }
                              }}
                              className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                            >
                              Verify
                            </button>
                          </div>
                        )}
                        {otpMessage && <p className="text-[11px] text-slate-600 dark:text-slate-300">{otpMessage}</p>}
                      </>
                    )}
                  </div>
                )}
                <input placeholder="Phone (optional)" value={attendeePhone} onChange={(e) => setAttendeePhone(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                <div className="grid grid-cols-2 gap-2">
                  <input placeholder="Country" value={country} onChange={(e) => setCountry(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
                  <input placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold">Seats</label>
                    <input type="number" min={1} max={selectedTicket?.maxPerBooking ?? 10} value={seats} onChange={(e) => setSeats(Math.max(1, Number(e.target.value)))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold">Discount Code</label>
                    <input placeholder="Optional" value={discountCode} onChange={(e) => setDiscountCode(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm uppercase dark:border-slate-700 dark:bg-slate-800" />
                  </div>
                </div>
                <details className="rounded-xl border border-slate-200 p-3 dark:border-white/10">
                  <summary className="cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-200">Additional Questions (Optional)</summary>
                  <div className="mt-3 space-y-2">
                    {WORKSHOP_ADDITIONAL_QUESTIONS.map((q) => (
                      <input
                        key={q.key}
                        placeholder={q.label}
                        value={answers[q.key] ?? ""}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [q.key]: e.target.value }))}
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    ))}
                  </div>
                </details>
                <button type="submit" disabled={bookingBusy || workshop.ticketTypes.length === 0} className="btn-red w-full rounded-xl py-3 text-sm font-bold disabled:opacity-60">
                  {bookingBusy ? "Booking..." : selectedTicket && selectedTicket.price > 0 ? `Reserve (${formatConverted(selectedTicket.price * seats, selectedTicket.currency)})` : "Confirm Free Registration"}
                </button>
                {selectedTicket && selectedTicket.price > 0 && (
                  <p className="text-[11px] text-slate-500">
                    Paid workshops calculate 15% platform commission + 3% + 0.30 processing fee. Online checkout supports Credit/Debit Card, Stripe, Cashfree, PayPal &amp; Razorpay once keys are configured.
                  </p>
                )}
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
