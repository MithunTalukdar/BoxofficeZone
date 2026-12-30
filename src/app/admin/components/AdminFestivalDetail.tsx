"use client";

import { useState } from "react";
import AdminMembershipEditor from "./AdminMembershipEditor";
import { computeAutoBadge } from "@/lib/festival-badge";
import { CURRENCY_LABELS, parseCurrencyCode } from "@/lib/currency";

// A festival's currency may be stored as a whole label ("INR (₹)") or a bare
// code ("INR"); the picker always works with the label.
const currencyLabelFor = (raw: string): string =>
  CURRENCY_LABELS.find((l) => l.startsWith(`${parseCurrencyCode(raw)} `)) ?? raw;
// The standard list, plus the current value if it isn't on it so it isn't lost.
const currencyOptionsFor = (raw: string): string[] => {
  const current = currencyLabelFor(raw);
  return (CURRENCY_LABELS as readonly string[]).includes(current) ? [...CURRENCY_LABELS] : [current, ...CURRENCY_LABELS];
};

type OrganizerProfile = {
  yourName: string | null;
  orgName: string | null;
  profileUrl: string | null;
  contactEmail: string | null;
  orgBio: string | null;
  phoneNo: string | null;
  gender: string | null;
  birthdate: string | null;
};

type Organizer = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  image: string | null;
  createdAt: string;
  suspended: boolean;
  organizerMembership: string;
  organizerProfile: OrganizerProfile | null;
};

export type FestivalDetail = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  location: string | null;
  language: string | null;
  timezone: string | null;
  isOnline: boolean;
  eventMode: string;
  eventTypes: string[];
  badge: string;
  badgeIsManual: boolean;
  isSponsored: boolean;
  isVerified: boolean;
  isAccredited: boolean;
  membership: string;
  membershipExpiresAt: string | null;
  yearsRunning: number;
  openDate: string | null;
  submissionCloseDate: string | null;
  notificationDate: string | null;
  resultPublishDate: string | null;
  eventStartDate: string | null;
  eventEndDate: string | null;
  fromTime: string | null;
  toTime: string | null;
  hasTickets: boolean;
  creatorCouponCode: string | null;
  creatorCouponDiscount: string | null;
  buyerCouponCode: string | null;
  buyerCouponDiscount: string | null;
  awardsDescription: string | null;
  coverImage: string | null;
  logo: string | null;
  tags: string[];
  eventCategories: string[];
  phone: string | null;
  email: string | null;
  address: string | null;
  website: string | null;
  companyName: string | null;
  companyRegistrationNumber: string | null;
  visibility: string;
  acceptSubmissions: boolean;
  allowMultipleSubmissions: boolean;
  requireScreenerLink: boolean;
  autoConfirm: boolean;
  publicResults: boolean;
  showEntryFees: boolean;
  dcpRequired: boolean;
  acceptDonation: boolean;
  trackingPrefix: string | null;
  trackingSuffix?: string | null;
  trackingStartNumber: number | null;
  currency: string;
  isOnHome: boolean;
  isOnSponsoredGrid: boolean;
  approvalStatus: string;
  suspended: boolean;
  rejectionReason: string | null;
  commissionRate: string | null;
  votingStartAt: string | null;
  votingEndAt: string | null;
  showVoting: boolean;
  createdAt: string;
  updatedAt: string;
  organizer: Organizer;
  categories: Array<{ id: string; name: string; description: string | null; standardFee: string | null; premiumFee: string | null; proFee: string | null; studentFee: string | null; completionDate: string | null; projectOriginCountry: string | null; studentOnly: boolean; password: string | null; runtimeType: string | null; runtimeValue: string | null; runtimeMax: string | null; projectTypes: string[] }>;
  deadlines: Array<{ id: string; title: string; date: string | null }>;
  eventDates: Array<{ id: string; title?: string | null; date: string | null; timingFrom: string | null; timingTo: string | null; timezone?: string | null }>;
  venues: Array<{ id: string; name: string; address: string | null; mapUrl: string | null; assignedDates: string[] }>;
  organizers: Array<{ id: string; name: string; designation: string | null; image: string | null }>;
  rules: Array<{ id: string; title: string; description: string | null }>;
  awards: Array<{ id: string; title: string; description: string | null; icon: string | null }>;
  attachments: Array<{ id: string; title: string; url: string; type: string }>;
  programs: Array<{ id: string; name: string; fileName: string | null; fileUrl: string | null }>;
  gallery: Array<{ id: string; url: string }>;
  sponsors: Array<{ id: string; title: string | null; logo: string }>;
  news: Array<{ id: string; newsName: string; publisherName: string | null; newsUrl: string | null; thumbnailUrl: string | null }>;
  socialLinks: Array<{ id: string; platform: string; url: string }>;
  results: Array<{ id: string; edition: string; title: string; description: string | null; status: string; selections: number; awards: number; publishedAt: string | null }>;
  accreditations: Array<{ id: string; type: string; title: string | null; subtitle: string | null; logo: string | null }>;
  venueVerification: {
    id: string;
    venueNameAddress: string;
    contactInfo: string;
    pastEventHistory: string | null;
    websiteOrSocial: string | null;
    eventMode: string;
    streamingPlatform: string | null;
    platformLinks: { url: string; assignedDates?: string[] }[] | null;
    proofDocs: { url: string; filename: string | null }[];
    pastEventDocs: { url: string; filename: string | null }[] | null;
    websiteLinks: string[] | null;
    status: string;
    reviewedAt: string | null;
    reviewNote: string | null;
    submittedAt: string;
  } | null;
  _count: { submissions: number; ticketOrders: number; judges: number; reviews: number; donations: number; favoritedBy: number };
};

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatDateTime(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("sv-SE", { hour12: false }).slice(0, 16);
}

// yyyy-mm-dd for a <input type="date">
function toInputDate(iso: string | null) {
  if (!iso) return "";
  return iso.slice(0, 10);
}

// yyyy-mm-ddThh:mm for a <input type="datetime-local">
function toInputDateTime(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
      <span className="text-xs text-slate-400 shrink-0">{label}</span>
      <span className="text-xs font-bold text-slate-800 dark:text-white text-right break-words">{value}</span>
    </div>
  );
}

function Bool({ v }: { v: boolean }) {
  return <span className={v ? "text-[#1cac78]" : "text-slate-400"}>{v ? "Yes" : "No"}</span>;
}

function Section({ title, children, count }: { title: string; children: React.ReactNode; count?: number }) {
  return (
    <div className="glass rounded-xl p-5">
      <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-3">
        {title}
        {count !== undefined && <span className="ml-1.5 text-slate-300 dark:text-slate-600">({count})</span>}
      </h3>
      {children}
    </div>
  );
}

function Empty() {
  return <p className="text-xs text-slate-400 italic">Nothing entered.</p>;
}

function Tag({ children }: { children: React.ReactNode }) {
  return <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300">{children}</span>;
}

const VERIFICATION_STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-500/10 text-amber-500",
  approved: "bg-[#1cac78]/10 text-[#1cac78]",
  rejected: "bg-[#e22635]/10 text-[#e22635]",
};

const inputCls = "w-full text-right bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20";
const inputClsLeft = inputCls.replace("text-right", "text-left");

// A field that renders as a Row in read mode and a bare input in edit mode —
// covers the vast majority of scalar fields across every editable section
// below without repeating the read/write branch at every call site.
function EditRow({
  label,
  editing,
  value,
  displayValue,
}: {
  label: string;
  editing: boolean;
  value: React.ReactNode;
  displayValue: React.ReactNode;
}) {
  if (!editing) return <Row label={label} value={displayValue} />;
  return (
    <div className="flex items-start justify-between gap-4 py-2 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
      <span className="text-xs text-slate-400 shrink-0 pt-1.5">{label}</span>
      <span className="w-1/2 shrink-0">{value}</span>
    </div>
  );
}

