"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  Image as ImageIcon,
  Info,
  Pencil,
  PlayCircle,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  UserCheck,
  Video,
  X,
} from "lucide-react";
import {
  WORKSHOP_CATEGORIES,
  WORKSHOP_CERTIFICATE_RULES,
  WORKSHOP_CERTIFICATE_TYPES,
  WORKSHOP_FORMATS,
  WORKSHOP_MODES,
  WORKSHOP_PAYOUT_METHODS,
  WORKSHOP_PROVIDER_TRANSITIONS,
  WORKSHOP_SKILL_LEVELS,
  WORKSHOP_STATUS_LABELS,
  type WorkshopStatus,
} from "@/lib/workshops/constants";
import { providers, resolveStream, webUrl, type Provider } from "@/lib/festival-setup";
import { PanelLoadingState } from "@/components/dashboard/WorkspaceAccessLoader";
import "@/app/organizer-dashboard/components/festival-wizard.css";

type WorkshopRow = {
  id: string;
  slug: string;
  title: string;
  status: WorkshopStatus;
  category: string;
  subject: string;
  formatType: string;
  mode: string;
  targetAudience: string;
  startAt: string | null;
  availableSeats: number;
  totalCapacity: number;
  promoMediaUrl?: string | null;
  meetingLink?: string | null;
  adminNote?: string | null;
  analytics?: {
    totalBookings: number;
    confirmedSeats: number;
    grossRevenue: number;
    netProviderRevenue: number;
    attendanceRate: number;
    checkedInCount: number;
    attendeeCount: number;
  };
};

type WorkshopDetailResponse = {
  slug: string;
  title: string;
  category: string;
  subject: string;
  formatType: string;
  skillLevel: string;
  mode: string;
  targetAudience: "creator" | "organizer" | "all";
  description: string;
  learningObjectives: string;
  topicsCovered: string;
  venueName: string | null;
  venueAddress: string | null;
  coverImage: string | null;
  promoMediaUrl: string | null;
  meetingLink: string | null;
  startAt: string | null;
  durationMinutes: number;
  prerequisiteRequired: boolean;
  prerequisiteDetails: string | null;
  hasQaSession: boolean;
  hasRecordings: boolean;
  hasAssignments: boolean;
  hasLearningMaterials: boolean;
  certificateIncluded: boolean;
  certificateType: string;
  certificateRule: string;
  minAttendancePct: number;
  ticketTypes?: Array<{ name: string; price: number; capacity: number }>;
};

type AttendeeRow = {
  id: string;
  fullName: string;
  email: string;
  ticketCode: string;
  ticketType: string;
  qrCode: string;
  checkedIn: boolean;
  attendancePct: number;
  assignmentSubmitted: boolean;
  instructorApproved: boolean;
  assessmentPassed: boolean;
};

type ProviderProfile = {
  displayName: string;
  providerType: "individual" | "trainer" | "institution" | "organization";
  designation: string;
  bio: string;
  contactEmail: string;
  contactPhone: string;
  websiteUrl: string;
  payoutMethod: string;
  payoutDetails: string;
  verificationStatus?: string;
};

type WorkshopTab = "mine" | "create" | "attendance" | "profile";

const PROVIDER_META: Record<Provider, string> = {
  YouTube: "Embed preview",
  Vimeo: "Hash / embed",
  Zoom: "External meeting",
  "Google Meet": "External meeting",
  "External link": "HTTPS link",
};

const URL_PLACEHOLDERS: Record<Provider, string> = {
  YouTube: "https://www.youtube.com/watch?v=...",
  Vimeo: "https://vimeo.com/123456789/privacyhash",
  Zoom: "https://zoom.us/j/1234567890",
  "Google Meet": "https://meet.google.com/abc-defg-hij",
  "External link": "https://...",
};