type EditableForm = {
  name: string;
  description: string;
  location: string;
  language: string;
  timezone: string;
  isOnline: boolean;
  eventMode: string;
  eventTypes: string;
  badge: string;
  badgeIsManual: boolean;
  yearsRunning: string;
  awardsDescription: string;
  tags: string;
  eventCategories: string;

  phone: string;
  email: string;
  address: string;
  website: string;
  companyName: string;
  companyRegistrationNumber: string;

  openDate: string;
  submissionCloseDate: string;
  notificationDate: string;
  resultPublishDate: string;
  eventStartDate: string;
  eventEndDate: string;
  fromTime: string;
  toTime: string;
  votingStartAt: string;
  votingEndAt: string;
  showVoting: boolean;

  hasTickets: boolean;
  currency: string;
  showEntryFees: boolean;
  creatorCouponCode: string;
  creatorCouponDiscount: string;
  buyerCouponCode: string;
  buyerCouponDiscount: string;
  acceptDonation: boolean;

  visibility: string;
  acceptSubmissions: boolean;
  allowMultipleSubmissions: boolean;
  requireScreenerLink: boolean;
  autoConfirm: boolean;
  publicResults: boolean;
  dcpRequired: boolean;
  trackingPrefix: string;
  trackingSuffix: string;
  trackingStartNumber: string;

  approvalStatus: string;
  suspended: boolean;
  isVerified: boolean;
  isSponsored: boolean;
  isAccredited: boolean;
  commissionRate: string;
  isOnHome: boolean;
  isOnSponsoredGrid: boolean;

  deadlines: { id: string; title: string; date: string }[];
  eventDates: { id: string; title: string; date: string; timingFrom: string; timingTo: string; timezone: string }[];
  venues: { id: string; name: string; address: string; mapUrl: string }[];
  organizerStaff: { id: string; name: string; designation: string }[];
  rules: { id: string; title: string; description: string }[];
  awards: { id: string; title: string; description: string }[];
  attachments: { id: string; title: string; url: string; type: "file" | "link" }[];
  socialLinks: { id: string; platform: string; url: string }[];
};

function buildForm(f: FestivalDetail): EditableForm {
  return {
    name: f.name,
    description: f.description ?? "",
    location: f.location ?? "",
    language: f.language ?? "",
    timezone: f.timezone ?? "",
    isOnline: f.isOnline,
    eventMode: f.eventMode,
    eventTypes: f.eventTypes.join(", "),
    badge: f.badge,
    badgeIsManual: f.badgeIsManual,
    yearsRunning: String(f.yearsRunning ?? 0),
    awardsDescription: f.awardsDescription ?? "",
    tags: f.tags.join(", "),
    eventCategories: (f.eventCategories ?? []).join(", "),

    phone: f.phone ?? "",
    email: f.email ?? "",
    address: f.address ?? "",
    website: f.website ?? "",
    companyName: f.companyName ?? "",
    companyRegistrationNumber: f.companyRegistrationNumber ?? "",

    openDate: toInputDate(f.openDate),
    submissionCloseDate: toInputDate(f.submissionCloseDate),
    notificationDate: toInputDate(f.notificationDate),
    resultPublishDate: toInputDate(f.resultPublishDate),
    eventStartDate: toInputDate(f.eventStartDate),
    eventEndDate: toInputDate(f.eventEndDate),
    fromTime: f.fromTime ?? "",
    toTime: f.toTime ?? "",
    votingStartAt: toInputDateTime(f.votingStartAt),
    votingEndAt: toInputDateTime(f.votingEndAt),
    showVoting: f.showVoting,

    hasTickets: f.hasTickets,
    currency: f.currency,
    showEntryFees: f.showEntryFees,
    creatorCouponCode: f.creatorCouponCode ?? "",
    creatorCouponDiscount: f.creatorCouponDiscount ?? "",
    buyerCouponCode: f.buyerCouponCode ?? "",
    buyerCouponDiscount: f.buyerCouponDiscount ?? "",
    acceptDonation: f.acceptDonation,

    visibility: f.visibility,
    acceptSubmissions: f.acceptSubmissions,
    allowMultipleSubmissions: f.allowMultipleSubmissions,
    requireScreenerLink: f.requireScreenerLink,
    autoConfirm: f.autoConfirm,
    publicResults: f.publicResults,
    dcpRequired: f.dcpRequired,
    trackingPrefix: f.trackingPrefix ?? "",
    trackingSuffix: f.trackingSuffix ?? "",
    trackingStartNumber: String(f.trackingStartNumber ?? 1),

    approvalStatus: f.approvalStatus,
    suspended: f.suspended,
    isVerified: f.isVerified,
    isSponsored: f.isSponsored,
    isAccredited: f.isAccredited,
    commissionRate: f.commissionRate ?? "",
    isOnHome: f.isOnHome,
    isOnSponsoredGrid: f.isOnSponsoredGrid,

    deadlines: f.deadlines.map((d) => ({ id: d.id, title: d.title, date: toInputDate(d.date) })),
    eventDates: f.eventDates.map((d) => ({ id: d.id, title: d.title ?? "", date: toInputDate(d.date), timingFrom: d.timingFrom ?? "", timingTo: d.timingTo ?? "", timezone: d.timezone ?? "" })),
    venues: f.venues.map((v) => ({ id: v.id, name: v.name, address: v.address ?? "", mapUrl: v.mapUrl ?? "" })),
    organizerStaff: f.organizers.map((o) => ({ id: o.id, name: o.name, designation: o.designation ?? "" })),
    rules: f.rules.map((r) => ({ id: r.id, title: r.title, description: r.description ?? "" })),
    awards: f.awards.map((a) => ({ id: a.id, title: a.title, description: a.description ?? "" })),
    attachments: f.attachments.map((a) => ({ id: a.id, title: a.title, url: a.url, type: a.type === "file" ? "file" : "link" })),
    socialLinks: f.socialLinks.map((s) => ({ id: s.id, platform: s.platform, url: s.url })),
  };
}

function genId() {
  return Math.random().toString(36).slice(2);
}