function detectProviderFromUrl(raw: string): Provider | null {
  const v = raw.trim().toLowerCase();
  if (!v) return null;
  if (v.includes("youtube.com") || v.includes("youtu.be") || v.includes("youtube-nocookie.com")) return "YouTube";
  if (v.includes("vimeo.com")) return "Vimeo";
  if (v.includes("zoom.us") || v.includes("zoom.com")) return "Zoom";
  if (v.includes("meet.google.com")) return "Google Meet";
  return null;
}

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function MediaLinkField({
  id,
  label,
  hint,
  value,
  onChange,
  provider,
  onProviderChange,
  allowedProviders,
  inputClass,
  privacyNote,
}: {
  id: string;
  label: string;
  hint: string;
  value: string;
  onChange: (next: string) => void;
  provider: Provider;
  onProviderChange: (next: Provider) => void;
  allowedProviders: readonly Provider[];
  inputClass: string;
  privacyNote?: string;
}) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const trimmed = value.trim();
  const isMeeting = provider === "Zoom" || provider === "Google Meet";
  const resolved = trimmed ? resolveStream({ provider, url: trimmed }) : { error: "", embed: "", id: "" };
  const isEmbeddable = !resolved.error && !!resolved.embed;

  return (
    <div className="rounded-xl border border-slate-200/80 dark:border-slate-700/70 bg-slate-50/40 dark:bg-slate-900/25 p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <label htmlFor={id} className="mf-label flex items-center gap-1.5">
            <Video size={14} className="text-[var(--mf-accent)]" /> {label}
          </label>
          <p className="mf-hint">{hint}</p>
        </div>
        {privacyNote && <span className="mf-badge !text-[10px]">{privacyNote}</span>}
      </div>

      {/* Unified Provider Selector matching Manage Festivals Step 3 */}
      <div className="mf-provider-grid" role="group" aria-label={`${label} platform`}>
        {allowedProviders.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={provider === p}
            onClick={() => {
              onProviderChange(p);
              setPreviewOpen(false);
            }}
            className="mf-provider-btn"
          >
            <span>{p}</span>
            <small>{PROVIDER_META[p]}</small>
          </button>
        ))}
      </div>

      <input
        id={id}
        type="url"
        autoComplete="off"
        aria-invalid={!!trimmed && !!resolved.error}
        value={value}
        onChange={(e) => {
          const next = e.target.value;
          setPreviewOpen(false);
          onChange(next);
          const detected = detectProviderFromUrl(next);
          if (detected && allowedProviders.includes(detected) && detected !== provider) {
            onProviderChange(detected);
          }
        }}
        placeholder={URL_PLACEHOLDERS[provider]}
        className={inputClass}
      />

      {/* Live validation pill */}
      {trimmed && !resolved.error && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>
              {isEmbeddable
                ? `Valid ${provider} URL · Embed preview ready${resolved.id ? ` (ID: ${resolved.id})` : ""}`
                : isMeeting
                  ? `Valid ${provider} meeting link · Opens externally (embedding unsupported)`
                  : `Valid HTTPS link · Opens externally`}
            </span>
          </div>
          {isEmbeddable ? (
            <button type="button" className="mf-secondary !min-h-[34px] !py-1 !px-3" onClick={() => setPreviewOpen((v) => !v)}>
              <PlayCircle size={13} /> {previewOpen ? "Close preview" : "Test video preview"}
            </button>
          ) : (
            <a className="mf-secondary !min-h-[34px] !py-1 !px-3" target="_blank" rel="noopener noreferrer" href={trimmed}>
              <ExternalLink size={13} /> Open link to test
            </a>
          )}
        </div>
      )}
      {trimmed && resolved.error && (
        <div role="alert" className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/10 px-3 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{resolved.error}</span>
        </div>
      )}

      {(provider === "YouTube" || provider === "Vimeo") && (
        <p className="mf-hint">
          {provider === "YouTube"
            ? "Use a public or unlisted YouTube video with embedding enabled. Private videos cannot play inside iframes."
            : "Keep the full Vimeo sharing URL including its privacy hash (?h= or path hash) and allow embedding on this domain."}{" "}
          <Link href="/help/project-media" target="_blank" rel="noopener noreferrer" className="font-bold text-accent underline hover:no-underline">
            {provider} embed guide ↗
          </Link>
        </p>
      )}
      {isMeeting && (
        <p className="mf-hint">
          {provider} does not support inline iframe embedding — registered attendees open this link directly. Leave passwords/secrets out of public descriptions.
        </p>
      )}

      {!resolved.error && isEmbeddable && previewOpen && (
        <div className="space-y-1.5">
          <iframe
            title={`${label} preview`}
            className="aspect-video w-full rounded-xl border border-slate-200 dark:border-slate-700"
            src={resolved.embed}
            allow="fullscreen; encrypted-media"
            referrerPolicy="strict-origin-when-cross-origin"
          />
          <p className="mf-hint">Press play to confirm domain, privacy, and region settings allow playback.</p>
        </div>
      )}
    </div>
  );
}

export default function WorkshopProviderPanel({ audienceDefault }: { audienceDefault: "creator" | "organizer" }) {
  const [tab, setTab] = useState<WorkshopTab>("mine");
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [provider, setProvider] = useState<ProviderProfile | null>(null);
  const [workshops, setWorkshops] = useState<WorkshopRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [busy, setBusy] = useState(false);

  // Provider form
  const [pForm, setPForm] = useState<ProviderProfile>({
    displayName: "",
    providerType: audienceDefault === "organizer" ? "organization" : "individual",
    designation: "",
    bio: "",
    contactEmail: "",
    contactPhone: "",
    websiteUrl: "",
    payoutMethod: "bank_transfer",
    payoutDetails: "",
  });

  // Create / Edit workshop form
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(WORKSHOP_CATEGORIES[0].category);
  const [subject, setSubject] = useState<string>(WORKSHOP_CATEGORIES[0].subjects[0]);
  const [formatType, setFormatType] = useState<string>(WORKSHOP_FORMATS[0]);
  const [skillLevel, setSkillLevel] = useState<string>("All Levels");
  const [mode, setMode] = useState<string>(WORKSHOP_MODES[0]);
  const [targetAudience, setTargetAudience] = useState<"creator" | "organizer" | "all">(audienceDefault);
  const [description, setDescription] = useState("");
  const [objectives, setObjectives] = useState("");
  const [topics, setTopics] = useState("");
  const [venueName, setVenueName] = useState("");
  const [venueAddress, setVenueAddress] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [promoMediaUrl, setPromoMediaUrl] = useState("");
  const [promoProvider, setPromoProvider] = useState<Provider>("YouTube");
  const [meetingLink, setMeetingLink] = useState("");
  const [meetingProvider, setMeetingProvider] = useState<Provider>("Zoom");
  const [startAt, setStartAt] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(120);
  const [ticketName, setTicketName] = useState("Standard Pass");
  const [ticketPrice, setTicketPrice] = useState(0);
  const [ticketCapacity, setTicketCapacity] = useState(50);
  const [certificateIncluded, setCertificateIncluded] = useState(true);
  const [certificateType, setCertificateType] = useState<string>(WORKSHOP_CERTIFICATE_TYPES[0]);
  const [certificateRule, setCertificateRule] = useState<string>(WORKSHOP_CERTIFICATE_RULES[0].value);
  const [minAttendancePct, setMinAttendancePct] = useState(75);
  const [prerequisiteRequired, setPrerequisiteRequired] = useState(false);
  const [prerequisiteDetails, setPrerequisiteDetails] = useState("");
  const [hasQaSession, setHasQaSession] = useState(true);
  const [hasRecordings, setHasRecordings] = useState(false);
  const [hasAssignments, setHasAssignments] = useState(false);
  const [hasLearningMaterials, setHasLearningMaterials] = useState(false);

  // Attendance & Certs
  const [selectedSlug, setSelectedSlug] = useState("");
  const [attendees, setAttendees] = useState<AttendeeRow[]>([]);
  const [qrScan, setQrScan] = useState("");

  const inp = "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
  const lbl = "block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5";

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [pRes, wRes] = await Promise.all([
          fetch("/api/v1/workshops/provider"),
          fetch("/api/v1/workshops/mine"),
        ]);
        const pJson = await pRes.json().catch(() => null);
        const wJson = await wRes.json().catch(() => null);
        if (cancelled) return;
        if (!pRes.ok || !wRes.ok) {
          throw new Error(pJson?.error?.message || wJson?.error?.message || "Failed to load workshops.");
        }
        if (pJson.data) {
          setProvider(pJson.data);
          setPForm({
            displayName: pJson.data.displayName ?? "",
            providerType: pJson.data.providerType ?? "individual",
            designation: pJson.data.designation ?? "",
            bio: pJson.data.bio ?? "",
            contactEmail: pJson.data.contactEmail ?? "",
            contactPhone: pJson.data.contactPhone ?? "",
            websiteUrl: pJson.data.websiteUrl ?? "",
            payoutMethod: pJson.data.payoutMethod ?? "bank_transfer",
            payoutDetails: pJson.data.payoutDetails ?? "",
            verificationStatus: pJson.data.verificationStatus,
          });
        }
        const list: WorkshopRow[] = Array.isArray(wJson.data) ? wJson.data : [];
        setWorkshops(list);
        setSelectedSlug((prev) => (prev || (list[0]?.slug ?? "")));
      } catch (err) {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : "Failed to load workshops.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const reloadAll = () => {
    setLoading(true);
    setLoadError("");
    setReloadKey((k) => k + 1);
  };

  useEffect(() => {
    if (tab !== "attendance" || !selectedSlug) return;
    let cancelled = false;
    (async () => {
      setActionError("");
      try {
        const res = await fetch(`/api/v1/workshops/${encodeURIComponent(selectedSlug)}/attendance`);
        const json = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok) throw new Error(json?.error?.message || "Could not load attendees.");
        setAttendees(json.data ?? []);
      } catch (err) {
        if (!cancelled) setActionError(err instanceof Error ? err.message : "Could not load attendees.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tab, selectedSlug]);

  const resetWorkshopForm = () => {
    setEditingSlug(null);
    setTitle("");
    setCategory(WORKSHOP_CATEGORIES[0].category);
    setSubject(WORKSHOP_CATEGORIES[0].subjects[0]);
    setFormatType(WORKSHOP_FORMATS[0]);
    setSkillLevel("All Levels");
    setMode(WORKSHOP_MODES[0]);
    setTargetAudience(audienceDefault);
    setDescription("");
    setObjectives("");
    setTopics("");
    setVenueName("");
    setVenueAddress("");
    setCoverImage("");
    setPromoMediaUrl("");
    setPromoProvider("YouTube");
    setMeetingLink("");
    setMeetingProvider("Zoom");
    setStartAt("");
    setDurationMinutes(120);
    setTicketName("Standard Pass");
    setTicketPrice(0);
    setTicketCapacity(50);
    setCertificateIncluded(true);
    setCertificateType(WORKSHOP_CERTIFICATE_TYPES[0]);
    setCertificateRule(WORKSHOP_CERTIFICATE_RULES[0].value);
    setMinAttendancePct(75);
    setPrerequisiteRequired(false);
    setPrerequisiteDetails("");
    setHasQaSession(true);
    setHasRecordings(false);
    setHasAssignments(false);
    setHasLearningMaterials(false);
  };

  const openEditWorkshop = async (slug: string) => {
    setBusy(true);
    setActionError("");
    setActionNotice("");
    try {
      const res = await fetch(`/api/v1/workshops/${encodeURIComponent(slug)}/manage`);
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message || "Could not load workshop for editing.");
      const ws = json.data as WorkshopDetailResponse;
      setEditingSlug(ws.slug);
      setTitle(ws.title ?? "");
      setCategory(ws.category ?? WORKSHOP_CATEGORIES[0].category);
      setSubject(ws.subject ?? WORKSHOP_CATEGORIES[0].subjects[0]);
      setFormatType(ws.formatType ?? WORKSHOP_FORMATS[0]);
      setSkillLevel(ws.skillLevel ?? "All Levels");
      setMode(ws.mode ?? WORKSHOP_MODES[0]);
      setTargetAudience(ws.targetAudience ?? audienceDefault);
      setDescription(ws.description ?? "");
      setObjectives(ws.learningObjectives ?? "");
      setTopics(ws.topicsCovered ?? "");
      setVenueName(ws.venueName ?? "");
      setVenueAddress(ws.venueAddress ?? "");
      setCoverImage(ws.coverImage ?? "");
      const promo = ws.promoMediaUrl ?? "";
      setPromoMediaUrl(promo);
      setPromoProvider(detectProviderFromUrl(promo) === "Vimeo" ? "Vimeo" : detectProviderFromUrl(promo) === "YouTube" ? "YouTube" : promo ? "External link" : "YouTube");
      const meeting = ws.meetingLink ?? "";
      setMeetingLink(meeting);
      setMeetingProvider(detectProviderFromUrl(meeting) ?? (meeting ? "External link" : "Zoom"));
      setStartAt(toDatetimeLocal(ws.startAt));
      setDurationMinutes(ws.durationMinutes ?? 120);
      setPrerequisiteRequired(!!ws.prerequisiteRequired);
      setPrerequisiteDetails(ws.prerequisiteDetails ?? "");
      setHasQaSession(!!ws.hasQaSession);
      setHasRecordings(!!ws.hasRecordings);
      setHasAssignments(!!ws.hasAssignments);
      setHasLearningMaterials(!!ws.hasLearningMaterials);
      setCertificateIncluded(!!ws.certificateIncluded);
      setCertificateType(ws.certificateType ?? WORKSHOP_CERTIFICATE_TYPES[0]);
      setCertificateRule(ws.certificateRule ?? WORKSHOP_CERTIFICATE_RULES[0].value);
      setMinAttendancePct(ws.minAttendancePct ?? 75);
      const firstTier = ws.ticketTypes?.[0];
      if (firstTier) {
        setTicketName(firstTier.name);
        setTicketPrice(Number(firstTier.price) || 0);
        setTicketCapacity(Number(firstTier.capacity) || 50);
      }
      setTab("create");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not load workshop.");
    } finally {
      setBusy(false);
    }
  };

  const saveProvider = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setActionError("");
    setActionNotice("");
    try {
      const res = await fetch("/api/v1/workshops/provider", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...pForm, credentials: [] }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message || "Failed to save provider profile.");
      setProvider(json.data);
      setActionNotice("Provider profile saved.");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to save provider profile.");
    } finally {
      setBusy(false);
    }
  };

  const submitWorkshop = async (e: FormEvent) => {
    e.preventDefault();
    setActionError("");
    setActionNotice("");

    const cleanPromo = promoMediaUrl.trim();
    if (cleanPromo) {
      const check = resolveStream({ provider: promoProvider, url: cleanPromo });
      if (check.error) {
        setActionError(`Promo video URL: ${check.error}`);
        document.getElementById("ws-promo-url")?.focus();
        return;
      }
    }
    const cleanMeeting = meetingLink.trim();
    if (cleanMeeting) {
      const check = resolveStream({ provider: meetingProvider, url: cleanMeeting });
      if (check.error) {
        setActionError(`Online meeting / stream link: ${check.error}`);
        document.getElementById("ws-meeting-url")?.focus();
        return;
      }
    }
    const cleanCover = coverImage.trim();
    if (cleanCover && !webUrl(cleanCover) && !(cleanCover.startsWith("/") && !cleanCover.startsWith("//"))) {
      setActionError("Cover image URL must start with https://, http://, or /.");
      document.getElementById("ws-cover-url")?.focus();
      return;
    }

    setBusy(true);
    try {
      const payload = {
        title,
        category,
        subject,
        formatType,
        skillLevel,
        mode,
        targetAudience,
        description,
        learningObjectives: objectives,
        topicsCovered: topics,
        venueName: venueName.trim() || null,
        venueAddress: venueAddress.trim() || null,
        coverImage: cleanCover || null,
        promoMediaUrl: cleanPromo || null,
        meetingLink: cleanMeeting || null,
        durationMinutes,
        startAt: startAt ? new Date(startAt).toISOString() : null,
        prerequisiteRequired,
        prerequisiteDetails: prerequisiteRequired ? prerequisiteDetails : null,
        hasQaSession,
        hasRecordings,
        hasAssignments,
        hasLearningMaterials,
        certificateIncluded,
        certificateType,
        certificateRule,
        minAttendancePct,
        ticketTypes: [{ name: ticketName, price: Number(ticketPrice), currency: "USD", capacity: Number(ticketCapacity), maxPerBooking: 10 }],
      };

      const url = editingSlug
        ? `/api/v1/workshops/${encodeURIComponent(editingSlug)}/manage`
        : "/api/v1/workshops/mine";
      const res = await fetch(url, {
        method: editingSlug ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message || "Failed to save workshop.");

      setActionNotice(editingSlug ? "Workshop updated successfully." : "Workshop draft created! Submit it for review when ready.");
      resetWorkshopForm();
      setTab("mine");
      reloadAll();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to save workshop.");
    } finally {
      setBusy(false);
    }
  };

  const transitionWorkshop = async (slug: string, nextStatus: WorkshopStatus) => {
    setActionError("");
    setActionNotice("");
    try {
      const res = await fetch(`/api/v1/workshops/${encodeURIComponent(slug)}/manage`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nextStatus }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message || "Could not update workshop status.");
      setActionNotice(`Status updated to ${WORKSHOP_STATUS_LABELS[nextStatus]}.`);
      reloadAll();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not update workshop status.");
    }
  };

  const deleteDraft = async (slug: string) => {
    setActionError("");
    setActionNotice("");
    try {
      const res = await fetch(`/api/v1/workshops/${encodeURIComponent(slug)}/manage`, { method: "DELETE" });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message || "Could not delete workshop draft.");
      setActionNotice("Workshop draft deleted.");
      reloadAll();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not delete workshop draft.");
    }
  };

  const checkInByQr = async (qrCode: string, checkedIn: boolean) => {
    if (!selectedSlug || !qrCode.trim()) return;
    setActionError("");
    try {
      const res = await fetch(`/api/v1/workshops/${encodeURIComponent(selectedSlug)}/attendance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrCode: qrCode.trim().toUpperCase(), checkedIn, attendancePct: checkedIn ? 100 : 0 }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message || "Check-in failed.");
      setQrScan("");
      setActionNotice("Attendance updated.");
      const aRes = await fetch(`/api/v1/workshops/${encodeURIComponent(selectedSlug)}/attendance`);
      const aJson = await aRes.json().catch(() => null);
      if (aRes.ok) setAttendees(aJson?.data ?? []);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Check-in failed.");
    }
  };

  const issueCertificates = async () => {
    if (!selectedSlug) return;
    setBusy(true);
    setActionError("");
    setActionNotice("");
    try {
      const res = await fetch(`/api/v1/workshops/${encodeURIComponent(selectedSlug)}/certificates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ forceManual: false }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message || "Certificate issuance failed.");
      setActionNotice(`Issued ${json.data.issuedCount} eligible certificate(s).`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Certificate issuance failed.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="mf-wizard">
        <div className="glass rounded-2xl p-4 sm:p-6">
          <PanelLoadingState label="Loading workshops…" subtitle="Fetching provider profile, workshops, and analytics." />
        </div>
      </div>
    );
  }

  const activeCategoryObj = WORKSHOP_CATEGORIES.find((c) => c.category === category) ?? WORKSHOP_CATEGORIES[0];
  const isVirtual = mode.includes("Online") || mode === "Hybrid" || mode.includes("Private");
  const isPhysical = mode.includes("Physical") || mode === "Hybrid";

  const publishedCount = workshops.filter((w) => ["published", "booking_open", "in_progress", "completed"].includes(w.status)).length;
  const setupTotal = 3;
  const setupDone = (provider ? 1 : 0) + (workshops.length > 0 ? 1 : 0) + (publishedCount > 0 ? 1 : 0);
  const setupPct = Math.round((setupDone / setupTotal) * 100);

  const navItems: Array<{ key: WorkshopTab; label: string; sub?: string; heading: string; desc: string; icon: typeof Calendar; complete: boolean; warn: boolean }> = [
    {
      key: "mine",
      label: "My Workshops",
      sub: `${workshops.length} listed`,
      heading: "My Workshops",
      desc: "Manage drafts, preview public pages, edit video links, and track revenue or attendance.",
      icon: Calendar,
      complete: workshops.length > 0,
      warn: false,
    },
    {
      key: "create",
      label: editingSlug ? "Edit Workshop" : "Create Workshop",
      sub: editingSlug ? "Editing" : "New listing",
      heading: editingSlug ? "Edit Workshop" : "Create Workshop Draft",
      desc: "Set curriculum, schedule, promo trailer video, private meeting link, ticket tier, and certificate rules.",
      icon: Plus,
      complete: false,
      warn: !provider,
    },
    {
      key: "attendance",
      label: "Participants & Certs",
      sub: workshops.length === 0 ? "Optional" : undefined,
      heading: "Participants & Certificates",
      desc: "Check in attendees with QR codes, export CSV rosters, and issue eligible certificates.",
      icon: CheckSquare,
      complete: false,
      warn: false,
    },
    {
      key: "profile",
      label: "Provider Profile",
      sub: provider?.verificationStatus ? provider.verificationStatus : "Required",
      heading: "Service Provider Registration & Payout",
      desc: "Complete your instructor or organization profile and payout reference before creating workshops.",
      icon: UserCheck,
      complete: !!provider,
      warn: !provider,
    },
  ];

  const activeNav = navItems.find((n) => n.key === tab) ?? navItems[0];
  const headerBadge = provider?.verificationStatus
    ? provider.verificationStatus.toUpperCase()
    : provider
      ? `${workshops.length} WORKSHOPS`
      : "SETUP NEEDED";

  return (
    <div className="mf-wizard" data-step={tab}>
      <div className="glass rounded-2xl p-4 sm:p-6">
        {/* Top Bar matching Manage Festivals & Manage Tickets */}
        <div className="mf-row mf-top">
          <div>
            <div className="mf-row">
              <h2 className="text-xl font-bold">Workshops</h2>
              <span className="mf-badge">{headerBadge}</span>
            </div>
            <p className="mf-hint">
              Manage your provider profile, workshops, video links, tickets, attendance check-in, and certificates.
            </p>
          </div>
          <Link href="/workshops" target="_blank" rel="noopener noreferrer" className="mf-secondary">
            Public Workshops Directory <ArrowUpRight size={14} />
          </Link>
        </div>

        {loadError && (
          <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
            <span>{loadError}</span>
            <button type="button" onClick={reloadAll} className="inline-flex items-center gap-1 font-bold underline">
              <RefreshCw className="h-3.5 w-3.5" /> Retry
            </button>
          </div>
        )}
        {actionError && (
          <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
            <AlertTriangle size={15} className="shrink-0 mt-0.5" />
            <span className="flex-1">{actionError}</span>
            <button type="button" onClick={() => setActionError("")} aria-label="Dismiss error"><X size={14} /></button>
          </div>
        )}
        {actionNotice && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
            <span className="flex-1">{actionNotice}</span>
            <button type="button" onClick={() => setActionNotice("")} aria-label="Dismiss notice"><X size={14} /></button>
          </div>
        )}

        {/* Progress Bar */}
        <div className="mf-progress">
          <div className="mf-row">
            <span>Provider readiness · {setupPct}%</span>
            <span>{setupDone} of {setupTotal} milestones</span>
          </div>
          <progress aria-label="Workshop provider setup readiness" value={setupDone} max={setupTotal} />
        </div>

        {/* 2-Column Layout matching Manage Festivals & Manage Tickets */}
        <div className="mf-layout">
          <nav aria-label="Workshop workspace" className="mf-steps">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-current={tab === item.key ? "step" : undefined}
                  onClick={() => {
                    if (item.key !== "create" && editingSlug) resetWorkshopForm();
                    setTab(item.key);
                  }}
                >
                  <span className={item.complete ? "mf-done" : item.warn ? "mf-step-warn" : ""}>
                    {item.complete ? <Check size={15} aria-label="Complete" /> : <Icon size={13} />}
                  </span>
                  <div className="mf-step-text">
                    <span className="truncate">{item.label}</span>
                    {item.sub && <small className="mf-step-opt capitalize">{item.sub}</small>}
                  </div>
                </button>
              );
            })}
          </nav>

          <div className="min-w-0">
            <div className="mf-heading" tabIndex={-1}>
              <select
                aria-label="Go to workshop section"
                value={tab}
                onChange={(e) => setTab(e.target.value as WorkshopTab)}
                className={inp}
              >
                {navItems.map((item, i) => (
                  <option key={item.key} value={item.key}>{i + 1}. {item.label}</option>
                ))}
              </select>
              <h3>{activeNav.heading}</h3>
              <p className="mf-hint">{activeNav.desc}</p>
            </div>

            {/* ── TAB: Provider Profile ── */}
            {tab === "profile" && (
              <form onSubmit={saveProvider} className="mf-session space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="mf-label">Instructor / Organization Details</p>
                  {provider?.verificationStatus && (
                    <span className="mf-badge uppercase !text-[10px]">{provider.verificationStatus}</span>
                  )}
                </div>
                <div className="mf-grid">
                  <label>Instructor / Organization Name *
                    <input required placeholder="e.g. Studio Horizon" value={pForm.displayName} onChange={(e) => setPForm((p) => ({ ...p, displayName: e.target.value }))} className={inp} />
                  </label>
                  <label>Provider Type
                    <select value={pForm.providerType} onChange={(e) => setPForm((p) => ({ ...p, providerType: e.target.value as ProviderProfile["providerType"] }))} className={inp}>
                      <option value="individual">Individual Instructor</option>
                      <option value="trainer">Trainer</option>
                      <option value="institution">Institution</option>
                      <option value="organization">Organization</option>
                    </select>
                  </label>
                  <label>Designation
                    <input placeholder="e.g. Cinematographer / Festival Director" value={pForm.designation} onChange={(e) => setPForm((p) => ({ ...p, designation: e.target.value }))} className={inp} />
                  </label>
                  <label>Contact Email *
                    <input required type="email" placeholder="you@example.com" value={pForm.contactEmail} onChange={(e) => setPForm((p) => ({ ...p, contactEmail: e.target.value }))} className={inp} />
                  </label>
                  <label>Contact Phone
                    <input placeholder="+1 555 000 0000" value={pForm.contactPhone} onChange={(e) => setPForm((p) => ({ ...p, contactPhone: e.target.value }))} className={inp} />
                  </label>
                  <label>Payout Method
                    <select value={pForm.payoutMethod} onChange={(e) => setPForm((p) => ({ ...p, payoutMethod: e.target.value }))} className={inp}>
                      {WORKSHOP_PAYOUT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </label>
                </div>
                <label className="block mf-label">Website URL <span className="font-normal opacity-65">(optional)</span>
                  <input type="url" placeholder="https://your-site.com" value={pForm.websiteUrl} onChange={(e) => setPForm((p) => ({ ...p, websiteUrl: e.target.value }))} className={`${inp} mt-[7px]`} />
                </label>
                <label className="block mf-label">Professional Bio &amp; Credentials
                  <textarea rows={3} placeholder="Summarize your teaching background, credits, and experience." value={pForm.bio} onChange={(e) => setPForm((p) => ({ ...p, bio: e.target.value }))} className={`${inp} mt-[7px] resize-y`} />
                </label>
                <label className="block mf-label">Payout Account Details
                  <input placeholder="Bank / UPI / PayPal / Razorpay / Stripe / Cashfree / Card last 4 (never full card #)" value={pForm.payoutDetails} onChange={(e) => setPForm((p) => ({ ...p, payoutDetails: e.target.value }))} className={`${inp} mt-[7px]`} />
                </label>
                <div className="mf-actions !mt-2">
                  <span className="mf-hint">Admin reviews new profiles before workshops go public.</span>
                  <button type="submit" disabled={busy} className="mf-primary">
                    <Save size={15} /> {busy ? "Saving…" : "Save Provider Profile"}
                  </button>
                </div>
              </form>
            )}

            {/* ── TAB: Create / Edit Workshop ── */}
            {tab === "create" && (
              !provider ? (
                <div className="mf-session border-amber-500/40 bg-amber-500/10 space-y-3">
                  <p className="text-sm font-bold text-amber-800 dark:text-amber-300">
                    Complete your Provider Profile first before creating a workshop.
                  </p>
                  <button type="button" onClick={() => setTab("profile")} className="mf-primary">
                    <UserCheck size={15} /> Go to Provider Profile
                  </button>
                </div>
              ) : (
                <form onSubmit={submitWorkshop} className="space-y-5">
                  {editingSlug && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/35 bg-primary/8 px-4 py-2.5 text-xs">
                      <span>Editing workshop: <strong>{title || editingSlug}</strong></span>
                      <button
                        type="button"
                        onClick={() => {
                          resetWorkshopForm();
                          setTab("mine");
                        }}
                        className="mf-link !min-h-0 !p-0"
                      >
                        Cancel editing
                      </button>
                    </div>
                  )}

                  {/* Section 1: Basic Details */}
                  <div className="mf-session space-y-4">
                    <p className="mf-label">1. Basic Details</p>
                    <label className="block mf-label">Workshop Title *
                      <input required minLength={4} placeholder="e.g. Directing Actors for Independent Cinema" value={title} onChange={(e) => setTitle(e.target.value)} className={`${inp} mt-[7px]`} />
                    </label>
                    <div className="mf-grid">
                      <label>Category
                        <select value={category} onChange={(e) => { setCategory(e.target.value); const found = WORKSHOP_CATEGORIES.find((c) => c.category === e.target.value); if (found) setSubject(found.subjects[0]); }} className={inp}>
                          {WORKSHOP_CATEGORIES.map((c) => <option key={c.category} value={c.category}>{c.category}</option>)}
                        </select>
                      </label>
                      <label>Subject
                        <select value={subject} onChange={(e) => setSubject(e.target.value)} className={inp}>
                          {activeCategoryObj.subjects.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </label>
                      <label>Format
                        <select value={formatType} onChange={(e) => setFormatType(e.target.value)} className={inp}>
                          {WORKSHOP_FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
                        </select>
                      </label>
                      <label>Skill Level
                        <select value={skillLevel} onChange={(e) => setSkillLevel(e.target.value)} className={inp}>
                          {WORKSHOP_SKILL_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                        </select>
                      </label>
                      <label>Delivery Mode
                        <select value={mode} onChange={(e) => setMode(e.target.value)} className={inp}>
                          {WORKSHOP_MODES.map((m) => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </label>
                      <label>Target Audience
                        <select value={targetAudience} onChange={(e) => setTargetAudience(e.target.value as "creator" | "organizer" | "all")} className={inp}>
                          <option value="creator">Creators / Submitters</option>
                          <option value="organizer">Festival Organizers</option>
                          <option value="all">All Audiences</option>
                        </select>
                      </label>
                    </div>
                    <label className="block mf-label">Description
                      <textarea rows={3} placeholder="Explain what makes this workshop valuable." value={description} onChange={(e) => setDescription(e.target.value)} className={`${inp} mt-[7px] resize-y`} />
                    </label>
                    <div className="mf-grid">
                      <label>Learning Objectives
                        <textarea rows={2} placeholder="Key outcomes participants achieve." value={objectives} onChange={(e) => setObjectives(e.target.value)} className={`${inp} resize-y`} />
                      </label>
                      <label>Topics Covered
                        <textarea rows={2} placeholder="Modules, chapters, or live demos." value={topics} onChange={(e) => setTopics(e.target.value)} className={`${inp} resize-y`} />
                      </label>
                    </div>
                  </div>

                  {/* Section 2: Schedule, Venue & Video / Meeting Links */}
                  <div className="mf-session space-y-4">
                    <p className="mf-label">2. Schedule, Venue &amp; Video Links</p>
                    <div className="mf-grid">
                      <label>Start Date &amp; Time
                        <input type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} className={inp} />
                      </label>
                      <label>Duration (minutes)
                        <input type="number" min={15} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className={inp} />
                      </label>
                    </div>

                    {isPhysical && (
                      <div className="mf-grid">
                        <label>Venue Name
                          <input placeholder="e.g. Studio Stage A" value={venueName} onChange={(e) => setVenueName(e.target.value)} className={inp} />
                        </label>
                        <label>Venue Address
                          <input placeholder="Street, city, postal code" value={venueAddress} onChange={(e) => setVenueAddress(e.target.value)} className={inp} />
                        </label>
                      </div>
                    )}

                    {/* Promo / Trailer Video URL (PUBLIC on /workshops/[slug]) */}
                    <MediaLinkField
                      id="ws-promo-url"
                      label="Promo / Trailer Video URL"
                      hint="Optional teaser or intro video shown publicly on your workshop listing page."
                      value={promoMediaUrl}
                      onChange={setPromoMediaUrl}
                      provider={promoProvider}
                      onProviderChange={setPromoProvider}
                      allowedProviders={["YouTube", "Vimeo", "External link"]}
                      inputClass={inp}
                      privacyNote="Public"
                    />

                    {/* Live Meeting / Streaming Link (PRIVATE — attendees only) */}
                    <MediaLinkField
                      id="ws-meeting-url"
                      label={isVirtual ? "Online Meeting / Live Stream Link" : "Recording / Online Access Link (optional)"}
                      hint={isVirtual
                        ? "Where registered participants join this live workshop or session."
                        : "Optional backup meeting or recorded replay link for registered participants."}
                      value={meetingLink}
                      onChange={setMeetingLink}
                      provider={meetingProvider}
                      onProviderChange={setMeetingProvider}
                      allowedProviders={providers}
                      inputClass={inp}
                      privacyNote="Attendees only"
                    />

                    {/* Optional Cover Image URL */}
                    <div className="space-y-2">
                      <label htmlFor="ws-cover-url" className={lbl + " flex items-center gap-1.5 !mb-0"}>
                        <ImageIcon size={14} className="text-[var(--mf-accent)]" /> Cover Image URL <span className="font-normal opacity-65">(optional)</span>
                      </label>
                      <input
                        id="ws-cover-url"
                        type="text"
                        placeholder="https://... or /uploads/..."
                        value={coverImage}
                        onChange={(e) => setCoverImage(e.target.value)}
                        className={inp}
                      />
                      {coverImage.trim() && (webUrl(coverImage.trim()) || (coverImage.trim().startsWith("/") && !coverImage.trim().startsWith("//"))) && (
                        <img
                          src={coverImage.trim()}
                          alt="Workshop cover preview"
                          className="h-32 w-full sm:w-64 rounded-xl border border-slate-200 dark:border-slate-700 object-cover"
                        />
                      )}
                    </div>
                  </div>

                  {/* Section 3: Tickets, Features & Certificate */}
                  <div className="mf-session space-y-4">
                    <p className="mf-label">3. Tickets, Features &amp; Certificate</p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <label className="mf-label">Ticket Tier Name
                        <input value={ticketName} onChange={(e) => setTicketName(e.target.value)} className={`${inp} mt-[7px]`} placeholder="Standard Pass" />
                      </label>
                      <label className="mf-label">Price (USD, 0 = Free)
                        <input type="number" min={0} step="0.01" value={ticketPrice} onChange={(e) => setTicketPrice(Number(e.target.value))} className={`${inp} mt-[7px]`} />
                      </label>
                      <label className="mf-label">Seat Capacity
                        <input type="number" min={1} value={ticketCapacity} onChange={(e) => setTicketCapacity(Number(e.target.value))} className={`${inp} mt-[7px]`} />
                      </label>
                    </div>

                    <div className="mf-choices">
                      {([
                        [prerequisiteRequired, setPrerequisiteRequired, "Prerequisite required"],
                        [hasQaSession, setHasQaSession, "Q&A session"],
                        [hasAssignments, setHasAssignments, "Assignments"],
                        [hasRecordings, setHasRecordings, "Recordings included"],
                        [hasLearningMaterials, setHasLearningMaterials, "Learning materials"],
                        [certificateIncluded, setCertificateIncluded, "Certificate included"],
                      ] as const).map(([val, setter, text]) => (
                        <button
                          key={text}
                          type="button"
                          aria-pressed={val}
                          onClick={() => setter(!val)}
                        >
                          <span>{val ? <Check size={11} strokeWidth={3} /> : null}</span>
                          {text}
                        </button>
                      ))}
                    </div>

                    {prerequisiteRequired && (
                      <label className="block mf-label">Prerequisite Details
                        <input placeholder="e.g. Basic familiarity with editing software" value={prerequisiteDetails} onChange={(e) => setPrerequisiteDetails(e.target.value)} className={`${inp} mt-[7px]`} />
                      </label>
                    )}

                    {certificateIncluded && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <label className="mf-label">Certificate Type
                          <select value={certificateType} onChange={(e) => setCertificateType(e.target.value)} className={`${inp} mt-[7px]`}>
                            {WORKSHOP_CERTIFICATE_TYPES.map((ct) => <option key={ct} value={ct}>{ct}</option>)}
                          </select>
                        </label>
                        <label className="mf-label">Issuance Rule
                          <select value={certificateRule} onChange={(e) => setCertificateRule(e.target.value)} className={`${inp} mt-[7px]`}>
                            {WORKSHOP_CERTIFICATE_RULES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                          </select>
                        </label>
                        <label className="mf-label">Min Attendance (%)
                          <input type="number" min={0} max={100} value={minAttendancePct} onChange={(e) => setMinAttendancePct(Number(e.target.value))} className={`${inp} mt-[7px]`} />
                        </label>
                      </div>
                    )}

                    <p className="mf-hint flex items-center gap-1.5">
                      <Info size={13} className="shrink-0" />
                      Default commission: Free = 0%, Paid = 15% + 3% + $0.30 processing fee (adjustable by Super Admin).
                    </p>
                  </div>

                  <div className="mf-actions">
                    <button type="button" className="mf-secondary" onClick={() => { resetWorkshopForm(); setTab("mine"); }}>
                      Cancel
                    </button>
                    <button type="submit" disabled={busy} className="mf-primary">
                      <Save size={15} /> {busy ? "Saving…" : editingSlug ? "Save Workshop Changes" : "Save Workshop Draft"}
                    </button>
                  </div>
                </form>
              )
            )}

            {/* ── TAB: Participants & Certificates ── */}
            {tab === "attendance" && (
              <div className="mf-session space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <select value={selectedSlug} onChange={(e) => setSelectedSlug(e.target.value)} className={`${inp} sm:w-auto sm:min-w-[240px]`}>
                    {workshops.length === 0 && <option value="">No workshops available</option>}
                    {workshops.map((w) => <option key={w.slug} value={w.slug}>{w.title}</option>)}
                  </select>
                  <div className="flex flex-wrap gap-2">
                    {selectedSlug && (
                      <a href={`/api/v1/workshops/${encodeURIComponent(selectedSlug)}/attendance?format=csv`} className="mf-secondary">
                        Export Attendees CSV
                      </a>
                    )}
                    <button type="button" disabled={busy || !selectedSlug} onClick={() => void issueCertificates()} className="mf-primary !bg-emerald-600">
                      <Award size={14} /> Issue Eligible Certificates
                    </button>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    placeholder="Scan or paste QR code (BOZQR-...)"
                    value={qrScan}
                    onChange={(e) => setQrScan(e.target.value)}
                    className={`${inp} font-mono flex-1`}
                  />
                  <button type="button" onClick={() => void checkInByQr(qrScan, true)} className="mf-primary shrink-0">
                    Check In
                  </button>
                </div>
                {attendees.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    No attendees registered for this workshop yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-700">
                        <tr>
                          <th className="py-2 pr-3">Participant</th>
                          <th className="py-2 pr-3">Ticket / QR</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {attendees.map((a) => (
                          <tr key={a.id}>
                            <td className="py-2.5 pr-3 font-semibold">{a.fullName}<div className="text-[11px] font-normal text-slate-500">{a.email}</div></td>
                            <td className="py-2.5 pr-3 font-mono text-[11px]">{a.ticketCode}<div>{a.qrCode}</div></td>
                            <td className="py-2.5 pr-3">{a.checkedIn ? <span className="text-emerald-600 dark:text-emerald-400 font-bold">Checked In</span> : "Pending"}</td>
                            <td className="py-2.5">
                              <button type="button" onClick={() => void checkInByQr(a.qrCode, !a.checkedIn)} className="mf-secondary !min-h-[32px] !py-1 !px-3">
                                {a.checkedIn ? "Undo" : "Mark Attended"}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* ── TAB: My Workshops ── */}
            {tab === "mine" && (
              <div className="space-y-4">
                {workshops.length === 0 ? (
                  <div className="mf-session border-dashed text-center space-y-3 py-10">
                    <Calendar size={28} className="mx-auto text-slate-400" />
                    <p className="text-sm font-bold">No workshops created yet</p>
                    <p className="mf-hint">
                      {provider
                        ? "Create your first workshop draft with video preview links and tickets."
                        : "Complete your Provider Profile first, then list your first workshop."}
                    </p>
                    <button
                      type="button"
                      onClick={() => setTab(provider ? "create" : "profile")}
                      className="mf-primary mx-auto"
                    >
                      {provider ? <><Plus size={15} /> Create First Workshop</> : <><UserCheck size={15} /> Complete Provider Profile</>}
                    </button>
                  </div>
                ) : (
                  workshops.map((w) => {
                    const allowedNext = WORKSHOP_PROVIDER_TRANSITIONS[w.status] ?? [];
                    return (
                      <div key={w.id} className="mf-session space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="mf-badge uppercase !text-[10px]">
                                {WORKSHOP_STATUS_LABELS[w.status] ?? w.status}
                              </span>
                              {w.promoMediaUrl && <span className="mf-badge !text-[10px]">Promo Video</span>}
                              {w.meetingLink && <span className="mf-badge !text-[10px]">Meeting Link</span>}
                            </div>
                            <h4 className="mt-2 text-base font-extrabold">{w.title}</h4>
                            <p className="mf-hint">{w.category} · {w.formatType} · {w.mode} · {w.availableSeats}/{w.totalCapacity} open</p>
                            {w.adminNote && <p className="mt-1 text-xs font-semibold text-amber-700 dark:text-amber-300">Admin note: {w.adminNote}</p>}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={() => void openEditWorkshop(w.slug)} className="mf-secondary !min-h-[34px] !py-1 !px-3">
                              <Pencil size={13} /> Edit
                            </button>
                            <Link href={`/workshops/${w.slug}`} target="_blank" rel="noopener noreferrer" className="mf-secondary !min-h-[34px] !py-1 !px-3">
                              Preview <ArrowUpRight size={13} />
                            </Link>
                            {w.status === "draft" && (
                              <button
                                type="button"
                                onClick={() => void deleteDraft(w.slug)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 px-3 py-1 text-xs font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/10"
                              >
                                <Trash2 size={13} /> Delete
                              </button>
                            )}
                            {allowedNext.map((ns) => (
                              <button key={ns} type="button" onClick={() => void transitionWorkshop(w.slug, ns)} className="mf-primary !min-h-[34px] !py-1 !px-3">
                                → {WORKSHOP_STATUS_LABELS[ns]}
                              </button>
                            ))}
                          </div>
                        </div>
                        {w.analytics && (
                          <div className="grid grid-cols-2 gap-3 border-t border-slate-200/70 pt-3 text-xs sm:grid-cols-4 dark:border-slate-800">
                            <div><span className="mf-hint block">Bookings</span><strong>{w.analytics.totalBookings} ({w.analytics.confirmedSeats} seats)</strong></div>
                            <div><span className="mf-hint block">Gross Revenue</span><strong>${w.analytics.grossRevenue.toFixed(2)}</strong></div>
                            <div><span className="mf-hint block">Net Provider</span><strong>${w.analytics.netProviderRevenue.toFixed(2)}</strong></div>
                            <div><span className="mf-hint block">Attendance Rate</span><strong>{w.analytics.attendanceRate}%</strong></div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