function buildPayload(form: EditableForm) {
  return {
    name: form.name.trim(),
    description: form.description.trim() || null,
    location: form.location.trim() || null,
    language: form.language.trim() || null,
    timezone: form.timezone.trim() || null,
    isOnline: form.isOnline,
    eventMode: form.eventMode,
    eventTypes: form.eventTypes.split(",").map((s) => s.trim()).filter(Boolean),
    badge: form.badge,
    badgeIsManual: form.badgeIsManual,
    yearsRunning: Number(form.yearsRunning) || 0,
    awardsDescription: form.awardsDescription.trim() || null,
    tags: form.tags.split(",").map((s) => s.trim()).filter(Boolean),
    eventCategories: form.eventCategories.split(",").map((s) => s.trim()).filter(Boolean),

    phone: form.phone.trim() || null,
    email: form.email.trim() || null,
    address: form.address.trim() || null,
    website: form.website.trim() || null,
    companyName: form.companyName.trim() || null,
    companyRegistrationNumber: form.companyRegistrationNumber.trim() || null,

    openDate: form.openDate || null,
    submissionCloseDate: form.submissionCloseDate || null,
    notificationDate: form.notificationDate || null,
    resultPublishDate: form.resultPublishDate || null,
    eventStartDate: form.eventStartDate || null,
    eventEndDate: form.eventEndDate || null,
    fromTime: form.fromTime.trim() || null,
    toTime: form.toTime.trim() || null,
    votingStartAt: form.votingStartAt || null,
    votingEndAt: form.votingEndAt || null,
    showVoting: form.showVoting,

    hasTickets: form.hasTickets,
    currency: form.currency.trim() || "USD",
    showEntryFees: form.showEntryFees,
    creatorCouponCode: form.creatorCouponCode.trim() || null,
    creatorCouponDiscount: form.creatorCouponDiscount.trim() || null,
    buyerCouponCode: form.buyerCouponCode.trim() || null,
    buyerCouponDiscount: form.buyerCouponDiscount.trim() || null,
    acceptDonation: form.acceptDonation,

    visibility: form.visibility,
    acceptSubmissions: form.acceptSubmissions,
    allowMultipleSubmissions: form.allowMultipleSubmissions,
    requireScreenerLink: form.requireScreenerLink,
    autoConfirm: form.autoConfirm,
    publicResults: form.publicResults,
    dcpRequired: form.dcpRequired,
    trackingPrefix: form.trackingPrefix.trim() || null,
    trackingSuffix: form.trackingSuffix.trim() || null,
    trackingStartNumber: Number(form.trackingStartNumber) || 1,

    approvalStatus: form.approvalStatus,
    suspended: form.suspended,
    isVerified: form.isVerified,
    isSponsored: form.isSponsored,
    isAccredited: form.isAccredited,
    commissionRate: form.commissionRate.trim() === "" ? null : Number(form.commissionRate),
    isOnHome: form.isOnHome,
    isOnSponsoredGrid: form.isOnSponsoredGrid,

    deadlines: form.deadlines.map((d) => ({ id: d.id, title: d.title.trim(), date: d.date || null })),
    eventDates: form.eventDates.map((d) => ({ id: d.id, title: d.title.trim() || null, date: d.date || null, timingFrom: d.timingFrom.trim() || null, timingTo: d.timingTo.trim() || null, timezone: d.timezone.trim() || null })),
    venues: form.venues.map((v) => ({ id: v.id, name: v.name.trim(), address: v.address.trim() || null, mapUrl: v.mapUrl.trim() || null })),
    organizers: form.organizerStaff.map((o) => ({ id: o.id, name: o.name.trim(), designation: o.designation.trim() || null })),
    rules: form.rules.map((r) => ({ id: r.id, title: r.title.trim(), description: r.description.trim() || null })),
    awards: form.awards.map((a) => ({ id: a.id, title: a.title.trim(), description: a.description.trim() || null })),
    attachments: form.attachments.map((a) => ({ id: a.id, title: a.title.trim(), url: a.url.trim(), type: a.type })),
    socialLinks: form.socialLinks.filter((s) => s.url.trim()).map((s) => ({ id: s.id, platform: s.platform, url: s.url.trim() })),
  };
}

export default function AdminFestivalDetail({ festival: f, onBack, onPatch }: { festival: FestivalDetail; onBack: () => void; onPatch?: (festivalId: string, body: Record<string, unknown>) => Promise<void> }) {
  const p = f.organizer.organizerProfile;
  const [reviewNote, setReviewNote] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [organizerMembership, setOrganizerMembership] = useState(f.organizer.organizerMembership);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<EditableForm>(() => buildForm(f));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const canEdit = !!onPatch;

  const set = <K extends keyof EditableForm>(key: K, value: EditableForm[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  const startEdit = () => {
    setForm(buildForm(f));
    setSaveError("");
    setEditing(true);
  };
  const cancelEdit = () => {
    setEditing(false);
    setSaveError("");
  };

  const saveEdit = async () => {
    if (!onPatch) return;
    setSaving(true);
    setSaveError("");
    try {
      // Send ONLY what the admin actually changed. Re-sending every untouched field (and whole child
      // lists) used to overwrite newer data and wipe things like per-deadline fees.
      const next = buildPayload(form) as Record<string, unknown>;
      const base = buildPayload(buildForm(f)) as Record<string, unknown>;
      const changed = Object.fromEntries(Object.entries(next).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(base[k])));
      if (Object.keys(changed).length === 0) {
        setEditing(false);
        return;
      }
      await onPatch(f.id, changed);      setEditing(false);
    } catch {
      setSaveError("Couldn't save changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const reviewVenueVerification = async (status: "approved" | "rejected") => {
    if (!onPatch) return;
    setReviewBusy(true);
    try {
      await onPatch(f.id, { venueVerificationStatus: status, venueVerificationNote: reviewNote.trim() || undefined });
      setReviewNote("");
    } finally {
      setReviewBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          Back to festivals
        </button>

        {canEdit && (
          editing ? (
            <div className="flex items-center gap-2">
              {saveError && <span className="text-[11px] font-bold text-[#e22635]">{saveError}</span>}
              <button onClick={cancelEdit} disabled={saving} className="text-xs font-bold px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/60 disabled:opacity-50 transition-all">
                Cancel
              </button>
              <button onClick={saveEdit} disabled={saving} className="text-xs font-bold px-3.5 py-2 rounded-lg bg-primary text-white hover:bg-primary/90 disabled:opacity-50 transition-all">
                {saving ? "Saving…" : "Save Changes"}
              </button>
            </div>
          ) : (
            <button onClick={startEdit} className="text-xs font-bold px-3.5 py-2 rounded-lg bg-primary text-white hover:bg-primary/90 transition-all flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
              Edit Festival
            </button>
          )
        )}
      </div>

      {/* Header */}
      <div className="glass rounded-2xl p-6 space-y-3">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            {f.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={f.logo} alt="" className="w-14 h-14 rounded-xl object-cover shrink-0 border border-slate-100 dark:border-slate-800" />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-lg font-black text-slate-400 shrink-0">
                {f.name[0]?.toUpperCase() ?? "?"}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {editing ? (
                  <input value={form.name} onChange={(e) => set("name", e.target.value)} className={inputClsLeft + " text-lg font-black w-64"} />
                ) : (
                  <h2 className="text-lg font-black text-slate-800 dark:text-white truncate">{f.name}</h2>
                )}
                <span className="text-[10px] font-black uppercase tracking-wide px-2.5 py-1 rounded-full bg-primary/10 text-accent shrink-0">{f.approvalStatus}</span>
                {f.suspended && <span className="text-[10px] font-black uppercase tracking-wide px-2.5 py-1 rounded-full bg-[#e22635]/15 text-[#e22635] shrink-0">Suspended</span>}
              </div>
              <p className="text-xs text-slate-400">/{f.slug} &middot; created {formatDateTime(f.createdAt)} &middot; updated {formatDateTime(f.updatedAt)}</p>
            </div>
          </div>
          <a href={`/festivals/${f.slug}`} target="_blank" rel="noopener noreferrer" className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40 hover:text-accent transition-all shrink-0">
            View public page
          </a>
        </div>

        <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
          <span>{f._count.submissions} submissions</span>
          <span>{f._count.ticketOrders} ticket orders</span>
          <span>{f._count.judges} judges</span>
          <span>{f._count.reviews} reviews</span>
          <span>{f._count.donations} donations</span>
          <span>{f._count.favoritedBy} favorites</span>
        </div>

        {f.rejectionReason && (
          <p className="text-[11px] text-[#e22635] bg-[#e22635]/5 border border-[#e22635]/15 rounded-md px-2.5 py-1.5">
            <span className="font-bold">Rejection reason:</span> {f.rejectionReason}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Section title="Overview">
          <EditRow label="Description" editing={editing} displayValue={f.description || "—"}
            value={<textarea rows={2} value={form.description} onChange={(e) => set("description", e.target.value)} className={inputClsLeft + " resize-none"} />} />
          <EditRow label="Location" editing={editing} displayValue={f.location || "—"}
            value={<input value={form.location} onChange={(e) => set("location", e.target.value)} className={inputClsLeft} />} />
          <EditRow label="Language" editing={editing} displayValue={f.language || "—"}
            value={<input value={form.language} onChange={(e) => set("language", e.target.value)} className={inputClsLeft} />} />
          <EditRow label="Timezone" editing={editing} displayValue={f.timezone || "—"}
            value={<input value={form.timezone} onChange={(e) => set("timezone", e.target.value)} className={inputClsLeft} />} />
          <EditRow label="Online" editing={editing} displayValue={<Bool v={f.isOnline} />}
            value={
              <select value={form.isOnline ? "yes" : "no"} onChange={(e) => set("isOnline", e.target.value === "yes")} className={inputClsLeft}>
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            } />
          <EditRow label="Event Mode" editing={editing} displayValue={f.eventMode}
            value={
              <select value={form.eventMode} onChange={(e) => set("eventMode", e.target.value)} className={inputClsLeft}>
                <option value="physical">physical</option>
                <option value="online">online</option>
                <option value="manage_only">manage_only</option>
              </select>
            } />
          <EditRow label="Event Types" editing={editing} displayValue={f.eventTypes.length ? f.eventTypes.join(", ") : "—"}
            value={<input value={form.eventTypes} onChange={(e) => set("eventTypes", e.target.value)} placeholder="Comma-separated" className={inputClsLeft} />} />
          <EditRow label="Categories" editing={editing}
            displayValue={(f.eventCategories ?? []).length ? <div className="flex flex-wrap gap-1 justify-end">{(f.eventCategories ?? []).map(t => <Tag key={t}>{t}</Tag>)}</div> : "—"}
            value={<input value={form.eventCategories} onChange={(e) => set("eventCategories", e.target.value)} placeholder="Comma-separated" className={inputClsLeft} />} />
          <EditRow label="Genres (tags)" editing={editing}
            displayValue={f.tags.length ? <div className="flex flex-wrap gap-1 justify-end">{f.tags.map(t => <Tag key={t}>{t}</Tag>)}</div> : "—"}
            value={<input value={form.tags} onChange={(e) => set("tags", e.target.value)} placeholder="Comma-separated" className={inputClsLeft} />} />
          <EditRow label="Badge" editing={editing}
            displayValue={f.badgeIsManual ? `${f.badge} (manual)` : `${computeAutoBadge(f.openDate, f.submissionCloseDate)} (auto)`}
            value={
              <div className="flex flex-col items-end gap-1.5">
                <label className="flex items-center gap-1.5 text-xs text-slate-500">
                  <input type="checkbox" checked={form.badgeIsManual} onChange={(e) => set("badgeIsManual", e.target.checked)} />
                  Manual override
                </label>
                {form.badgeIsManual ? (
                  <input value={form.badge} onChange={(e) => set("badge", e.target.value)} placeholder="NEW / OPEN / SOON / CLOSED" className={inputClsLeft} />
                ) : (
                  <span className="text-sm text-slate-400">
                    Auto: {computeAutoBadge(form.openDate, form.submissionCloseDate)} (follows Open/Submission Close dates)
                  </span>
                )}
              </div>
            } />
          <EditRow label="Years Running" editing={editing} displayValue={f.yearsRunning}
            value={<input type="number" min={0} value={form.yearsRunning} onChange={(e) => set("yearsRunning", e.target.value)} className={inputClsLeft} />} />
          <EditRow label="Awards Description" editing={editing} displayValue={f.awardsDescription || "—"}
            value={<textarea rows={2} value={form.awardsDescription} onChange={(e) => set("awardsDescription", e.target.value)} className={inputClsLeft + " resize-none"} />} />
        </Section>

        <Section title="Contact & Company">
          <EditRow label="Phone" editing={editing} displayValue={f.phone || "—"}
            value={<input value={form.phone} onChange={(e) => set("phone", e.target.value)} className={inputClsLeft} />} />
          <EditRow label="Email" editing={editing} displayValue={f.email || "—"}
            value={<input value={form.email} onChange={(e) => set("email", e.target.value)} className={inputClsLeft} />} />
          <EditRow label="Address" editing={editing} displayValue={f.address || "—"}
            value={<input value={form.address} onChange={(e) => set("address", e.target.value)} className={inputClsLeft} />} />
          <EditRow label="Website" editing={editing} displayValue={f.website || "—"}
            value={<input value={form.website} onChange={(e) => set("website", e.target.value)} className={inputClsLeft} />} />
          <EditRow label="Company Name" editing={editing} displayValue={f.companyName || "—"}
            value={<input value={form.companyName} onChange={(e) => set("companyName", e.target.value)} className={inputClsLeft} />} />
          <EditRow label="Company Reg. No." editing={editing} displayValue={f.companyRegistrationNumber || "—"}
            value={<input value={form.companyRegistrationNumber} onChange={(e) => set("companyRegistrationNumber", e.target.value)} className={inputClsLeft} />} />
        </Section>

        <Section title="Dates & Deadlines">
          <EditRow label="Open Date" editing={editing} displayValue={formatDate(f.openDate)}
            value={<input type="date" value={form.openDate} onChange={(e) => set("openDate", e.target.value)} className={inputClsLeft} />} />
          <EditRow label="Submission Close" editing={editing} displayValue={formatDate(f.submissionCloseDate)}
            value={<input type="date" value={form.submissionCloseDate} onChange={(e) => set("submissionCloseDate", e.target.value)} className={inputClsLeft} />} />
          <EditRow label="Notification Date" editing={editing} displayValue={formatDate(f.notificationDate)}
            value={<input type="date" value={form.notificationDate} onChange={(e) => set("notificationDate", e.target.value)} className={inputClsLeft} />} />
          <EditRow label="Result Publish" editing={editing} displayValue={formatDate(f.resultPublishDate)}
            value={<input type="date" value={form.resultPublishDate} onChange={(e) => set("resultPublishDate", e.target.value)} className={inputClsLeft} />} />
          <EditRow label="Event Start" editing={editing} displayValue={formatDate(f.eventStartDate)}
            value={<input type="date" value={form.eventStartDate} onChange={(e) => set("eventStartDate", e.target.value)} className={inputClsLeft} />} />
          <EditRow label="Event End" editing={editing} displayValue={formatDate(f.eventEndDate)}
            value={<input type="date" value={form.eventEndDate} onChange={(e) => set("eventEndDate", e.target.value)} className={inputClsLeft} />} />
          <EditRow label="Time" editing={editing} displayValue={f.fromTime && f.toTime ? `${f.fromTime} – ${f.toTime}` : "—"}
            value={
              <div className="flex gap-1.5">
                <input type="time" value={form.fromTime} onChange={(e) => set("fromTime", e.target.value)} className={inputClsLeft} />
                <input type="time" value={form.toTime} onChange={(e) => set("toTime", e.target.value)} className={inputClsLeft} />
              </div>
            } />
          <EditRow label="Voting Window" editing={editing} displayValue={f.votingStartAt || f.votingEndAt ? `${formatDateTime(f.votingStartAt)} – ${formatDateTime(f.votingEndAt)}` : "—"}
            value={
              <div className="flex flex-col gap-1.5">
                <input type="datetime-local" value={form.votingStartAt} onChange={(e) => set("votingStartAt", e.target.value)} className={inputClsLeft} />
                <input type="datetime-local" value={form.votingEndAt} onChange={(e) => set("votingEndAt", e.target.value)} className={inputClsLeft} />
              </div>
            } />
          <EditRow label="Show Voting" editing={editing} displayValue={<Bool v={f.showVoting} />}
            value={
              <select value={form.showVoting ? "yes" : "no"} onChange={(e) => set("showVoting", e.target.value === "yes")} className={inputClsLeft}>
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            } />
          {editing && (
            <p className="text-[10px] text-amber-600 dark:text-amber-400 pt-2">
              Admin edits here bypass the organizer&apos;s two-change, later-only date lock — use this to fulfil a support ticket request.
            </p>
          )}
        </Section>

        <Section title="Tickets, Coupons & Currency">
          <EditRow label="Has Tickets" editing={editing} displayValue={<Bool v={f.hasTickets} />}
            value={
              <select value={form.hasTickets ? "yes" : "no"} onChange={(e) => set("hasTickets", e.target.value === "yes")} className={inputClsLeft}>
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            } />
          <EditRow label="Currency" editing={editing} displayValue={f.currency}
            value={
              <div className="space-y-1.5">
                <select value={currencyLabelFor(form.currency)} onChange={(e) => set("currency", e.target.value)} className={inputClsLeft}>
                  {currencyOptionsFor(form.currency).map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                {parseCurrencyCode(form.currency) !== parseCurrencyCode(f.currency) && (
                  <p className="text-[10px] text-amber-600 dark:text-amber-400">
                    Changing the currency does not convert any amounts. Existing entry fees and ticket prices keep their numbers and are shown in the new currency (500 {parseCurrencyCode(f.currency)} becomes 500 {parseCurrencyCode(form.currency)}), so update the prices too. Payments already made stay in their original currency.
                  </p>
                )}
              </div>
            } />
          <EditRow label="Show Entry Fees" editing={editing} displayValue={<Bool v={f.showEntryFees} />}
            value={
              <select value={form.showEntryFees ? "yes" : "no"} onChange={(e) => set("showEntryFees", e.target.value === "yes")} className={inputClsLeft}>
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            } />
          <EditRow label="Creator Coupon" editing={editing} displayValue={f.creatorCouponCode ? `${f.creatorCouponCode} (${f.creatorCouponDiscount ?? "—"})` : "—"}
            value={
              <div className="flex gap-1.5">
                <input value={form.creatorCouponCode} onChange={(e) => set("creatorCouponCode", e.target.value)} placeholder="Code" className={inputClsLeft} />
                <input value={form.creatorCouponDiscount} onChange={(e) => set("creatorCouponDiscount", e.target.value)} placeholder="Discount" className={inputClsLeft} />
              </div>
            } />
          <EditRow label="Buyer Coupon" editing={editing} displayValue={f.buyerCouponCode ? `${f.buyerCouponCode} (${f.buyerCouponDiscount ?? "—"})` : "—"}
            value={
              <div className="flex gap-1.5">
                <input value={form.buyerCouponCode} onChange={(e) => set("buyerCouponCode", e.target.value)} placeholder="Code" className={inputClsLeft} />
                <input value={form.buyerCouponDiscount} onChange={(e) => set("buyerCouponDiscount", e.target.value)} placeholder="Discount" className={inputClsLeft} />
              </div>
            } />
          <EditRow label="Accept Donation" editing={editing} displayValue={<Bool v={f.acceptDonation} />}
            value={
              <select value={form.acceptDonation ? "yes" : "no"} onChange={(e) => set("acceptDonation", e.target.value === "yes")} className={inputClsLeft}>
                <option value="no">No</option>
                <option value="yes">Yes</option>
              </select>
            } />
        </Section>

        <Section title="Submission Settings">
          <EditRow label="Visibility" editing={editing} displayValue={f.visibility}
            value={
              <select value={form.visibility} onChange={(e) => set("visibility", e.target.value)} className={inputClsLeft}>
                {["public", "private", "unlisted", "draft", "creator"].map(v => <option key={v} value={v}>{v}</option>)}
              </select>
            } />
          <EditRow label="Accept Submissions" editing={editing} displayValue={<Bool v={f.acceptSubmissions} />}
            value={
              <select value={form.acceptSubmissions ? "yes" : "no"} onChange={(e) => set("acceptSubmissions", e.target.value === "yes")} className={inputClsLeft}>
                <option value="no">No</option><option value="yes">Yes</option>
              </select>
            } />
          <EditRow label="Allow Multiple Submissions" editing={editing} displayValue={<Bool v={f.allowMultipleSubmissions} />}
            value={
              <select value={form.allowMultipleSubmissions ? "yes" : "no"} onChange={(e) => set("allowMultipleSubmissions", e.target.value === "yes")} className={inputClsLeft}>
                <option value="no">No</option><option value="yes">Yes</option>
              </select>
            } />
          <EditRow label="Require Screener Link" editing={editing} displayValue={<Bool v={f.requireScreenerLink} />}
            value={
              <select value={form.requireScreenerLink ? "yes" : "no"} onChange={(e) => set("requireScreenerLink", e.target.value === "yes")} className={inputClsLeft}>
                <option value="no">No</option><option value="yes">Yes</option>
              </select>
            } />
          <EditRow label="Auto Confirm" editing={editing} displayValue={<Bool v={f.autoConfirm} />}
            value={
              <select value={form.autoConfirm ? "yes" : "no"} onChange={(e) => set("autoConfirm", e.target.value === "yes")} className={inputClsLeft}>
                <option value="no">No</option><option value="yes">Yes</option>
              </select>
            } />
          <EditRow label="Public Results" editing={editing} displayValue={<Bool v={f.publicResults} />}
            value={
              <select value={form.publicResults ? "yes" : "no"} onChange={(e) => set("publicResults", e.target.value === "yes")} className={inputClsLeft}>
                <option value="no">No</option><option value="yes">Yes</option>
              </select>
            } />
          <EditRow label="DCP Required" editing={editing} displayValue={<Bool v={f.dcpRequired} />}
            value={
              <select value={form.dcpRequired ? "yes" : "no"} onChange={(e) => set("dcpRequired", e.target.value === "yes")} className={inputClsLeft}>
                <option value="no">No</option><option value="yes">Yes</option>
              </select>
            } />
          <EditRow label="Tracking Prefix" editing={editing} displayValue={f.trackingPrefix ? `${f.trackingPrefix} (start ${f.trackingStartNumber ?? 1})${f.trackingSuffix ? `, suffix ${f.trackingSuffix}` : ""}` : "—"}
            value={
              <div className="flex gap-1.5">
                <input value={form.trackingPrefix} onChange={(e) => set("trackingPrefix", e.target.value)} placeholder="Prefix" className={inputClsLeft} />
                <input type="number" min={1} value={form.trackingStartNumber} onChange={(e) => set("trackingStartNumber", e.target.value)} placeholder="Start #" className={inputClsLeft} />
                <input value={form.trackingSuffix} onChange={(e) => set("trackingSuffix", e.target.value)} placeholder="Suffix" className={inputClsLeft} />
              </div>
            } />
        </Section>

        <Section title="Admin Controls">
          <EditRow label="Approval Status" editing={editing} displayValue={f.approvalStatus}
            value={
              <select value={form.approvalStatus} onChange={(e) => set("approvalStatus", e.target.value)} className={inputClsLeft}>
                <option value="pending">pending</option>
                <option value="approved">approved</option>
                <option value="rejected">rejected</option>
              </select>
            } />
          <EditRow label="Suspended" editing={editing} displayValue={<Bool v={f.suspended} />}
            value={
              <select value={form.suspended ? "yes" : "no"} onChange={(e) => set("suspended", e.target.value === "yes")} className={inputClsLeft}>
                <option value="no">No</option><option value="yes">Yes</option>
              </select>
            } />
          <EditRow label="Verified" editing={editing} displayValue={<Bool v={f.isVerified} />}
            value={
              <select value={form.isVerified ? "yes" : "no"} onChange={(e) => set("isVerified", e.target.value === "yes")} className={inputClsLeft}>
                <option value="no">No</option><option value="yes">Yes</option>
              </select>
            } />
          <EditRow label="Sponsored" editing={editing} displayValue={<Bool v={f.isSponsored} />}
            value={
              <select value={form.isSponsored ? "yes" : "no"} onChange={(e) => set("isSponsored", e.target.value === "yes")} className={inputClsLeft}>
                <option value="no">No</option><option value="yes">Yes</option>
              </select>
            } />
          <EditRow label="Accredited" editing={editing} displayValue={<Bool v={f.isAccredited} />}
            value={
              <select value={form.isAccredited ? "yes" : "no"} onChange={(e) => set("isAccredited", e.target.value === "yes")} className={inputClsLeft}>
                <option value="no">No</option><option value="yes">Yes</option>
              </select>
            } />
          <Row label="Membership Tier" value={
            <AdminMembershipEditor
              userId={f.organizer.id}
              role="organizer"
              currentPlan={organizerMembership}
              onChanged={setOrganizerMembership}
            />
          } />
          <EditRow label="Commission Rate" editing={editing} displayValue={f.commissionRate ? `${f.commissionRate}%` : "Default"}
            value={<input type="number" min={0} max={100} value={form.commissionRate} onChange={(e) => set("commissionRate", e.target.value)} placeholder="Default" className={inputClsLeft} />} />
          <EditRow label="On Home" editing={editing} displayValue={<Bool v={f.isOnHome} />}
            value={
              <select value={form.isOnHome ? "yes" : "no"} onChange={(e) => set("isOnHome", e.target.value === "yes")} className={inputClsLeft}>
                <option value="no">No</option><option value="yes">Yes</option>
              </select>
            } />
          <EditRow label="On Sponsored Grid" editing={editing} displayValue={<Bool v={f.isOnSponsoredGrid} />}
            value={
              <select value={form.isOnSponsoredGrid ? "yes" : "no"} onChange={(e) => set("isOnSponsoredGrid", e.target.value === "yes")} className={inputClsLeft}>
                <option value="no">No</option><option value="yes">Yes</option>
              </select>
            } />
        </Section>
      </div>

      {(f.coverImage || f.logo || f.gallery.length > 0) && (
        <Section title="Media">
          <div className="flex flex-wrap gap-3">
            {f.coverImage && (
              <div>
                <p className="text-[10px] text-slate-400 mb-1">Cover</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.coverImage} alt="Cover" className="h-24 rounded-lg object-cover border border-slate-100 dark:border-slate-800" />
              </div>
            )}
            {f.logo && (
              <div>
                <p className="text-[10px] text-slate-400 mb-1">Logo</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.logo} alt="Logo" className="h-24 rounded-lg object-cover border border-slate-100 dark:border-slate-800" />
              </div>
            )}
            {f.gallery.map(g => (
              <div key={g.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.url} alt="" className="h-24 rounded-lg object-cover border border-slate-100 dark:border-slate-800" />
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section title="Categories" count={f.categories.length}>
        {f.categories.length === 0 ? <Empty /> : (
          <div className="space-y-3">
            {f.categories.map(c => (
              <div key={c.id} className="rounded-lg border border-slate-100 dark:border-slate-800 px-4 py-3">
                <p className="text-xs font-bold text-slate-800 dark:text-white">{c.name} {c.studentOnly && <span className="ml-1 text-[9px] font-black uppercase text-accent">Student Only</span>} {c.password && <span className="ml-1 text-[9px] font-black uppercase text-amber-500">Password Protected</span>}</p>
                {c.description && <p className="text-[11px] text-slate-400 mt-0.5">{c.description}</p>}
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[11px] text-slate-500">
                  {c.standardFee && <span>Standard: {c.standardFee}</span>}
                  {c.premiumFee && <span>Premium: {c.premiumFee}</span>}
                  {c.proFee && <span>Pro: {c.proFee}</span>}
                  {c.studentFee && <span>Student: {c.studentFee}</span>}
                  {c.completionDate && <span>Completed on or after {c.completionDate}</span>}
                  {c.projectOriginCountry && <span>Origin: {c.projectOriginCountry}</span>}
                  {(c.runtimeType || c.runtimeValue) && <span>Runtime: {c.runtimeType} {c.runtimeValue}{c.runtimeMax ? `–${c.runtimeMax}` : ""}</span>}
                  {c.projectTypes.length > 0 && <span>Types: {c.projectTypes.join(", ")}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Section title="Deadlines" count={editing ? form.deadlines.length : f.deadlines.length}>
          {editing ? (
            <div className="space-y-2.5">
              {form.deadlines.map((d, i) => (
                <div key={d.id} className="flex gap-1.5 items-center">
                  <input value={d.title} onChange={(e) => set("deadlines", form.deadlines.map((x, j) => j === i ? { ...x, title: e.target.value } : x))} placeholder="Title" className={inputClsLeft + " flex-1"} />
                  <input type="date" value={d.date} onChange={(e) => set("deadlines", form.deadlines.map((x, j) => j === i ? { ...x, date: e.target.value } : x))} className={inputClsLeft + " w-36 shrink-0"} />
                  <button type="button" onClick={() => set("deadlines", form.deadlines.filter((_, j) => j !== i))} className="p-1.5 text-slate-400 hover:text-[#e22635] shrink-0">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              ))}
              {form.deadlines.length < 5 && (
                <button type="button" onClick={() => set("deadlines", [...form.deadlines, { id: genId(), title: "", date: "" }])} className="text-[11px] font-bold text-accent hover:underline">
                  + Add deadline
                </button>
              )}
            </div>
          ) : f.deadlines.length === 0 ? <Empty /> : f.deadlines.map(d => <Row key={d.id} label={d.title} value={formatDate(d.date)} />)}
        </Section>

        <Section title="Event Dates" count={editing ? form.eventDates.length : f.eventDates.length}>
          {editing ? (
            <div className="space-y-2.5">
              {form.eventDates.map((d, i) => (
                <div key={d.id} className="flex gap-1.5 items-center flex-wrap">
                  <input type="text" value={d.title} placeholder="Session name" onChange={(e) => set("eventDates", form.eventDates.map((x, j) => j === i ? { ...x, title: e.target.value } : x))} className={inputClsLeft + " w-40"} />
                  <input type="date" value={d.date} onChange={(e) => set("eventDates", form.eventDates.map((x, j) => j === i ? { ...x, date: e.target.value } : x))} className={inputClsLeft + " w-36"} />
                  <input type="time" value={d.timingFrom} onChange={(e) => set("eventDates", form.eventDates.map((x, j) => j === i ? { ...x, timingFrom: e.target.value } : x))} className={inputClsLeft + " w-28"} />
                  <input type="time" value={d.timingTo} onChange={(e) => set("eventDates", form.eventDates.map((x, j) => j === i ? { ...x, timingTo: e.target.value } : x))} className={inputClsLeft + " w-28"} />
                  <select value={d.timezone} onChange={(e) => set("eventDates", form.eventDates.map((x, j) => j === i ? { ...x, timezone: e.target.value } : x))} className={inputClsLeft + " w-24"}>
                    <option value="">TZ</option>
                    {["IST", "UTC", "EST", "CST", "PST", "GMT", "CET", "JST", "AEST", "MST"].map(tz => <option key={tz} value={tz}>{tz}</option>)}
                  </select>
                  <button type="button" onClick={() => set("eventDates", form.eventDates.filter((_, j) => j !== i))} className="p-1.5 text-slate-400 hover:text-[#e22635] shrink-0">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => set("eventDates", [...form.eventDates, { id: genId(), title: "", date: "", timingFrom: "", timingTo: "", timezone: "" }])} className="text-[11px] font-bold text-accent hover:underline">
                + Add event date
              </button>
            </div>
          ) : f.eventDates.length === 0 ? <Empty /> : f.eventDates.map(d => <Row key={d.id} label={`${d.title ? d.title + " · " : ""}${formatDate(d.date)}`} value={d.timingFrom && d.timingTo ? `${d.timingFrom} – ${d.timingTo}${d.timezone ? ` ${d.timezone}` : ""}` : "—"} />)}
        </Section>

        <Section title="Venues" count={editing ? form.venues.length : f.venues.length}>
          {editing ? (
            <div className="space-y-3">
              {form.venues.map((v, i) => (
                <div key={v.id} className="space-y-1.5 pb-2 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
                  <div className="flex gap-1.5">
                    <input value={v.name} onChange={(e) => set("venues", form.venues.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} placeholder="Venue name" className={inputClsLeft + " flex-1"} />
                    <button type="button" onClick={() => set("venues", form.venues.filter((_, j) => j !== i))} className="p-1.5 text-slate-400 hover:text-[#e22635] shrink-0">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                  <input value={v.address} onChange={(e) => set("venues", form.venues.map((x, j) => j === i ? { ...x, address: e.target.value } : x))} placeholder="Address" className={inputClsLeft} />
                  <input value={v.mapUrl} onChange={(e) => set("venues", form.venues.map((x, j) => j === i ? { ...x, mapUrl: e.target.value } : x))} placeholder="Map URL" className={inputClsLeft} />
                </div>
              ))}
              <button type="button" onClick={() => set("venues", [...form.venues, { id: genId(), name: "", address: "", mapUrl: "" }])} className="text-[11px] font-bold text-accent hover:underline">
                + Add venue
              </button>
              <p className="text-[10px] text-slate-400">Per-date venue assignment isn&apos;t editable here — use the organizer&apos;s dashboard for that.</p>
            </div>
          ) : f.venues.length === 0 ? <Empty /> : (
            <div className="space-y-3">
              {f.venues.map(v => (
                <div key={v.id} className="text-xs">
                  <p className="font-bold text-slate-800 dark:text-white">{v.name}</p>
                  {v.address && <p className="text-slate-400">{v.address}</p>}
                  {v.mapUrl && <a href={v.mapUrl} target="_blank" rel="noopener noreferrer" className="text-accent text-[11px]">Map link</a>}
                  {v.assignedDates.length > 0 && <p className="text-[11px] text-slate-400">Dates: {v.assignedDates.join(", ")}</p>}
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section title="Festival Verification">
          {!f.venueVerification ? <Empty /> : (
            <>
              <Row label="Status" value={
                <span className={`text-[10px] font-black uppercase tracking-wide px-2 py-0.5 rounded-full ${VERIFICATION_STATUS_STYLES[f.venueVerification.status] ?? "bg-slate-100 text-slate-500"}`}>
                  {f.venueVerification.status}
                </span>
              } />
              <Row label="Event Mode" value={f.venueVerification.eventMode === "online" ? "Online" : "Physical"} />
              {f.venueVerification.venueNameAddress && <Row label="Venue Name & Address" value={f.venueVerification.venueNameAddress} />}
              <Row label="Contact Info" value={f.venueVerification.contactInfo} />
              {f.venueVerification.eventMode === "online" ? (
                <>
                  <Row label="Screening Platform" value={f.venueVerification.streamingPlatform === "external" ? "External streaming platform" : "BoxOfficeZone built-in player"} />
                  {(f.venueVerification.platformLinks ?? []).length > 0 && (
                    <Row label="Platform Access Links" value={
                      <div className="flex flex-col gap-1">
                        {(f.venueVerification.platformLinks ?? []).map((l, idx) => (
                          <div key={idx}>
                            <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-accent break-all">{l.url}</a>
                            <p className="text-[10px] text-slate-400">{l.assignedDates?.length ? l.assignedDates.join(" · ") : "All event dates"}</p>
                          </div>
                        ))}
                      </div>
                    } />
                  )}
                </>
              ) : (
                <Row label="Proof of Venue" value={
                  <div className="flex flex-col gap-1">
                    {f.venueVerification.proofDocs.map((d, idx) => (
                      <a key={idx} href={d.url} target="_blank" rel="noopener noreferrer" download={d.filename || undefined} className="text-accent">
                        {d.filename || `View / Download ${idx + 1}`}
                      </a>
                    ))}
                  </div>
                } />
              )}
              <Row label="Past Festival History" value={
                (f.venueVerification.pastEventDocs ?? []).length > 0 ? (
                  <div className="flex flex-col gap-1">
                    {(f.venueVerification.pastEventDocs ?? []).map((d, idx) => (
                      <a key={idx} href={d.url} target="_blank" rel="noopener noreferrer" download={d.filename || undefined} className="text-accent">
                        {d.filename || `View / Download ${idx + 1}`}
                      </a>
                    ))}
                  </div>
                ) : (f.venueVerification.pastEventHistory || "—")
              } />
              <Row label="Website / Social" value={
                (f.venueVerification.websiteLinks ?? []).length > 0 ? (
                  <div className="flex flex-col gap-1">
                    {(f.venueVerification.websiteLinks ?? []).map((url, idx) => (
                      <a key={idx} href={url} target="_blank" rel="noopener noreferrer" className="text-accent break-all">{url}</a>
                    ))}
                  </div>
                ) : (f.venueVerification.websiteOrSocial || "—")
              } />
              <Row label="Submitted" value={formatDateTime(f.venueVerification.submittedAt)} />
              <Row label="Reviewed" value={formatDateTime(f.venueVerification.reviewedAt)} />
              {f.venueVerification.reviewNote && <Row label="Review Note" value={f.venueVerification.reviewNote} />}

              {f.venueVerification.status === "pending" && onPatch && (
                <div className="pt-3 mt-1 space-y-2">
                  <textarea
                    value={reviewNote}
                    onChange={e => setReviewNote(e.target.value)}
                    placeholder="Optional note (e.g. reason for rejection)"
                    rows={2}
                    className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 py-2 resize-none"
                  />
                  <div className="flex gap-2">
                    <button type="button" disabled={reviewBusy} onClick={() => reviewVenueVerification("approved")}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#1cac78] text-white text-xs font-black hover:bg-[#159563] transition-all disabled:opacity-40">
                      Approve
                    </button>
                    <button type="button" disabled={reviewBusy} onClick={() => reviewVenueVerification("rejected")}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#e22635] text-white text-xs font-black hover:bg-[#c41e2a] transition-all disabled:opacity-40">
                      Reject
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </Section>

        <Section title="Organizer Staff" count={editing ? form.organizerStaff.length : f.organizers.length}>
          {editing ? (
            <div className="space-y-2.5">
              {form.organizerStaff.map((o, i) => (
                <div key={o.id} className="flex gap-1.5 items-center">
                  <input value={o.name} onChange={(e) => set("organizerStaff", form.organizerStaff.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} placeholder="Name" className={inputClsLeft + " flex-1"} />
                  <input value={o.designation} onChange={(e) => set("organizerStaff", form.organizerStaff.map((x, j) => j === i ? { ...x, designation: e.target.value } : x))} placeholder="Designation" className={inputClsLeft + " flex-1"} />
                  <button type="button" onClick={() => set("organizerStaff", form.organizerStaff.filter((_, j) => j !== i))} className="p-1.5 text-slate-400 hover:text-[#e22635] shrink-0">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => set("organizerStaff", [...form.organizerStaff, { id: genId(), name: "", designation: "" }])} className="text-[11px] font-bold text-accent hover:underline">
                + Add staff member
              </button>
            </div>
          ) : f.organizers.length === 0 ? <Empty /> : f.organizers.map(o => <Row key={o.id} label={o.name} value={o.designation || "—"} />)}
        </Section>

        <Section title="Rules" count={editing ? form.rules.length : f.rules.length}>
          {editing ? (
            <div className="space-y-2.5">
              {form.rules.map((r, i) => (
                <div key={r.id} className="space-y-1.5 pb-2 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
                  <div className="flex gap-1.5">
                    <input value={r.title} onChange={(e) => set("rules", form.rules.map((x, j) => j === i ? { ...x, title: e.target.value } : x))} placeholder="Title" maxLength={275} className={inputClsLeft + " flex-1"} />
                    <button type="button" onClick={() => set("rules", form.rules.filter((_, j) => j !== i))} className="p-1.5 text-slate-400 hover:text-[#e22635] shrink-0">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                  <textarea rows={2} value={r.description} onChange={(e) => set("rules", form.rules.map((x, j) => j === i ? { ...x, description: e.target.value } : x))} placeholder="Description" className={inputClsLeft + " resize-none"} />
                </div>
              ))}
              <button type="button" onClick={() => set("rules", [...form.rules, { id: genId(), title: "", description: "" }])} className="text-[11px] font-bold text-accent hover:underline">
                + Add rule
              </button>
            </div>
          ) : f.rules.length === 0 ? <Empty /> : (
            <div className="space-y-2">
              {f.rules.map(r => (
                <div key={r.id} className="text-xs">
                  <p className="font-bold text-slate-800 dark:text-white">{r.title}</p>
                  {r.description && <p className="text-slate-400">{r.description}</p>}
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section title="Awards" count={editing ? form.awards.length : f.awards.length}>
          {editing ? (
            <div className="space-y-2.5">
              {form.awards.map((a, i) => (
                <div key={a.id} className="space-y-1.5 pb-2 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
                  <div className="flex gap-1.5">
                    <input value={a.title} onChange={(e) => set("awards", form.awards.map((x, j) => j === i ? { ...x, title: e.target.value } : x))} placeholder="Title" maxLength={275} className={inputClsLeft + " flex-1"} />
                    <button type="button" onClick={() => set("awards", form.awards.filter((_, j) => j !== i))} className="p-1.5 text-slate-400 hover:text-[#e22635] shrink-0">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                  <textarea rows={2} value={a.description} onChange={(e) => set("awards", form.awards.map((x, j) => j === i ? { ...x, description: e.target.value } : x))} placeholder="Description" className={inputClsLeft + " resize-none"} />
                </div>
              ))}
              <button type="button" onClick={() => set("awards", [...form.awards, { id: genId(), title: "", description: "" }])} className="text-[11px] font-bold text-accent hover:underline">
                + Add award
              </button>
            </div>
          ) : f.awards.length === 0 ? <Empty /> : (
            <div className="space-y-2">
              {f.awards.map(a => (
                <div key={a.id} className="text-xs">
                  <p className="font-bold text-slate-800 dark:text-white">{a.title}</p>
                  {a.description && <p className="text-slate-400">{a.description}</p>}
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section title="Attachments" count={editing ? form.attachments.length : f.attachments.length}>
          {editing ? (
            <div className="space-y-2.5">
              {form.attachments.map((a, i) => (
                <div key={a.id} className="flex gap-1.5 items-center flex-wrap">
                  <input value={a.title} onChange={(e) => set("attachments", form.attachments.map((x, j) => j === i ? { ...x, title: e.target.value } : x))} placeholder="Title" className={inputClsLeft + " flex-1 min-w-[100px]"} />
                  <input value={a.url} onChange={(e) => set("attachments", form.attachments.map((x, j) => j === i ? { ...x, url: e.target.value } : x))} placeholder="URL" className={inputClsLeft + " flex-1 min-w-[100px]"} />
                  <select value={a.type} onChange={(e) => set("attachments", form.attachments.map((x, j) => j === i ? { ...x, type: e.target.value === "file" ? "file" as const : "link" as const } : x))} className={inputClsLeft + " w-24"}>
                    <option value="link">link</option>
                    <option value="file">file</option>
                  </select>
                  <button type="button" onClick={() => set("attachments", form.attachments.filter((_, j) => j !== i))} className="p-1.5 text-slate-400 hover:text-[#e22635] shrink-0">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => set("attachments", [...form.attachments, { id: genId(), title: "", url: "", type: "link" }])} className="text-[11px] font-bold text-accent hover:underline">
                + Add attachment
              </button>
            </div>
          ) : f.attachments.length === 0 ? <Empty /> : f.attachments.map(a => (
            <Row key={a.id} label={a.title} value={<a href={a.url} target="_blank" rel="noopener noreferrer" className="text-accent">{a.type}</a>} />
          ))}
        </Section>

        <Section title="Programs" count={f.programs.length}>
          {f.programs.length === 0 ? <Empty /> : f.programs.map(p2 => (
            <Row key={p2.id} label={p2.name} value={p2.fileUrl ? <a href={p2.fileUrl} target="_blank" rel="noopener noreferrer" className="text-accent">{p2.fileName || "File"}</a> : "—"} />
          ))}
        </Section>

        <Section title="Sponsors" count={f.sponsors.length}>
          {f.sponsors.length === 0 ? <Empty /> : (
            <div className="flex flex-wrap gap-3">
              {f.sponsors.map(s => (
                <div key={s.id} className="text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.logo} alt={s.title || ""} className="h-12 rounded-md object-contain border border-slate-100 dark:border-slate-800 bg-white" />
                  {s.title && <p className="text-[10px] text-slate-400 mt-1">{s.title}</p>}
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section title="News Coverage" count={f.news.length}>
          {f.news.length === 0 ? <Empty /> : f.news.map(n => (
            <Row key={n.id} label={n.newsName} value={n.newsUrl ? <a href={n.newsUrl} target="_blank" rel="noopener noreferrer" className="text-accent">{n.publisherName || "Link"}</a> : (n.publisherName || "—")} />
          ))}
        </Section>

        <Section title="Social Links" count={editing ? form.socialLinks.length : f.socialLinks.length}>
          {editing ? (
            <div className="space-y-2.5">
              {form.socialLinks.map((s, i) => (
                <div key={s.id} className="flex gap-1.5 items-center">
                  <input value={s.platform} onChange={(e) => set("socialLinks", form.socialLinks.map((x, j) => j === i ? { ...x, platform: e.target.value } : x))} placeholder="Platform" className={inputClsLeft + " w-28 shrink-0"} />
                  <input value={s.url} onChange={(e) => set("socialLinks", form.socialLinks.map((x, j) => j === i ? { ...x, url: e.target.value } : x))} placeholder="URL" className={inputClsLeft + " flex-1"} />
                  <button type="button" onClick={() => set("socialLinks", form.socialLinks.filter((_, j) => j !== i))} className="p-1.5 text-slate-400 hover:text-[#e22635] shrink-0">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => set("socialLinks", [...form.socialLinks, { id: genId(), platform: "", url: "" }])} className="text-[11px] font-bold text-accent hover:underline">
                + Add social link
              </button>
            </div>
          ) : f.socialLinks.length === 0 ? <Empty /> : f.socialLinks.map(s => (
            <Row key={s.id} label={s.platform} value={<a href={s.url} target="_blank" rel="noopener noreferrer" className="text-accent">{s.url}</a>} />
          ))}
        </Section>

        <Section title="Results" count={f.results.length}>
          {f.results.length === 0 ? <Empty /> : f.results.map(r => (
            <Row key={r.id} label={`${r.edition} — ${r.title}`} value={`${r.status} · ${r.selections} selections · ${r.awards} awards`} />
          ))}
        </Section>

        <Section title="Accreditations" count={f.accreditations.length}>
          {f.accreditations.length === 0 ? <Empty /> : f.accreditations.map(a => (
            <Row key={a.id} label={a.title || a.type} value={a.subtitle || a.type} />
          ))}
        </Section>
      </div>

      {/* Organizer account & profile */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Section title="Organizer Account">
          <div className="flex items-center gap-2.5 mb-3">
            {f.organizer.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={f.organizer.image} alt="" className="w-9 h-9 rounded-full object-cover shrink-0" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-black text-slate-400 shrink-0">
                {f.organizer.name?.[0]?.toUpperCase() ?? "?"}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{f.organizer.name}</p>
              <p className="text-[11px] text-slate-400 truncate">{f.organizer.email}</p>
            </div>
          </div>
          <Row label="Phone" value={f.organizer.phone || "—"} />
          <Row label="Membership" value={
            <AdminMembershipEditor
              userId={f.organizer.id}
              role="organizer"
              currentPlan={organizerMembership}
              onChanged={setOrganizerMembership}
            />
          } />
          <Row label="Suspended" value={<Bool v={f.organizer.suspended} />} />
          <Row label="Account Created" value={formatDateTime(f.organizer.createdAt)} />
        </Section>

        <Section title="Organizer Profile">
          {!p ? <Empty /> : (
            <>
              <Row label="Your Name" value={p.yourName || "—"} />
              <Row label="Organization Name" value={p.orgName || "—"} />
              <Row label="Profile URL" value={p.profileUrl || "—"} />
              <Row label="Contact Email" value={p.contactEmail || "—"} />
              <Row label="Phone" value={p.phoneNo || "—"} />
              <Row label="Gender" value={p.gender || "—"} />
              <Row label="Birthdate" value={p.birthdate || "—"} />
              <Row label="Bio" value={p.orgBio || "—"} />
            </>
          )}
        </Section>
      </div>
    </div>
  );
}
