"use client";

import type { CategoryDeadlinePrice, FestivalAttachment, FestivalAward, FestivalCategory, FestivalDeadline, FestivalEventDate, FestivalGallery, FestivalNews, FestivalOrganizer, FestivalRule, FestivalSocialLink, FestivalSponsor, FestivalVenue } from "@/generated/prisma/client";

type Serialized<T> = T extends Date ? string : T extends object ? { [K in keyof T]: Serialized<T[K]> } : T;

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Building2, Check, ChevronLeft, ChevronRight, Globe2, LockKeyhole, Save } from "lucide-react";
import { festivalSteps, providers, venueSummary, verificationTarget, setupIssues, streamProblem, webUrl, type FestivalStep, type Provider, type SetupIssue, type Stream } from "@/lib/festival-setup";
import { festivalFilters } from "@/lib/filters";
import { useFestivalDraft } from "./useFestivalDraft";
import { StreamFields } from "./FestivalStreamFields";
import "./festival-wizard.css";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { SkeletonList } from "./Skeleton";
import type { NewsItem, OrgNavSection } from "./types";
import GalleryMediaSection from "@/app/creator-dashboard/components/GalleryMediaSection";
import { IMAGE_SPECS, checkImageFile, imageSpecHint } from "@/lib/image-upload";
import ImageSpecHint from "@/components/ImageSpecHint";
import { COUNTRIES } from "@/lib/geo-lists";
import { useProjectTaxonomy } from "@/lib/useProjectTaxonomy";
import BuyStreamingPlanModal from "./BuyStreamingPlanModal";
import { AttachmentListInput, LinkListInput, VERIFICATION_CONFIDENTIALITY_NOTE, isHttpLink, type VerificationAttachment } from "@/components/VerificationInputs";
import { STREAMING_PLANS, type StreamingPlanRecord } from "./orgStreamingPlanShared";
import OrgPublishVerificationModal, { type OrgVerificationState } from "./OrgPublishVerificationModal";
import { resolveVenueMapEmbed } from "@/lib/google-maps-embed";
import { resolveTrackingPrefix, resolveTrackingStart, resolveTrackingSuffix } from "@/lib/tracking-code";
import type { SubmissionCustomQuestion, SubmissionQuestionType } from "@/lib/submission-form-config";
import { notifyOrganizerFestivalUpdated } from "@/lib/useOrganizerFestivalIdentity";

// Catalog / attachments section heading. An empty saved label means "use the
// default", which the public festival page shows translated; the old
// default names are treated the same so existing festivals pick up the new one.
const DEFAULT_ATTACH_LABEL = "Download Our Catalog";
const LEGACY_ATTACH_LABELS = ["File & Attachments", "Files & Attachments", DEFAULT_ATTACH_LABEL];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

interface Organizer { id: number; name: string; position: string; image?: string; }
// `id` is a local, 1-based positional id used for UI state/keys only. `dbId`
// (present once loaded from the server) is the real FestivalDeadline row id —
// sent back on save so the API can update deadlines in place instead of
// deleting and recreating them, which would orphan any per-deadline category
// prices keyed by deadline id (see CategoryDeadlinePrice).
interface Deadline { id: number; dbId?: string; title: string; date: string; }
interface EventDate { id: number; dbId?: string; endDate?: string; title: string; date: string; timingFrom: string; timingTo: string; timezone?: string; }
interface ExternalStreamLink extends Stream { id: number; assignedDateIds: number[]; }
// Per-deadline fee override, keyed by the local (1-based) Deadline id. A
// blank field falls back to the category's own standard/premium/pro/
// studentFee for that deadline — see CategoryDeadlinePrice.
type DeadlinePriceOverride = { standardFee: string; premiumFee: string; proFee: string; studentFee: string };
interface Category {
  // dbId = the saved FestivalCategory row, sent back on save so reordering
  // moves the row itself instead of overwriting another category's data.
  id: number; dbId?: string; name: string; description: string; deadlineIds: number[];
  standardFee: string; premiumFee: string; proFee: string; studentFee: string;
  deadlinePrices: Record<number, DeadlinePriceOverride>;
  completionDate: string; projectOriginCity: string; projectOriginCountry: string; projectOriginState: string;
  studentOnly: boolean; password: string; runtimeType: "" | "under" | "over" | "between";
  runtimeValue: string; runtimeMax: string; projectTypes: string[];
}
interface Venue { id: number; dbId?: string; name: string; city?:string; region?:string; country?:string; postalCode?:string; capacity?:string; address: string; mapUrl: string; assignedDateIds: number[]; }

// Shows exactly what the festival page will render for this venue, and where
// it came from. Most Google Maps links can't be framed at all (the browser
// URL, "Copy link", and maps.app.goo.gl short links all refuse), so the map
// used to just come up blank with nothing to tell the organizer why. Here the
// address carries the map by default and the link is only an override — this
// says which one is actually being used, before they save.
function VenueMapPreview({ venue }: { venue: Venue }) {
  const { url, source } = resolveVenueMapEmbed(venue);
  const pastedSomething = venue.mapUrl.trim().length > 0;

  const note =
    source === "link"
      ? { text: "Using your link — this is what visitors will see.", cls: "text-[#1cac78]" }
      : source === "none"
        ? { text: "Add an address (or a link) to show a map on your festival page.", cls: "text-slate-400" }
        : pastedSomething
          ? {
              text: "That link can't be embedded, so the map falls back to the address above. Paste the address itself, or use Share → Embed a map in Google Maps.",
              cls: "text-amber-600 dark:text-amber-400",
            }
          : { text: "Map is built from the address above — no link needed.", cls: "text-slate-400" };

  return (
    <div className="mt-2">
      <p className={`text-[10px] font-semibold ${note.cls}`}>{note.text}</p>
      {url && (
        <div className="mt-2 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
          <iframe
            key={url}
            src={url}
            className="w-full"
            style={{ height: 150, border: 0 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title={`Map preview for ${venue.name || "this venue"}`}
          />
        </div>
      )}
    </div>
  );
}
interface Sponsor { id: number; title: string; logo: string; }

// Event Types and their scoped Category / Genre options come from the
// database (see /api/v1/event-types) so they can be managed from the super
// admin panel once it exists, instead of being hardcoded here.
type EventTypeTaxonomy = { name: string; categories: string[]; genres: string[] };
const DEFAULT_EVENT_TYPE = "Film Festival";


// Quick-fill shortcuts for a category's "earliest eligible completion date" —
// each sets the date field to (today - N months); "Custom" just leaves the
// date input for manual entry, so it has no months value of its own.
const COMPLETION_DATE_PRESETS: { id: string; label: string; months: number | null }[] = [
  { id: "1m", label: "1 Month", months: 1 },
  { id: "3m", label: "3 Months", months: 3 },
  { id: "6m", label: "6 Months", months: 6 },
  { id: "1y", label: "1 Year", months: 12 },
  { id: "3y", label: "3 Years", months: 36 },
  { id: "custom", label: "Custom", months: null },
];

function monthsAgoDateString(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  return d.toISOString().slice(0, 10);
}
const CURRENCIES = [
  "USD ($)", "EUR (€)", "GBP (£)", "JPY (¥)", "CAD (C$)", "AUD (A$)",
  "AED (د.إ)", "KRW (₩)", "INR (₹)", "SGD (S$)", "ZAR (R)", "BRL (R$)",
];
const SOCIAL_PLATFORMS = ["Website", "Instagram", "Twitter", "Facebook", "LinkedIn", "YouTube", "Vimeo", "IMDb", "Threads"];
const TIMEZONES = ["IST", "UTC", "EST", "CST", "PST", "GMT", "CET", "JST", "AEST", "MST"];
// A saved zone that isn't one of the short codes above (e.g. an admin-set "America/Chicago") is still listed, so the
// dropdown always shows what is actually saved instead of silently falling back to the first entry.
const timezoneOptions = (current: string | undefined) => (current && !TIMEZONES.includes(current) ? [current, ...TIMEZONES] : TIMEZONES);

type ContactVisibilityLevel = "public" | "creator" | "private";
type OrgContactVisibility = {
  phone: ContactVisibilityLevel; email: ContactVisibilityLevel; website: ContactVisibilityLevel;
  address: ContactVisibilityLevel; company: ContactVisibilityLevel; registration: ContactVisibilityLevel;
};
const CONTACT_VISIBILITY_ICON: Record<string, React.ReactNode> = {
  public: <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178zM15 12a3 3 0 11-6 0 3 3 0 016 0z" />,
  creator: <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />,
  private: <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 00-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />,
};
const CONTACT_VISIBILITY_OPTIONS: { value: ContactVisibilityLevel; label: string; desc: string; color: string }[] = [
  { value: "public", label: "Public", desc: "Anyone can see this", color: "#1cac78" },
  { value: "creator", label: "Creators", desc: "Verified submitters only", color: "#f59e0b" },
  { value: "private", label: "Private", desc: "Only you", color: "#e22635" },
];
type AccreditationTypeOption = {
  id: string;
  slug: string;
  name: string;
  subtitle: string | null;
  logo: string | null;
  accentColorFrom: string;
  accentColorTo: string;
};

// Textarea that can be drag-resized (native handle) and has a hover icon to
// expand / collapse it in one click.
function ExpandableTextarea({ value, onChange, placeholder, className, rows = 2 }: { value: string; onChange: (v: string) => void; placeholder?: string; className: string; rows?: number }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [expanded, setExpanded] = useState(false);
  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = expanded ? "" : `${Math.max(el.scrollHeight, 192)}px`;
    setExpanded(e => !e);
  };
  return (
    <div className="relative group/exp">
      <textarea ref={ref} rows={rows} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={className + " resize-y pr-8"} />
      <button type="button" onClick={toggle} title={expanded ? "Collapse" : "Expand"}
        className="absolute top-2 right-2 p-1 rounded text-slate-400 hover:text-accent hover:bg-primary/10 opacity-0 group-hover/exp:opacity-100 focus:opacity-100 transition-all">
        {expanded ? (
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 9L4 4m5 5V5m0 4H5m10 0l5-5m-5 5V5m0 4h4M9 15l-5 5m5-5v4m0-4H5m10 0l5 5m-5-5v4m0-4h4" /></svg>
        ) : (
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4" /></svg>
        )}
      </button>
    </div>
  );
}

function EventSubTypesPicker({eventSubTypes,onToggle,eventTypes,limit}:{eventSubTypes:string[];onToggle:(type:string)=>void;eventTypes:string[];limit:number}) {
  return <fieldset id="mf-types">
    <div className="mf-row mb-1">
      <legend className="mf-label">Event type *</legend>
      <span className="mf-badge">{eventSubTypes.length}{Number.isFinite(limit) ? ` / ${limit}` : ""} selected</span>
    </div>
    <p className="mf-hint mb-3">
      {limit===1?"Standard · Choose one. Selecting a different type replaces your choice.":limit===3?"Pro · Choose up to three.":"Premium · Choose any number."}
      {" "}Event type describes the category of your event; you&apos;ll choose Physical or Online delivery format in Step 2.
    </p>
    <div className="mf-choices">
      {eventTypes.map(type=><button type="button" key={type} aria-pressed={eventSubTypes.includes(type)} onClick={()=>onToggle(type)}>
        <span>{eventSubTypes.includes(type) && <Check size={13}/>}</span>{type}
      </button>)}
    </div>
  </fieldset>;
}

function CategoryDeadlineDropdown({ deadlines, selectedIds, onToggle, lockedId }: { deadlines: Deadline[]; selectedIds: number[]; onToggle: (id: number) => void; lockedId?: number | null }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const validDeadlines = deadlines.filter(dl => dl.title.trim() || dl.date);
  const selectedTitles = validDeadlines.filter(dl => selectedIds.includes(dl.id)).map(dl => dl.title || "Untitled deadline");

  return (
    <div ref={ref} className="relative">
      <label className="block text-[10px] font-bold text-slate-400 mb-1">Deadline{selectedIds.length > 0 && ` (${selectedIds.length} selected)`}</label>
      {validDeadlines.length === 0 ? (
        <p className="text-[11px] text-slate-400">Add deadlines in the Dates &amp; Deadlines tab first, then assign them here.</p>
      ) : (
        <>
          <div
            onClick={() => setOpen(o => !o)}
            className="min-h-[42px] w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2 flex items-center gap-2 cursor-pointer hover:border-primary/50 transition-all"
          >
            <span className={`flex-1 text-sm truncate ${selectedTitles.length ? "text-slate-800 dark:text-white" : "text-slate-400"}`}>
              {selectedTitles.length ? selectedTitles.join(", ") : "Select deadlines..."}
            </span>
            <svg className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
          </div>

          {open && (
            <div className="absolute z-20 mt-1.5 w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden">
              <div className="max-h-52 overflow-y-auto p-1">
                {validDeadlines.map(dl => {
                  const selected = selectedIds.includes(dl.id);
                  const locked = dl.id === lockedId;
                  return (
                    <button
                      key={dl.id}
                      type="button"
                      onClick={() => { if (!locked) onToggle(dl.id); }}
                      title={locked ? "The Last / Final Deadline is always selected" : undefined}
                      className={`w-full text-left px-3.5 py-2 rounded-lg text-sm transition-colors flex items-center gap-2.5 ${selected ? "bg-primary/10 text-accent dark:bg-primary/20 dark:text-[#60aee8] font-semibold" : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60"}`}
                    >
                      <span className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${selected ? "border-primary bg-primary" : "border-slate-300 dark:border-slate-600"}`}>
                        {selected && <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                      </span>
                      <span className="flex-1">{dl.title || "Untitled deadline"}</span>
                      {locked && <span className="text-[10px] font-bold text-slate-400">Always selected</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// 12-hour time picker: a field showing e.g. "06:00 PM" that opens a small
// panel with Hour / Minute / AM-PM columns. The value stays a 24-hour "HH:mm"
// string (same as <input type="time">), so storage, the API and every place
// that displays timings keep working.
// Shown above the Event Date & Timing block (Details tab) and the whole
// Dates & Deadlines tab once the festival has gone live — explains the
// "later only, twice" rule while quota remains, and blocks further edits
// once it's spent, pointing the organizer at support instead. Dates and
// event-date times are tracked as two entirely separate quotas (each its
// own "twice"), so this takes a `what` to render either notice with the
// right wording.
function ScheduleLockNotice({ what, remaining, locked }: { what: "date" | "time"; remaining: number; locked: boolean }) {
  const label = what === "date" ? "dates" : "event times";
  const nounCap = what === "date" ? "Dates" : "Times";
  if (locked) {
    return (
      <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg border border-[#e22635]/25 bg-[#e22635]/5 mb-3">
        <svg className="w-4 h-4 text-[#e22635] shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          <span className="font-bold text-[#e22635]">{nounCap} are locked.</span> You&apos;ve used both {what} changes allowed after going live, and these fields are now read-only. To change your {label} further, contact{" "}
          <a href="mailto:support@boxofficezone.com" className="font-bold text-accent hover:underline">support@boxofficezone.com</a>.
        </p>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg border border-amber-400/25 bg-amber-400/5 mb-3">
      <svg className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
      <p className="text-xs text-slate-600 dark:text-slate-300">
        <span className="font-bold text-amber-600 dark:text-amber-400">Your festival is live.</span> {nounCap} can now only be moved later — never earlier — and you have <span className="font-bold">{remaining} {what} change{remaining === 1 ? "" : "s"}</span> remaining. Only 2 changes are allowed — after that, contact{" "}
        <a href="mailto:support@boxofficezone.com" className="font-bold text-accent hover:underline">support@boxofficezone.com</a>. <span className="font-bold">Only dates &amp; deadlines are limited</span> — every other detail of your festival can still be changed anytime, with no restriction.
      </p>
    </div>
  );
}

// The Event Date & Timing block has both a date lock and a time lock active
// at once (each its own separate "twice" quota) — one combined box reads
// better there than two stacked ones.
function EventScheduleLockNotice({
  dateRemaining,
  datesLocked,
  timeRemaining,
  timesLocked,
}: {
  dateRemaining: number;
  datesLocked: boolean;
  timeRemaining: number;
  timesLocked: boolean;
}) {
  const anyLocked = datesLocked || timesLocked;
  return (
    <div className={`flex items-start gap-2.5 px-4 py-3 rounded-lg border mb-3 ${anyLocked ? "border-[#e22635]/25 bg-[#e22635]/5" : "border-amber-400/25 bg-amber-400/5"}`}>
      <svg className={`w-4 h-4 shrink-0 mt-0.5 ${anyLocked ? "text-[#e22635]" : "text-amber-500"}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
      <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
        {!anyLocked && <p><span className="font-bold text-amber-600 dark:text-amber-400">Your festival is live.</span> Dates and times can now only move later — never earlier. Only 2 changes are allowed for each; after that, contact <a href="mailto:support@boxofficezone.com" className="font-bold text-accent hover:underline">support@boxofficezone.com</a>. Only dates &amp; times are limited — every other detail of your festival can still be changed anytime, with no restriction.</p>}
        <p>
          {datesLocked ? (
            <><span className="font-bold text-[#e22635]">Dates are locked</span> — you&apos;ve used both changes allowed and these fields are read-only.</>
          ) : (
            <>Dates: <span className="font-bold">{dateRemaining} change{dateRemaining === 1 ? "" : "s"}</span> remaining.</>
          )}
        </p>
        <p>
          {timesLocked ? (
            <><span className="font-bold text-[#e22635]">Times are locked</span> — you&apos;ve used both changes allowed and these fields are read-only.</>
          ) : (
            <>Times: <span className="font-bold">{timeRemaining} change{timeRemaining === 1 ? "" : "s"}</span> remaining.</>
          )}
        </p>
        {anyLocked && (
          <p>To change further, contact <a href="mailto:support@boxofficezone.com" className="font-bold text-accent hover:underline">support@boxofficezone.com</a>.</p>
        )}
      </div>
    </div>
  );
}

export default function OrgManageFestivalsPanel({ membership, onNavigate, canEditFestival = true }: { membership?: "Pro" | "Premium"; onNavigate?: (id: OrgNavSection) => void; canEditFestival?: boolean }) {
  // Project Type options are managed by the super admin (Project Types & Categories).
  const { projectTypes: adminProjectTypes } = useProjectTaxonomy();
  const isStandardPlan = !membership;
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get("tab");
  const initialTab = festivalSteps.find(([id])=>id===initialTabParam)?.[0] ??
    (initialTabParam==="settings"?"categories":initialTabParam==="media"||initialTabParam==="news"?"contact":"details");
  const [tab,setTab]=useState<FestivalStep>(initialTab);
  const tabsBarRef=useRef<HTMLDivElement>(null);
  const [shortDescription,setShortDescription]=useState("");
  const [promoVideo,setPromoVideo]=useState("");
  const [questions,setQuestions]=useState<SubmissionCustomQuestion[]>([]);
  const [storedVisibility,setStoredVisibility]=useState("draft");
  const [suspended,setSuspended]=useState(false);
  const [acceptsSubmissions,setAcceptsSubmissions]=useState(true);
  const [voting,setVoting]=useState<{start?:string;end?:string}>({});
  const [videoConfigured,setVideoConfigured]=useState(false);
  const [resumed,setResumed]=useState(false);
  const [showErrors,setShowErrors]=useState(false);
  const [preview,setPreview]=useState(false);
  const [saved, setSaved] = useState(false);

  // Per-year festival quota (admin-configured, plan-based). A slot is spent
  // when an edition is *published* — Public, Unlisted or Creator Profile — so
  // drafting is always free and archiving is never blocked. Mirrors the gate in
  // PUT /api/v1/organizer/festivals/mine (src/lib/server/festival-limits.ts).
  const [festivalQuota, setFestivalQuota] = useState<{
    plan: string; limit: number | null; used: number; remaining: number | null; unlimited: boolean; canStart: boolean;
    windowStart?: string; windowEnd?: string; windowKind?: "plan" | "year";
  } | null>(null);
  // "Pro", "Premium" ... and the plan window ("Mar 3, 2026 – Mar 2, 2027") for the quota text.
  const planLabel = festivalQuota ? festivalQuota.plan.charAt(0).toUpperCase() + festivalQuota.plan.slice(1) : "";
  const quotaNoun = festivalQuota?.limit === 1 ? "festival / Workshop" : "festivals / Workshops";
  const fmtQuotaDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  const quotaWithin = festivalQuota?.windowStart && festivalQuota?.windowEnd
    ? ` within ${fmtQuotaDate(festivalQuota.windowStart)} – ${fmtQuotaDate(festivalQuota.windowEnd)}`
    : "";
  // The Danger Zone card line reads "… left to publish within - Jan 1, 2026 – Dec 31, 2026".
  const quotaWithinDash = quotaWithin.replace(" within ", " within - ");
  const refreshFestivalQuota = () => {
    fetch("/api/v1/organizer/festivals/creation-quota")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setFestivalQuota(j?.data ?? null))
      .catch(() => {});
  };

  // Festival Details
  const [festivalName,setFestivalName]=useState("");
  const [eventYearRunning, setEventYearRunning] = useState("");
  const [eventMode, setEventMode] = useState<"physical" | "online" | "manage_only">("physical");
  const [formatChosen,setFormatChosen]=useState(false);
  const [reviewedTarget,setReviewedTarget]=useState("");
  const [eventSubTypes, setEventSubTypes] = useState<string[]>(["Film Festival"]);
  const [onlineAgreed, setOnlineAgreed] = useState(false);
  const [showVenueVerification, setShowVenueVerification] = useState(false);
  const [venueVerificationSubmitted, setVenueVerificationSubmitted] = useState(false);
  const [venueProofDocs, setVenueProofDocs] = useState<{ filename: string; dataUrl: string }[]>([]);
  // Festival Verification Details popup (Physical / Online event).
  const [venueContactInfo, setVenueContactInfo] = useState("");
  const [venuePastDocs, setVenuePastDocs] = useState<VerificationAttachment[]>([]);
  const [venueWebsiteLinks, setVenueWebsiteLinks] = useState<string[]>([""]);
  // Which event mode the saved verification was submitted for — a request
  // made while the festival was Physical doesn't count once it's Online.
  const [venueVerificationMode, setVenueVerificationMode] = useState<"physical" | "online">("physical");
  const [venueVerificationStatus, setVenueVerificationStatus] = useState<string | null>(null);
  const [venueVerificationReviewNote, setVenueVerificationReviewNote] = useState<string | null>(null);
  const [venueVerificationBusy, setVenueVerificationBusy] = useState(false);
  const [venueVerificationError, setVenueVerificationError] = useState("");
  const [streamingPlatform, setStreamingPlatform] = useState<"builtin" | "external">("builtin");
  const [buyPlanOpen, setBuyPlanOpen] = useState(false);
  const [streamingPlan, setStreamingPlan] = useState<StreamingPlanRecord | null>(null);
  const [accreditations, setAccreditations] = useState<string[]>([]);
  const [accreditationCatalog, setAccreditationCatalog] = useState<AccreditationTypeOption[]>([]);
  const [rawAccreditations, setRawAccreditations] = useState<{ id: string; type: string; title: string | null; subtitle: string | null; logo: string | null }[]>([]);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [verificationSubmitted, setVerificationSubmitted] = useState(false);
  const [verificationDetails, setVerificationDetails] = useState<{ id: number; name: string; documentUrl: string; documentFilename: string }[]>([{ id: 1, name: "", documentUrl: "", documentFilename: "" }]);
  const [accreditationVerificationStatus, setAccreditationVerificationStatus] = useState<"pending" | "approved" | "rejected" | null>(null);
  const [accreditationVerificationReviewNote, setAccreditationVerificationReviewNote] = useState<string | null>(null);
  const [accreditationSubmitBusy, setAccreditationSubmitBusy] = useState(false);
  const [accreditationSubmitError, setAccreditationSubmitError] = useState("");
  const [customAccreditations, setCustomAccreditations] = useState<{ id: string; title: string; subtitle: string; logo: string | null }[]>([]);
  const [showAddCustomAccreditation, setShowAddCustomAccreditation] = useState(false);
  const [editCustomAccreditationId, setEditCustomAccreditationId] = useState<string | null>(null);
  const [newCustomAccreditation, setNewCustomAccreditation] = useState<{ title: string; subtitle: string; logo: string | null }>({ title: "", subtitle: "", logo: null });
  const [externalStreamLinks, setExternalStreamLinks] = useState<ExternalStreamLink[]>([{ id: 1, url: "", assignedDateIds: [] }]);
  const [about,setAbout]=useState("");
  const [organizers,setOrganizers]=useState<Organizer[]>([{id:1,name:"",position:"",image:""}]);
  const [prospective, setProspective] = useState({ attendance: "", submissions: "", projectsSelected: "", awardsPresented: "", prizeAmount: "", venues: "" });
  const [awardsDesc,setAwardsDesc]=useState("");
  const [awardsLogo, setAwardsLogo] = useState<string | null>(null);
  const [awards, setAwards] = useState<{ id: string; title: string; description: string }[]>([]);
  const [showAddAward, setShowAddAward] = useState(false);
  const [newAward, setNewAward] = useState({ title: "", description: "" });
  const [editAwardId, setEditAwardId] = useState<string | null>(null);
  const duplicateAward = (id: string) => setAwards(p => {
    const i = p.findIndex(a => a.id === id);
    if (i < 0) return p;
    const copy = { ...p[i], id: Date.now().toString() };
    return [...p.slice(0, i + 1), copy, ...p.slice(i + 1)];
  });
  const [draggedAwardIndex, setDraggedAwardIndex] = useState<number | null>(null);
  const handleAwardDrop = (targetIndex: number) => {
    if (draggedAwardIndex === null || draggedAwardIndex === targetIndex) return;
    const updated = [...awards];
    const [moved] = updated.splice(draggedAwardIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setAwards(updated);
    setDraggedAwardIndex(null);
  };
  const [rulesDesc, setRulesDesc] = useState("");
  const [rules, setRules] = useState<Array<{ id: number; title: string; description: string }>>([]);
  const addRule = () => setRules(p => [...p, { id: Date.now(), title: "", description: "" }]);
  const removeRule = (id: number) => setRules(p => p.filter(r => r.id !== id));
  const duplicateRule = (id: number) => setRules(p => {
    const i = p.findIndex(r => r.id === id);
    if (i < 0) return p;
    return [...p.slice(0, i + 1), { ...p[i], id: Date.now() }, ...p.slice(i + 1)];
  });
  const updateRule = (id: number, f: "title" | "description", v: string) => setRules(p => p.map(r => r.id === id ? { ...r, [f]: v } : r));
  const [draggedRuleIndex, setDraggedRuleIndex] = useState<number | null>(null);
  const handleRuleDrop = (targetIndex: number) => {
    if (draggedRuleIndex === null || draggedRuleIndex === targetIndex) return;
    const updated = [...rules];
    const [moved] = updated.splice(draggedRuleIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setRules(updated);
    setDraggedRuleIndex(null);
  };
  const [attachments, setAttachments] = useState<Array<{ id: number; title: string; url: string; type: "file" | "link" }>>([]);
  const [attachLinkInput, setAttachLinkInput] = useState("");
  const [attachError, setAttachError] = useState("");
  const MAX_ATTACHMENTS = 5;
  const MAX_ATTACHMENT_BYTES = 1024 * 1024;
  const [attachLabel, setAttachLabel] = useState(DEFAULT_ATTACH_LABEL);

  // Dates & Deadlines
  const [submissionOpenDate, setSubmissionOpenDate] = useState("");
  const [deadlines, setDeadlines] = useState<Deadline[]>([{ id: 1, title: "", date: "" }]);
  const [notificationDate, setNotificationDate] = useState("");
  const [eventDates, setEventDates] = useState<EventDate[]>([{ id: 1, title: "", date: "", timingFrom: "", timingTo: "" }]);
  const [timezone, setTimezone] = useState("IST");
  const [resultDate, setResultDate] = useState("");

  // Categories & Fees
  const [currency, setCurrency] = useState("USD ($)");
  const [categories, setCategories] = useState<Category[]>([{
    id: 1, name: "", description: "", deadlineIds: [], standardFee: "", premiumFee: "", proFee: "", studentFee: "",
    deadlinePrices: {},
    completionDate: "", projectOriginCity: "", projectOriginCountry: "", projectOriginState: "",
    studentOnly: false, password: "", runtimeType: "", runtimeValue: "", runtimeMax: "", projectTypes: [],
  }]);
  const [expandedCategory, setExpandedCategory] = useState<number | null>(1);

  // Contact
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactWebsite, setContactWebsite] = useState("");
  const [contactAddress, setContactAddress] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [companyRegistrationNumber, setCompanyRegistrationNumber] = useState("");
  const [contactVisibility, setContactVisibility] = useState<OrgContactVisibility>({
    phone: "public", email: "public", website: "public", address: "public", company: "public", registration: "private",
  });
  const [openVisibilityKey, setOpenVisibilityKey] = useState<keyof OrgContactVisibility | null>(null);
  const setFieldVisibility = (field: keyof OrgContactVisibility, level: ContactVisibilityLevel) => setContactVisibility(p => ({ ...p, [field]: level }));
  const [socialLinks, setSocialLinks] = useState<Record<string, string>>({});
  const [venues, setVenues] = useState<Venue[]>([{ id: 1, name: "", address: "", mapUrl: "", assignedDateIds: [1] }]);

  // Additional Settings
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [trackingPrefix, setTrackingPrefix] = useState("");
  const [trackingStartNumber, setTrackingStartNumber] = useState("1");
  const [trackingSuffix, setTrackingSuffix] = useState("");

  // News
  const [news, setNews] = useState<NewsItem[]>([{ id: 1, newsName: "", publisherName: "", thumbnailUrl: "", newsUrl: "" }]);
  const [draggedNewsIndex, setDraggedNewsIndex] = useState<number | null>(null);
  const addNewsItem = () => setNews(p => [...p, { id: Date.now(), newsName: "", publisherName: "", thumbnailUrl: "", newsUrl: "" }]);
  const removeNewsItem = (id: number) => setNews(p => p.filter(a => a.id !== id));
  // The copy goes right after the original, with every field carried over.
  const duplicateNewsItem = (id: number) => setNews(p => {
    const i = p.findIndex(a => a.id === id);
    if (i < 0) return p;
    const copyId = Math.max(0, ...p.map(a => a.id)) + 1;
    return [...p.slice(0, i + 1), { ...p[i], id: copyId }, ...p.slice(i + 1)];
  });
  const updateNewsItem = (id: number, key: keyof NewsItem, val: string) => setNews(p => p.map(a => a.id === id ? { ...a, [key]: val } : a));
  const handleNewsDrop = (targetIndex: number) => {
    if (draggedNewsIndex === null || draggedNewsIndex === targetIndex) return;
    const updated = [...news];
    const [moved] = updated.splice(draggedNewsIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setNews(updated);
    setDraggedNewsIndex(null);
  };

  // Media Upload
  const [festivalLogo, setFestivalLogo] = useState("");
  const [festivalLogoError, setFestivalLogoError] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [coverImageError, setCoverImageError] = useState("");
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  // Images the organizer hand-picked to show first on the public page (max 4).
  // Empty = nothing picked: the first 4 are featured by default.
  const [galleryFeaturedPicks, setGalleryFeaturedPicks] = useState<string[]>([]);
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);

  // Publish
  const [festivalUrl,setFestivalUrl]=useState("");
  const [festivalCreated, setFestivalCreated] = useState(false);
  const [slugChangedOnce, setSlugChangedOnce] = useState(false);
  const [tempFestivalUrl, setTempFestivalUrl] = useState("");
  const [pendingUrlChangeRequest, setPendingUrlChangeRequest] = useState<string | null>(null);
  const [urlChangeBusy, setUrlChangeBusy] = useState(false);
  const [urlChangeError, setUrlChangeError] = useState("");
  const [slugCheck, setSlugCheck] = useState<{ checking: boolean; checkedValue: string; available: boolean; suggestions: string[] } | null>(null);
  const [visibility, setVisibility] = useState<"public" | "private" | "unlisted" | "draft" | "creator">("unlisted");
  const [isPublished, setIsPublished] = useState(false);
  // Whether THIS edition has already gone live (public/unlisted/creator) and so
  // has already spent one of the plan's per-year slots. Distinct from
  // `isPublished` above, which counts any non-draft save (private included) and
  // only drives button labels. Cleared server-side by archive-and-reset.
  const [editionPublished, setEditionPublished] = useState(false);
  const [publishedSlug, setPublishedSlug] = useState("");
  // Manage Only festivals are forced to Unlisted server-side, so they publish
  // (and spend a slot) regardless of what the visibility picker shows.
  const wouldPublish = eventMode === "manage_only" || visibility === "public" || visibility === "unlisted" || visibility === "creator";
  // This save would take the edition live for the first time, so it needs a
  // free slot. Saving a draft, or re-saving an already-published edition, does
  // not.
  const wouldSpendSlot = wouldPublish && !editionPublished;
  const publishBlocked = wouldSpendSlot && !!festivalQuota && !festivalQuota.canStart;
  const [approvalStatus, setApprovalStatus] = useState<"pending" | "approved" | "rejected">("pending");
  const [rejectionReason, setRejectionReason] = useState<string | null>(null);

  // Dates & Deadlines lock: once a festival has been approved/live at least
  // once, its dates (Event Date & Timing + this whole tab) can only move
  // later, and only across DATE_CHANGE_LIMIT separate saves total — enforced
  // server-side in PUT /api/v1/organizer/festivals/mine; this just mirrors
  // that state to disable the fields once the quota's spent instead of
  // letting the organizer fill them in and then get a save error.
  const [dateChangesUsed, setDateChangesUsed] = useState(0);
  const DATE_CHANGE_LIMIT = 2;
  const datesRestricted = editionPublished || approvalStatus === "approved";
  const dateChangesRemaining = Math.max(0, DATE_CHANGE_LIMIT - dateChangesUsed);
  const datesLocked = datesRestricted && dateChangesRemaining === 0;
  // How many deadline/event-date rows existed as of the last save — rows
  // beyond that count are brand-new additions, which stay editable even
  // when `datesLocked` (adding is exempt from the change quota; see the PUT
  // handler), as long as they're later than everything already saved.
  const [savedDeadlinesCount, setSavedDeadlinesCount] = useState(0);
  const [savedEventDatesCount, setSavedEventDatesCount] = useState(0);

  // Same lock, tracked completely separately, for event-date timings
  // (timingFrom/timingTo) — using up the date quota doesn't touch this one.
  const [timeChangesUsed, setTimeChangesUsed] = useState(0);
  const TIME_CHANGE_LIMIT = 2;
  const timeChangesRemaining = Math.max(0, TIME_CHANGE_LIMIT - timeChangesUsed);
  const timesLocked = datesRestricted && timeChangesRemaining === 0;

  // "Start New Festival" — archives the current edition's operational data
  // (submissions/tickets/judges/screening/donations/reviews/results) into a
  // downloadable backup and wipes it, keeping this festival's configuration
  // as a template. See POST /api/v1/organizer/festivals/archive-and-reset.
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [archiveConfirmChecked, setArchiveConfirmChecked] = useState(false);
  const [archiveEditionLabel, setArchiveEditionLabel] = useState("");
  const [archiving, setArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState("");
  const [archiveSuccess, setArchiveSuccess] = useState(false);

  // Publish verification — required before a festival can go Public or Creator
  // Profile, mirroring the creator dashboard's profile VerificationModal.
  // Real backend: GET/POST /api/v1/organizer/verification.
  const [publishVerification, setPublishVerification] = useState<OrgVerificationState>({ status: "unverified", submittedAt: null, reviewNote: null });
  const [showPublishVerificationModal, setShowPublishVerificationModal] = useState(false);
  // Public / Creator Profile choice that sent the organizer to verification;
  // applied to the festival automatically once an admin approves it.
  const [verificationWish, setVerificationWish] = useState<"public" | "creator" | null>(null);

  const [loading, setLoading] = useState(true);
  const [canManageFestival, setCanManageFestival] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveErrorCode, setSaveErrorCode] = useState("");
  const [eventTypeOptions, setEventTypeOptions] = useState<EventTypeTaxonomy[]>([]);
  const draftFields = {
    festivalName, eventYearRunning, eventMode, formatChosen, eventSubTypes, shortDescription, about, promoVideo, organizers, prospective, awardsDesc, awardsLogo, awards, rulesDesc, rules, attachments, attachLabel, submissionOpenDate, deadlines, notificationDate, eventDates, timezone, resultDate, currency, categories, contactPhone, contactEmail, contactWebsite, contactAddress, city, country, companyName, companyRegistrationNumber, contactVisibility, socialLinks, selectedCategories, selectedGenres, trackingPrefix, trackingStartNumber, trackingSuffix, news, festivalLogo, coverImage, galleryImages, galleryFeaturedPicks, sponsors, festivalUrl, visibility, questions, accreditations, customAccreditations,
    ...(eventMode==="physical" ? {venues} : {}),
    ...(eventMode==="online" ? {onlineAgreed, streamingPlatform, ...(streamingPlatform==="external"?{externalStreamLinks}:{})} : {}),
  };
  const draft = useFestivalDraft(!loading && canManageFestival,tab,draftFields);
  const setVersion = draft.setVersion;

  useEffect(() => {
    fetch("/api/v1/organizer/streaming-plan")
      .then((r) => r.json())
      .then((json) => setStreamingPlan(json?.data ?? null))
      .catch(() => setStreamingPlan(null));
  }, []);

  const loadPublishVerification = () => {
    if (!canEditFestival) return;
    fetch("/api/v1/organizer/verification")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.data) {
          setPublishVerification({ status: json.data.status, submittedAt: json.data.submittedAt, reviewNote: json.data.reviewNote });
          if (json.data.requestedVisibility === "public" || json.data.requestedVisibility === "creator") setVerificationWish(json.data.requestedVisibility);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (!canEditFestival) return;
    loadPublishVerification();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canEditFestival]);

  const loadUrlChangeState = () => {
    fetch("/api/v1/organizer/festivals/url-change-request")
      .then((r) => r.json())
      .then((json) => {
        if (json?.data) setPendingUrlChangeRequest(json.data.pending?.requestedValue ?? null);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadUrlChangeState();
  }, []);

  useEffect(()=>{
    fetch("/api/v1/event-types").then(res=>res.json()).then(json=>setEventTypeOptions(json.data??[]))
      .catch(()=>setSaveError("Could not load the event catalogue. Reload before saving."));
  },[]);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/v1/accreditation-types");
      const json = await res.json().catch(() => ({ data: [] }));
      setAccreditationCatalog(json.data ?? []);
    })();
  }, []);

  // Splits the festival's saved accreditation rows into "catalog preset" vs
  // "organizer custom" once both the loaded festival data and the catalog
  // are in — re-runs regardless of which of the two fetches above resolves
  // first, so there's no race between them.
  const [catalogSource, setCatalogSource] = useState({ rawAccreditations, accreditationCatalog });
  if (catalogSource.accreditationCatalog !== accreditationCatalog || catalogSource.rawAccreditations !== rawAccreditations) {
    setCatalogSource({ rawAccreditations, accreditationCatalog });
    if (!resumed) {
    const catalogSlugs = new Set(accreditationCatalog.map(a => a.slug));
    setAccreditations(rawAccreditations.map(a => catalogSlugs.has(a.type) ? a.type : a.id));
    setCustomAccreditations(
      rawAccreditations
        .filter(a => !catalogSlugs.has(a.type))
        .map(a => ({ id: a.id, title: a.title ?? "", subtitle: a.subtitle ?? "", logo: a.logo }))
    );
    }
  }

  useEffect(() => { refreshFestivalQuota(); }, []);

  useEffect(() => {
    let ignore=false;
    (async () => {
      const res = await fetch("/api/v1/organizer/festivals/mine");
      if (ignore) return;
      if (!res.ok) {
        setCanManageFestival(false);
        setSaveError(res.status === 403 ? "You don't have permission to view this festival in this workspace." : "Couldn't load your festival. Please try again.");
        setLoading(false);
        return;
      }
      const json = await res.json();
      if (ignore) return;
      setCanManageFestival(json.access?.canManage === true);
      const f = json.data;
      setVideoConfigured(!!json.videoConfigured);
      setQuestions(json.customQuestions??[]);
      const version = {festivalId:f?.id??null, baseVersion:f?.setupRevision??0, revision:json.draft?.revision??null};
      setVersion(version);
      setStoredVisibility(f?.visibility??"draft");
      setSuspended(!!f?.suspended);
      setAcceptsSubmissions(f?.acceptSubmissions??true);
      setVoting({start:f?.votingStartAt,end:f?.votingEndAt});
      setShortDescription(f?.shortDescription??"");
      setPromoVideo(f?.promoVideo??"");
      if (!f && json.prefill) {
        setContactEmail(json.prefill.email);
        setContactVisibility(p=>({...p,email:"private"}));
        setOrganizers([{id:1,name:json.prefill.name,position:"Organizer"}]);
      }
      if (f) {
        setFestivalName(f.name ?? "");
        setEventYearRunning(f.yearsRunning ? String(f.yearsRunning) : "");
        setEventMode(f.eventMode ?? (f.isOnline ? "online" : "physical"));
        setFormatChosen(true);
        setOnlineAgreed(!!f.onlineAgreementAccepted);
        setStreamingPlatform(f.streamingPlatform === "external" ? "external" : "builtin");
        setEventSubTypes(f.eventTypes?.length ? f.eventTypes : [DEFAULT_EVENT_TYPE]);
        setAbout(f.description ?? "");
        setOrganizers(
          (f.organizers ?? []).length
            ? f.organizers.map((o: Serialized<FestivalOrganizer>, i: number) => ({ id: i + 1, name: o.name ?? "", position: o.designation ?? "", image: o.image ?? "" }))
            : [{ id: 1, name: "", position: "", image: "" }],
        );
        setAwardsDesc(f.awardsDescription ?? "");
        if ((f.awards ?? []).length) {
          setAwards(f.awards.map((a: Serialized<FestivalAward>, i: number) => ({ id: String(i + 1), title: a.title ?? "", description: a.description ?? "" })));
          setAwardsLogo(f.awards.find((a: Serialized<FestivalAward>) => a.icon)?.icon ?? null);
        }
        setNews(
          (f.news ?? []).length
            ? f.news.map((n: Serialized<FestivalNews>, i: number) => ({ id: i + 1, newsName: n.newsName ?? "", publisherName: n.publisherName ?? "", thumbnailUrl: n.thumbnailUrl ?? "", newsUrl: n.newsUrl ?? "" }))
            : [{ id: 1, newsName: "", publisherName: "", thumbnailUrl: "", newsUrl: "" }],
        );
        const loadedAccreditations = (f.accreditations ?? []) as { id: string; type: string; title: string | null; subtitle: string | null; logo: string | null }[];
        setRawAccreditations(loadedAccreditations);
        setRulesDesc(f.rulesDescription ?? "");
        setProspective({
          attendance: f.prospectiveAttendance ?? "",
          submissions: f.prospectiveSubmissions ?? "",
          projectsSelected: f.prospectiveProjectsSelected ?? "",
          awardsPresented: f.prospectiveAwardsPresented ?? "",
          prizeAmount: f.prospectivePrizeAmount ?? "",
          venues: f.prospectiveVenues ?? "",
        });
        setRules(
          (f.rules ?? []).length
            ? f.rules.map((r: Serialized<FestivalRule>, i: number) => ({ id: i + 1, title: r.title ?? "", description: r.description ?? "" }))
            : [],
        );
        setAttachments(
          (f.attachments ?? []).map((a: Serialized<FestivalAttachment>, i: number) => ({ id: i + 1, title: a.title ?? "", url: a.url ?? "", type: a.type ?? "link" })),
        );
        setAttachLabel(f.attachmentsLabel && !LEGACY_ATTACH_LABELS.includes(f.attachmentsLabel) ? f.attachmentsLabel : DEFAULT_ATTACH_LABEL);

        if (f.venueVerification) {
          const vv = f.venueVerification;
          setReviewedTarget(verificationTarget(vv.eventMode,vv.venueNameAddress,vv.streamingPlatform,vv.platformLinks));
          const toAttachments = (docs: unknown) =>
            ((Array.isArray(docs) ? docs : []) as { url: string; filename: string | null }[]).map(d => ({
              filename: d.filename ?? "",
              dataUrl: d.url,
            }));
          setVenueVerificationSubmitted(true);
          setVenueVerificationStatus(vv.status ?? "pending");
          setVenueVerificationReviewNote(vv.reviewNote ?? null);
          setVenueVerificationMode(vv.eventMode === "online" ? "online" : "physical");
          setVenueContactInfo(vv.contactInfo ?? "");
          const savedLinks = Array.isArray(vv.websiteLinks) ? (vv.websiteLinks as string[]).filter(Boolean) : [];
          setVenueWebsiteLinks(savedLinks.length > 0 ? savedLinks : vv.websiteOrSocial ? [vv.websiteOrSocial] : [""]);
          setVenuePastDocs(toAttachments(vv.pastEventDocs));
          setVenueProofDocs(toAttachments(vv.proofDocs));
        }

        if (f.accreditationVerification) {
          setVerificationSubmitted(true);
          setAccreditationVerificationStatus(f.accreditationVerification.status ?? "pending");
          setAccreditationVerificationReviewNote(f.accreditationVerification.reviewNote ?? null);
          const proofs = (f.accreditationVerification.proofs ?? []) as { name: string; documentUrl: string | null; documentFilename: string | null }[];
          if (proofs.length) {
            setVerificationDetails(proofs.map((p, i: number) => ({
              id: i + 1,
              name: p.name ?? "",
              documentUrl: p.documentUrl ?? "",
              documentFilename: p.documentFilename ?? "",
            })));
          }
        }

        setSubmissionOpenDate(f.openDate ? f.openDate.slice(0, 10) : "");
        const localDeadlines = (f.deadlines ?? []).length
          ? f.deadlines.map((d: Serialized<FestivalDeadline>, i: number) => ({
              id: i + 1,
              dbId: d.id,
              title: d.title ?? "",
              date: d.date ? d.date.slice(0, 10) : "",
            }))
          : [{ id: 1, title: "", date: "" }];
        setDeadlines(localDeadlines);
        setNotificationDate(f.notificationDate ? f.notificationDate.slice(0, 10) : "");
        const localEventDates = (f.eventDates ?? []).length
          ? f.eventDates.map((d: Serialized<FestivalEventDate>, i: number) => ({
              id: i + 1, dbId:d.id, endDate:d.endDate?.slice(0,10)??"",
              title: d.title ?? "",
              date: d.date ? d.date.slice(0, 10) : "",
              timingFrom: d.timingFrom ?? "",
              timingTo: d.timingTo ?? "",
              timezone: d.timezone ?? f.timezone ?? "IST",
            }))
          : [{ id: 1, title: "", date: "", timingFrom: "", timingTo: "" }];
        setEventDates(localEventDates);
        setExternalStreamLinks(
          (f.externalStreamLinks ?? []).length
            ? f.externalStreamLinks.map((l: Stream & {dateIndexes?:number[]}, i: number) => ({
                ...l, id: i + 1,
                url: l.url ?? "",
                assignedDateIds: ((l.dateIndexes ?? []) as number[])
                  .map((idx) => localEventDates[idx]?.id)
                  .filter((id: number | undefined): id is number => id != null),
              }))
            : [{ id: 1, url: "", assignedDateIds: [] }],
        );
        setTimezone(f.timezone ?? "IST");
        setResultDate(f.resultPublishDate ? f.resultPublishDate.slice(0, 10) : "");

        setCurrency(f.currency ?? "USD ($)");
        setCategories(
          (f.categories ?? []).length
            ? f.categories.map((c: Serialized<FestivalCategory & { deadlinePrices: CategoryDeadlinePrice[] }>, i: number) => ({
                id: i + 1,
                dbId: c.id as string | undefined,
                name: c.name ?? "",
                description: c.description ?? "",
                deadlineIds: (c.deadlineIds ?? [])
                  .map((did: string) => (f.deadlines ?? []).findIndex((d: Serialized<FestivalDeadline>) => d.id === did) + 1)
                  .filter((idx: number) => idx > 0),
                standardFee: c.standardFee ?? "",
                premiumFee: c.premiumFee ?? "",
                proFee: c.proFee ?? "",
                studentFee: c.studentFee ?? "",
                deadlinePrices: (c.deadlinePrices ?? []).reduce((acc: Record<number, DeadlinePriceOverride>, p: Serialized<CategoryDeadlinePrice>) => {
                  const localId = (f.deadlines ?? []).findIndex((d: Serialized<FestivalDeadline>) => d.id === p.deadlineId) + 1;
                  if (localId > 0) {
                    acc[localId] = {
                      standardFee: p.standardFee ?? "",
                      premiumFee: p.premiumFee ?? "",
                      proFee: p.proFee ?? "",
                      studentFee: p.studentFee ?? "",
                    };
                  }
                  return acc;
                }, {}),
                completionDate: c.completionDate ?? "",
                projectOriginCity: c.projectOriginCity ?? "",
                projectOriginCountry: c.projectOriginCountry ?? "",
                projectOriginState: c.projectOriginState ?? "",
                studentOnly: !!c.studentOnly,
                password: c.password ?? "",
                runtimeType: c.runtimeType ?? "",
                runtimeValue: c.runtimeValue ?? "",
                runtimeMax: c.runtimeMax ?? "",
                projectTypes: c.projectTypes ?? [],
              }))
            : [{
                id: 1, name: "", description: "", deadlineIds: [], standardFee: "", premiumFee: "", proFee: "", studentFee: "",
                deadlinePrices: {},
                completionDate: "", projectOriginCity: "", projectOriginCountry: "", projectOriginState: "",
                studentOnly: false, password: "", runtimeType: "" as const, runtimeValue: "", runtimeMax: "", projectTypes: [],
              }],
        );

        setContactPhone(f.phone ?? "");
        setContactEmail(f.email ?? "");
        setContactWebsite(f.website ?? "");
        setContactAddress(f.address ?? "");
        {
          // location is stored as "City, Country".
          const loc = String(f.location ?? "");
          const cut = loc.lastIndexOf(",");
          setCity(cut === -1 ? loc.trim() : loc.slice(0, cut).trim());
          setCountry(cut === -1 ? "" : loc.slice(cut + 1).trim());
        }
        setCompanyName(f.companyName ?? "");
        setCompanyRegistrationNumber(f.companyRegistrationNumber ?? "");
        setContactVisibility({
          phone: f.phoneVisibility ?? "public",
          email: f.emailVisibility ?? "public",
          website: f.websiteVisibility ?? "public",
          address: f.addressVisibility ?? "public",
          company: f.companyVisibility ?? "public",
          registration: f.registrationVisibility ?? "private",
        });
        setSocialLinks((f.socialLinks ?? []).reduce((acc: Record<string, string>, s: Serialized<FestivalSocialLink>) => ({ ...acc, [s.platform]: s.url }), {}));
        // f.venues[].assignedDates holds the *DB row ids* of the assigned
        // FestivalEventDate rows (not date strings) — map each back to the
        // matching local event-date row by position, since both arrays are
        // built from the same server-ordered f.eventDates list.
        const localIdByDbId = new Map<string, number>();
        (f.eventDates ?? []).forEach((ed: Serialized<FestivalEventDate>, i: number) => {
          if (ed.id) localIdByDbId.set(ed.id, localEventDates[i]?.id ?? i + 1);
        });
        const loadedVenues: Venue[] = (f.venues ?? []).length
            ? f.venues.map((v: Serialized<FestivalVenue>, i: number) => ({
                id: i + 1,dbId:v.id,city:v.city??"",region:v.region??"",country:v.country??"",postalCode:v.postalCode??"",capacity:v.capacity?.toString()??"",
                name: v.name ?? "",
                address: v.address ?? "",
                mapUrl: v.mapUrl ?? "",
                assignedDateIds: (v.assignedDates ?? [])
                  .map((dbId: string) => localIdByDbId.get(dbId))
                  .filter((id: number | undefined): id is number => id != null),
              }))
            : [{ id: 1, name: "", address: "", mapUrl: "", assignedDateIds: localEventDates.map((d: { id: number }) => d.id) }];
        // Sessions saved before venues owned their sessions may not be linked to
        // any venue — attach them to the first venue so they show inside it.
        {
          const linked = new Set(loadedVenues.flatMap(v => v.assignedDateIds));
          const orphans = localEventDates.map((d: { id: number }) => d.id).filter((id: number) => !linked.has(id));
          if (orphans.length && loadedVenues.length) loadedVenues[0] = { ...loadedVenues[0], assignedDateIds: [...loadedVenues[0].assignedDateIds, ...orphans] };
        }
        setVenues(loadedVenues);

        setSelectedGenres(f.tags ?? []);
        setSelectedCategories(f.eventCategories ?? []);
        setTrackingPrefix(f.trackingPrefix ?? "");
        setTrackingStartNumber(f.trackingStartNumber != null ? String(f.trackingStartNumber) : "1");
        setTrackingSuffix(f.trackingSuffix ?? "");

        setFestivalLogo(f.logo ?? "");
        setCoverImage(f.coverImage ?? "");
        setGalleryImages((f.gallery ?? []).map((g: Serialized<FestivalGallery>) => g.url));
        setGalleryFeaturedPicks((f.gallery ?? []).filter((g: Serialized<FestivalGallery>) => g.isFeatured).map((g: Serialized<FestivalGallery>) => g.url));
        setSponsors((f.sponsors ?? []).map((s: Serialized<FestivalSponsor>, i: number) => ({ id: i + 1, title: s.title ?? "", logo: s.logo ?? "" })));

        setFestivalUrl(f.slug ?? "");
        setTempFestivalUrl(f.slug ?? "");
        setFestivalCreated(true);
        setSlugChangedOnce(!!f.slugChangedOnce);
        setVisibility(f.visibility==="draft" ? "unlisted" : f.visibility??"unlisted");
        setIsPublished(!f.suspended && (f.visibility==="unlisted" || (f.visibility==="public" && f.approvalStatus==="approved")));
        setEditionPublished(!!f.publishedAt);
        setPublishedSlug(f.slug ?? "");
        setApprovalStatus(f.approvalStatus ?? "pending");
        setRejectionReason(f.rejectionReason ?? null);
        setDateChangesUsed(f.dateChangesUsed ?? 0);
        setTimeChangesUsed(f.timeChangesUsed ?? 0);
        setSavedDeadlinesCount((f.deadlines ?? []).length);
        setSavedEventDatesCount((f.eventDates ?? []).length);
      } else if (!json.draft) {
        // Default the festival currency to the organizer's own region, using the
        // same location detection the checkouts use (/api/v1/currency/context).
        // Never blocks the form, and only applies while the picker is still on
        // its untouched default.
        fetch("/api/v1/currency/context?currency=USD")
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => {
            const code = j?.data?.visitorCurrency as string | undefined;
            const label = code ? CURRENCIES.find((c) => c.startsWith(`${code} `)) : undefined;
            if (label) setCurrency((cur) => (cur === "USD ($)" ? label : cur));
          })
          .catch(() => {});
      }
      if (json.draft && json.draft.festivalId===version.festivalId && json.draft.baseVersion===version.baseVersion) {
        const copy:Partial<typeof draftFields>={...json.draft.fields.inactive,...json.draft.fields};
        setFormatChosen(copy.formatChosen??true);
        if (copy.festivalName !== undefined) setFestivalName(copy.festivalName);
        if (copy.eventYearRunning !== undefined) setEventYearRunning(copy.eventYearRunning);
        if (copy.eventMode !== undefined) setEventMode(copy.eventMode);
        if (copy.eventSubTypes !== undefined) setEventSubTypes(copy.eventSubTypes);
        if (copy.shortDescription !== undefined) setShortDescription(copy.shortDescription);
        if (copy.about !== undefined) setAbout(copy.about);
        if (copy.promoVideo !== undefined) setPromoVideo(copy.promoVideo);
        if (copy.organizers !== undefined) setOrganizers(copy.organizers);
        if (copy.prospective !== undefined) setProspective(copy.prospective);
        if (copy.awardsDesc !== undefined) setAwardsDesc(copy.awardsDesc);
        if (copy.awardsLogo !== undefined) setAwardsLogo(copy.awardsLogo);
        if (copy.awards !== undefined) setAwards(copy.awards);
        if (copy.rulesDesc !== undefined) setRulesDesc(copy.rulesDesc);
        if (copy.rules !== undefined) setRules(copy.rules);
        if (copy.attachments !== undefined) setAttachments(copy.attachments);
        if (copy.attachLabel !== undefined) setAttachLabel(copy.attachLabel);
        if (copy.submissionOpenDate !== undefined) setSubmissionOpenDate(copy.submissionOpenDate);
        if (copy.deadlines !== undefined) setDeadlines(copy.deadlines);
        if (copy.notificationDate !== undefined) setNotificationDate(copy.notificationDate);
        if (copy.eventDates !== undefined) setEventDates(copy.eventDates);
        if (copy.timezone !== undefined) setTimezone(copy.timezone);
        if (copy.resultDate !== undefined) setResultDate(copy.resultDate);
        if (copy.currency !== undefined) setCurrency(copy.currency);
        if (copy.categories !== undefined) setCategories(copy.categories);
        if (copy.contactPhone !== undefined) setContactPhone(copy.contactPhone);
        if (copy.contactEmail !== undefined) setContactEmail(copy.contactEmail);
        if (copy.contactWebsite !== undefined) setContactWebsite(copy.contactWebsite);
        if (copy.contactAddress !== undefined) setContactAddress(copy.contactAddress);
        if (copy.city !== undefined) setCity(copy.city);
        if (copy.country !== undefined) setCountry(copy.country);
        if (copy.companyName !== undefined) setCompanyName(copy.companyName);
        if (copy.companyRegistrationNumber !== undefined) setCompanyRegistrationNumber(copy.companyRegistrationNumber);
        if (copy.contactVisibility !== undefined) setContactVisibility(copy.contactVisibility);
        if (copy.socialLinks !== undefined) setSocialLinks(copy.socialLinks);
        if (copy.selectedCategories !== undefined) setSelectedCategories(copy.selectedCategories);
        if (copy.selectedGenres !== undefined) setSelectedGenres(copy.selectedGenres);
        if (copy.trackingPrefix !== undefined) setTrackingPrefix(copy.trackingPrefix);
        if (copy.trackingStartNumber !== undefined) setTrackingStartNumber(copy.trackingStartNumber);
        if (copy.trackingSuffix !== undefined) setTrackingSuffix(copy.trackingSuffix);
        if (copy.news !== undefined) setNews(copy.news);
        if (copy.festivalLogo !== undefined) setFestivalLogo(copy.festivalLogo);
        if (copy.coverImage !== undefined) setCoverImage(copy.coverImage);
        if (copy.galleryImages !== undefined) setGalleryImages(copy.galleryImages);
        if (copy.galleryFeaturedPicks !== undefined) setGalleryFeaturedPicks(copy.galleryFeaturedPicks);
        if (copy.sponsors !== undefined) setSponsors(copy.sponsors);
        if (copy.festivalUrl !== undefined) setFestivalUrl(copy.festivalUrl);
        if (copy.visibility !== undefined) setVisibility(copy.visibility);
        if (copy.questions !== undefined) setQuestions(copy.questions);
        if (copy.accreditations !== undefined) setAccreditations(copy.accreditations);
        if (copy.customAccreditations !== undefined) setCustomAccreditations(copy.customAccreditations);
        if (copy.venues !== undefined) setVenues(copy.venues);
        if (copy.onlineAgreed !== undefined) setOnlineAgreed(copy.onlineAgreed);
        if (copy.streamingPlatform !== undefined) setStreamingPlatform(copy.streamingPlatform);
        if (copy.externalStreamLinks !== undefined) setExternalStreamLinks(copy.externalStreamLinks);
        if (!initialTabParam) setTab(json.draft.step);
        setResumed(true);
      }
      setLoading(false);
    })().catch(()=>{
      if (!ignore) {setCanManageFestival(false);setSaveError("Unable to load this festival. Reload to try again.");setLoading(false);}
    });
    return ()=>{ignore=true;};
  },[setVersion,initialTabParam]);

  const activeStepIndex = festivalSteps.findIndex(([id])=>id===tab);

  // The Last / Final Deadline (the last entry) is always selected in every
  // category and cannot be unticked; its Standard / Premium / Pro prices are
  // mandatory (Student stays optional). Other deadlines are optional extras
  // with their own prices, and can be removed from a category.
  const finalDeadlineId = (() => {
    const d = deadlines[deadlines.length - 1];
    return d && (d.title.trim() || d.date) ? d.id : null;
  })();
  const withFinalDeadline = (ids: number[]) => (finalDeadlineId != null && !ids.includes(finalDeadlineId) ? [...ids, finalDeadlineId] : ids);
  const missingFinalPrices = (c: Category) => {
    if (isStandardPlan || finalDeadlineId == null) return [] as ("standardFee" | "proFee" | "premiumFee")[];
    const own = c.deadlinePrices[finalDeadlineId];
    return (["standardFee", "proFee", "premiumFee"] as const).filter(k => !(own?.[k] ?? "").trim() && !c[k].trim());
  };
  const screeningLinks = externalStreamLinks.map(({id,assignedDateIds,...link})=>({
    ...link, dateIndexes:eventDates.flatMap((d,i)=>assignedDateIds.includes(d.id)?[i]:[]),
  }));
  const venueRows=venues.map(({id,assignedDateIds,...v})=>({
    ...v,assignedDateIndexes:eventDates.flatMap((d,i)=>assignedDateIds.includes(d.id)?[i]:[]),
  }));
  const currentVerificationMode = eventMode==="online"?"online":"physical";
  const publicNow=storedVisibility==="public" || storedVisibility==="unlisted" || storedVisibility==="creator";
  const activeTarget=verificationTarget(eventMode, venueSummary(venueRows), streamingPlatform, screeningLinks);
  const festivalVerificationForMode=venueVerificationSubmitted && venueVerificationMode===currentVerificationMode && (publicNow || activeTarget===reviewedTarget);
  const verified=festivalVerificationForMode && venueVerificationStatus==="approved";
  const issues=setupIssues({
    name:festivalName,eventYearRunning,eventSubTypes,about,promoVideo,eventMode:formatChosen?eventMode:null,onlineAgreementAccepted:onlineAgreed,streamingPlatform,
    externalStreamLinks:screeningLinks,venues:venueRows,eventDates:eventDates.map(d=>({...d,timezone:d.timezone??timezone})),
    submissionOpenDate,deadlines,notificationDate,resultDate,categories,contactEmail,contactPhone,contactWebsite,socialLinks,customQuestions:questions,
  },{verified:verified || (publicNow && !festivalVerificationForMode),hosted:videoConfigured && !!streamingPlan,
    votingStart:voting.start,votingEnd:voting.end,acceptsSubmissions,missingPrice:categories.findIndex(c=>c.name.trim() && missingFinalPrices(c).length>0)});
  if (wouldPublish && !publicNow && publishBlocked) issues.push({step:"publish",field:"visibility",message:"Review the plan publication limit."});
  if (["public","creator"].includes(visibility) && visibility!==storedVisibility && publishVerification.status!=="verified") issues.push({step:"publish",field:"visibility",message:"Verify the organizer before publishing."});
  const applicable=festivalSteps.filter(([id])=>id!=="publish" &&
    (id!=="submission-form" || questions.length>0) && (id!=="categories" || acceptsSubmissions));
  const completed=new Set(applicable.filter(([id])=>!issues.some(issue=>issue.step===id) && (id!=="setup" || formatChosen)).map(([id])=>id));
  const done=completed.size;
  const progress=Math.round(100*done/applicable.length);
  const status=suspended?"Suspended":isPublished?"Published":storedVisibility==="creator"?"Creator profile":
    approvalStatus==="rejected" || (festivalVerificationForMode && venueVerificationStatus==="rejected")?"Rejected":
    (storedVisibility==="public" && approvalStatus==="pending") || (festivalVerificationForMode && venueVerificationStatus==="pending")?"Verification pending":
    storedVisibility==="private"?"Private":issues.length?"Draft":"Ready to publish";

  const checkSlugAvailability = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    setSlugCheck({ checking: true, checkedValue: trimmed, available: false, suggestions: [] });
    try {
      const res = await fetch(`/api/v1/organizer/festivals/check-slug?slug=${encodeURIComponent(trimmed)}`);
      const json = await res.json().catch(() => ({ data: null }));
      if (json.data) {
        setSlugCheck({ checking: false, checkedValue: trimmed, available: json.data.available, suggestions: json.data.suggestions ?? [] });
      } else {
        setSlugCheck(null);
      }
    } catch {
      setSlugCheck(null);
    }
  };

  const submitFestivalUrlChange = async (value: string) => {
    setUrlChangeBusy(true);
    setUrlChangeError("");
    try {
      const res = await fetch("/api/v1/organizer/festivals/url-change-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestedValue: value }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setUrlChangeError(json?.error?.message ?? "Couldn't submit that URL change.");
        return;
      }
      if (json.data.outcome === "applied") {
        setFestivalUrl(json.data.value);
        setTempFestivalUrl(json.data.value);
        setSlugChangedOnce(true);
        setSlugCheck(null);
      } else if (json.data.outcome === "requested") {
        setPendingUrlChangeRequest(json.data.value);
      }
    } catch {
      setUrlChangeError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setUrlChangeBusy(false);
    }
  };

  const cancelFestivalUrlChange = async () => {
    setUrlChangeBusy(true);
    setUrlChangeError("");
    try {
      await fetch("/api/v1/organizer/festivals/url-change-request", { method: "DELETE" });
      setPendingUrlChangeRequest(null);
      setTempFestivalUrl(festivalUrl);
    } finally {
      setUrlChangeBusy(false);
    }
  };

  const handleSave = async (target:typeof visibility=visibility) => {
    if (!canManageFestival || saving) return false;
    if (["public","unlisted","creator"].includes(target) && !publicNow && issues.length) {
      showIssue(issues[0]);
      return false;
    }
    setSaving(true);
    if (!await draft.beginCommit()) {setSaving(false);return false;}
    setSaveError("");
    setSaveErrorCode("");
    try {
      const res = await fetch("/api/v1/organizer/festivals/mine", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: festivalName, shortDescription, promoVideo, customQuestions: questions,
          eventYearRunning,
          eventMode,
          ...(eventMode==="online" ? {onlineAgreementAccepted:onlineAgreed,streamingPlatform,
            ...(streamingPlatform==="external" ? {externalStreamLinks:screeningLinks} : {})} : {}),
          eventSubTypes,
          about,
          organizers,
          awardsText: awardsDesc,
          awards: awards
            .filter(a => a.title.trim())
            .map(a => ({ title: a.title, description: a.description, icon: awardsLogo ?? "" })),
          accreditations: [
            ...accreditations.filter(id => accreditationCatalog.some(a => a.slug === id)).map(id => ({ type: id })),
            ...customAccreditations.filter(c => accreditations.includes(c.id)).map(c => ({ type: "custom", title: c.title, subtitle: c.subtitle, logo: c.logo ?? "" })),
          ],
          rulesText: rulesDesc,
          rules,
          prospective,
          attachmentsLabel: attachLabel.trim() === DEFAULT_ATTACH_LABEL ? "" : attachLabel,
          attachments,
          submissionOpenDate,
          deadlines: deadlines.map(d => ({ id: d.dbId, title: d.title, date: d.date })),
          notificationDate,
          eventDates: eventDates.map(d => ({ ...d, timezone: d.timezone ?? timezone })),
          timezone: eventDates[0]?.timezone ?? timezone,
          resultDate,
          currency,
          categories: categories.map(({ deadlineIds, deadlinePrices, ...c }) => {
            const selectedWithFinal = withFinalDeadline(deadlineIds);
            const deadlineIndexes = selectedWithFinal
              .map(id => deadlines.findIndex(d => d.id === id))
              .filter(idx => idx !== -1);
            // Only send overrides for deadlines still assigned to this category.
            const deadlinePricesPayload = selectedWithFinal
              .filter(id => deadlinePrices[id])
              .map(id => ({ deadlineIndex: deadlines.findIndex(d => d.id === id), ...deadlinePrices[id] }))
              .filter(p => p.deadlineIndex !== -1);
            return { ...c, deadlineIndexes, deadlinePrices: deadlinePricesPayload };
          }),
          contactPhone,
          contactEmail,
          contactWebsite,
          contactAddress,
          location: [city.trim(), country.trim()].filter(Boolean).join(", "),
          companyName,
          companyRegistrationNumber,
          contactVisibility,
          socialLinks: Object.fromEntries(Object.entries(socialLinks).filter(([platform]) => SOCIAL_PLATFORMS.includes(platform))),
          ...(eventMode==="physical" ? {venues:venueRows} : {}),
          trackingPrefix,
          trackingStartNumber,
          trackingSuffix,
          selectedGenres,
          selectedCategories,
          festivalLogo,
          coverImage,
          galleryImages,
          galleryFeatured: galleryFeaturedAuto ? [] : galleryFeaturedIdx,
          sponsors: sponsors.map(({ id, ...s }) => s),
          news: news.map(({ id, ...n }) => n),
          // Only meaningful for the initial create — once a festival exists,
          // its URL is only ever changed via /url-change-request (see
          // submitFestivalUrlChange), never bundled into this general save.
          festivalUrl,
          visibility: target, version: draft.getVersion(),
        }),
      });
      if (res.ok) {
        const json = await res.json().catch(() => ({ data: null }));
        const saved_ = json.data;
        if (saved_) {
          draft.endCommit(saved_);
          setStoredVisibility(saved_.visibility);
          if (target!=="draft" && target!=="private") setVisibility(saved_.visibility);
          setSuspended(saved_.suspended);
          setIsPublished(!saved_.suspended && (saved_.visibility==="unlisted" || (saved_.visibility==="public" && saved_.approvalStatus==="approved")));
          setDeadlines(rows=>rows.map((row,i)=>({...row,dbId:saved_.deadlines[i]?.id})));
          setEventDates(rows=>rows.map((row,i)=>({...row,dbId:saved_.eventDates[i]?.id})));
          if (eventMode==="physical") setVenues(rows=>rows.map((row,i)=>({...row,dbId:saved_.venues[i]?.id})));
          else setVenues(rows=>rows.map(row=>({...row,dbId:undefined})));
          setResumed(false);
          setEditionPublished(!!saved_.publishedAt);
          setPublishedSlug(saved_.slug ?? "");
          setApprovalStatus(saved_.approvalStatus ?? "pending");
          setRejectionReason(saved_.rejectionReason ?? null);
          setDateChangesUsed(saved_.dateChangesUsed ?? 0);
          setTimeChangesUsed(saved_.timeChangesUsed ?? 0);
          setSavedDeadlinesCount((saved_.deadlines ?? []).length);
          setSavedEventDatesCount((saved_.eventDates ?? []).length);
          // Saved categories come back in the order we sent them: remember
          // their ids so the next save updates these rows (and any reorder
          // moves them) instead of creating duplicates.
          setCategories(p => (saved_.categories?.length === p.length ? p.map((c, i) => ({ ...c, dbId: saved_.categories[i]?.id ?? c.dbId })) : p));
          setFestivalCreated(true);
          setSlugChangedOnce(!!saved_.slugChangedOnce);
          setFestivalUrl(saved_.slug ?? "");
          setTempFestivalUrl(saved_.slug ?? "");
          setSlugCheck(null);
        } else throw new Error("Missing save response");
        refreshFestivalQuota();
        // Navbar + dashboard header show the festival's name/logo.
        notifyOrganizerFestivalUpdated();
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
        return true;
      } else {
        const json = await res.json().catch(() => null);
        setSaveError(json?.error?.message ?? "Couldn't save your changes. Please try again.");
        setSaveErrorCode(json?.error?.code ?? "");
      }
    } catch {
      setSaveError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
    draft.endCommit();
    tabsBarRef.current?.scrollIntoView({block:"center"});
    return false;
  };
  const ensureDraft = () => publicNow ? Promise.resolve(true) : handleSave(storedVisibility==="private"?"private":"draft");

  const handleArchiveAndReset = async () => {
    if (!archiveConfirmChecked || !canManageFestival) return;
    setArchiving(true);
    setArchiveError("");
    try {
      const res = await fetch("/api/v1/organizer/festivals/archive-and-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmed: true, editionLabel: archiveEditionLabel.trim() || undefined }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setArchiveError(json?.error?.message ?? "Couldn't archive this festival. Please try again.");
        return;
      }
      setArchiveSuccess(true);
      // A full reload is the simplest correct way to reset every piece of
      // local state in this large form back to the freshly-wiped festival —
      // land on Festival History so the new backup is right there.
      setTimeout(() => {
        window.location.href = "/organizer-dashboard?section=my-festivals&tab=history";
      }, 1500);
    } catch {
      setArchiveError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setArchiving(false);
    }
  };

  // Standard plan: 1 event type, Pro: up to 3, Premium: unlimited.
  const eventTypeLimit = isStandardPlan ? 1 : membership === "Pro" ? 3 : Infinity;
  const [subTypePrompt,setSubTypePrompt]=useState<string|null>(null);
  const toggleSubType = (type:string)=>{
    setSubTypePrompt(null);
    if (eventTypeLimit===1) { setEventSubTypes([type]);return; }
    if (eventSubTypes.includes(type)) { setEventSubTypes(prev=>prev.filter(t=>t!==type));return; }
    if (eventSubTypes.length>=eventTypeLimit) { setSubTypePrompt(type);return; }
    setEventSubTypes(prev=>[...prev,type]);
  };
  const switchMode=(mode:"physical"|"online")=>{
    if (editionPublished && mode!==eventMode) return;
    setFormatChosen(true);
    setEventMode(mode);
    if(mode==="physical") {
      const assigned=new Set(venues.flatMap(v=>v.assignedDateIds));
      const missing=eventDates.map(d=>d.id).filter(id=>!assigned.has(id));
      setVenues(rows=>rows.map((v,i)=>i===0?{...v,assignedDateIds:[...v.assignedDateIds,...missing]}:v));
    }
  };

  const addOrganizer = () => setOrganizers(p => [...p, { id: Date.now(), name: "", position: "", image: "" }]);
  const removeOrganizer = (id: number) => setOrganizers(p => p.filter(o => o.id !== id));
  const updateOrganizer = (id: number, f: "name" | "position" | "image", v: string) => setOrganizers(p => p.map(o => o.id === id ? { ...o, [f]: v } : o));

  // Up to 9 deadline rounds (Early Bird, Regular…) plus the Last / Final
  // Deadline, which is always the last entry and can't be removed — 10 in
  // total. The server already treats the last entry as the closing date.
  const MAX_DEADLINES = 9;
  const addDeadline = () => setDeadlines(p => {
    if (p.length - 1 >= MAX_DEADLINES) return p;
    const row = { id: Date.now(), title: "", date: "" };
    return p.length === 0 ? [row, { id: Date.now() + 1, title: "", date: "" }] : [...p.slice(0, -1), row, p[p.length - 1]];
  });
  // Copy a round (title + date) right after itself — never the final deadline.
  const duplicateDeadline = (id: number) => setDeadlines(p => {
    if (p.length - 1 >= MAX_DEADLINES) return p;
    const i = p.findIndex(d => d.id === id);
    if (i < 0 || i === p.length - 1) return p;
    const copy = { id: Date.now(), title: p[i].title, date: p[i].date };
    return [...p.slice(0, i + 1), copy, ...p.slice(i + 1)];
  });
  const removeDeadline = (id: number) => {
    if (deadlines.length <= 1 || deadlines[deadlines.length - 1].id === id) return;
    setDeadlines(p => p.filter(d => d.id !== id));
    // Untick it from every category so nothing points at a deleted round.
    setCategories(p => p.map(c => (c.deadlineIds.includes(id) ? { ...c, deadlineIds: c.deadlineIds.filter(d => d !== id) } : c)));
  };
  // "Select this deadline to all categories": ticks the round in every
  // category on Categories & Fees; clicking again unticks it everywhere.
  const deadlineInAllCategories = (id: number) => categories.length > 0 && categories.every(c => c.deadlineIds.includes(id));
  const toggleDeadlineForAllCategories = (id: number) => {
    const inAll = deadlineInAllCategories(id);
    setCategories(p => p.map(c => (inAll
      ? { ...c, deadlineIds: c.deadlineIds.filter(d => d !== id) }
      : c.deadlineIds.includes(id) ? c : { ...c, deadlineIds: [...c.deadlineIds, id] })));
  };
  const updateDeadline = <K extends keyof Deadline>(id: number, f: K, v: Deadline[K]) => setDeadlines(p => p.map(d => d.id === id ? { ...d, [f]: v } : d));

  const addEventDate = () => setEventDates(p => [...p, { id: Date.now(), title: "", date: "", timingFrom: "", timingTo: "", timezone }]);
  const duplicateSession=(row:EventDate)=>{
    const id=Math.max(0,...eventDates.map(d=>d.id))+1;
    setEventDates(p=>[...p,{...row,dbId:undefined,id}]);
    setVenues(p=>p.map(v=>v.assignedDateIds.includes(row.id)?{...v,assignedDateIds:[...v.assignedDateIds,id]}:v));
    setExternalStreamLinks(p=>p.map(l=>l.assignedDateIds.includes(row.id)?{...l,assignedDateIds:[...l.assignedDateIds,id]}:l));
  };
  const updateEventDate = (id: number, f: "endDate" | "title" | "date" | "timingFrom" | "timingTo" | "timezone", v: string) => {
    // The last time zone picked becomes the default for the next session that is added.
    if (f === "timezone") setTimezone(v);
    setEventDates(p => p.map(d => d.id === id ? { ...d, [f]: v } : d));
  };

  const addExternalStreamLink = () => setExternalStreamLinks(p => [...p, { id: Date.now(), url: "", assignedDateIds: [] }]);
  const removeExternalStreamLink = (id: number) => setExternalStreamLinks(p => p.filter(l => l.id !== id));
  const toggleExternalStreamLinkDate = (linkId: number, dateId: number) => setExternalStreamLinks(p => p.map(l => l.id !== linkId ? l : { ...l, assignedDateIds: l.assignedDateIds.includes(dateId) ? l.assignedDateIds.filter(d => d !== dateId) : [...l.assignedDateIds, dateId] }));

  const addCategory = () => setCategories(p => [...p, { id: Date.now(), name: "", description: "", deadlineIds: [], standardFee: "", premiumFee: "", proFee: "", studentFee: "", deadlinePrices: {}, completionDate: "", projectOriginCity: "", projectOriginCountry: "", projectOriginState: "", studentOnly: false, password: "", runtimeType: "", runtimeValue: "", runtimeMax: "", projectTypes: [] }]);
  const toggleCategoryDeadline = (catId: number, deadlineId: number) => {
    if (deadlineId === finalDeadlineId) return; // the final deadline is always selected
    setCategories(p => p.map(c => c.id !== catId ? c : { ...c, deadlineIds: c.deadlineIds.includes(deadlineId) ? c.deadlineIds.filter(d => d !== deadlineId) : [...c.deadlineIds, deadlineId] }));
  };
  // Drops an optional deadline from a category along with its prices.
  const removeDeadlineFromCategory = (catId: number, deadlineId: number) => {
    if (deadlineId === finalDeadlineId) return;
    setCategories(p => p.map(c => {
      if (c.id !== catId) return c;
      const rest = { ...c.deadlinePrices };
      delete rest[deadlineId];
      return { ...c, deadlineIds: c.deadlineIds.filter(d => d !== deadlineId), deadlinePrices: rest };
    }));
  };
  const removeCategory = (id: number) => setCategories(p => p.filter(c => c.id !== id));
  // Categories can be moved to any position (drag the row, or use the arrows);
  // the order here is the order creators and the festival page see.
  const moveCategory = (from: number, to: number) => setCategories(p => {
    if (from === to || from < 0 || to < 0 || from >= p.length || to >= p.length) return p;
    const next = [...p];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    return next;
  });
  const [draggedCategoryIndex, setDraggedCategoryIndex] = useState<number | null>(null);
  // Copies everything (fees, per-deadline rates, deadlines, rules) into a new
  // category right after the original, and opens it for editing.
  const duplicateCategory = (id: number) => {
    const copyId = Math.max(0, ...categories.map(c => c.id)) + 1;
    setCategories(p => {
      const i = p.findIndex(c => c.id === id);
      if (i < 0) return p;
      const src = p[i];
      const copy: Category = {
        ...src,
        id: copyId,
        dbId: undefined,
        deadlineIds: [...src.deadlineIds],
        deadlinePrices: Object.fromEntries(Object.entries(src.deadlinePrices).map(([k, v]) => [k, { ...v }])),
        projectTypes: [...src.projectTypes],
      };
      return [...p.slice(0, i + 1), copy, ...p.slice(i + 1)];
    });
    setExpandedCategory(copyId);
  };
  const updateCategory = <K extends keyof Category>(id: number, f: K, v: Category[K]) => setCategories(p => p.map(c => c.id === id ? { ...c, [f]: v } : c));
  const EMPTY_DEADLINE_PRICE: DeadlinePriceOverride = { standardFee: "", premiumFee: "", proFee: "", studentFee: "" };
  const updateCategoryDeadlinePrice = (catId: number, deadlineId: number, field: keyof DeadlinePriceOverride, value: string) =>
    setCategories(p => p.map(c => {
      if (c.id !== catId) return c;
      const current = c.deadlinePrices[deadlineId] ?? EMPTY_DEADLINE_PRICE;
      return { ...c, deadlinePrices: { ...c.deadlinePrices, [deadlineId]: { ...current, [field]: value } } };
    }));
  const toggleProjectType = (catId: number, type: string) => setCategories(p => p.map(c => c.id !== catId ? c : { ...c, projectTypes: c.projectTypes.includes(type) ? c.projectTypes.filter(t => t !== type) : [...c.projectTypes, type] }));

  // Physical mode merges venues and sessions: each venue owns its sessions
  // (event-date rows assigned to it). The data model is unchanged — a session
  // is still an `eventDates` row referenced from `venue.assignedDateIds`.
  const addVenue = () => {
    const base = Math.max(...venues.map(v=>v.id),...eventDates.map(d=>d.id),0)+1;
    setEventDates(p => [...p, { id: base + 1, title: "", date: "", timingFrom: "", timingTo: "", timezone }]);
    setVenues(p => [...p, { id: base, name: "", address: "", mapUrl: "", assignedDateIds: [base + 1] }]);
  };
  const addSessionToVenue = (venueId: number) => {
    const id = Math.max(...eventDates.map(d=>d.id),0)+1;
    setEventDates(p => [...p, { id, title: "", date: "", timingFrom: "", timingTo: "", timezone }]);
    setVenues(p => p.map(v => v.id === venueId ? { ...v, assignedDateIds: [...v.assignedDateIds, id] } : v));
  };
  const removeSession = (dateId: number) => {
    setEventDates(p => p.filter(d => d.id !== dateId));
    setExternalStreamLinks(p=>p.map(l=>({...l,assignedDateIds:l.assignedDateIds.filter(i=>i!==dateId)})));
    setVenues(p => p.map(v => ({ ...v, assignedDateIds: v.assignedDateIds.filter(i => i !== dateId) })));
  };
  const duplicateVenue = (venueId: number) => {
    const src = venues.find(v => v.id === venueId);
    if (!src) return;
    const base = Math.max(0, ...venues.map(v => v.id), ...eventDates.map(d => d.id)) + 1;
    const copies = eventDates
      .filter(d => src.assignedDateIds.includes(d.id))
      .map((d, i) => ({ ...d, dbId:undefined, id: base + 1 + i }));
    setEventDates(p => [...p, ...copies]);
    setVenues(p => [...p, { ...src, dbId:undefined, id: base, name: src.name ? `${src.name} (copy)` : "", assignedDateIds: copies.map(c => c.id) }]);
  };
  const removeVenue = (id: number) => {
    const target = venues.find(v => v.id === id);
    if (target) {
      // Drop the venue's sessions too, unless another venue also uses them.
      const shared = new Set(venues.filter(v => v.id !== id).flatMap(v => v.assignedDateIds));
      const own = target.assignedDateIds.filter(d => !shared.has(d));
      if (own.length) setEventDates(p => p.filter(d => !own.includes(d.id)));
    }
    setVenues(p => p.filter(v => v.id !== id));
  };
  const updateVenue = (id: number, f: "name" | "address" | "mapUrl" | "country" | "region" | "city" | "postalCode" | "capacity", val: string) => setVenues(p => p.map(v => v.id === id ? { ...v, [f]: val } : v));

  const addVerificationDetail = () => setVerificationDetails(p => p.length >= accreditations.length ? p : [...p, { id: Date.now(), name: "", documentUrl: "", documentFilename: "" }]);
  const removeVerificationDetail = (id: number) => setVerificationDetails(p => p.filter(v => v.id !== id));
  const updateVerificationDetail = (id: number, f: "name" | "documentUrl" | "documentFilename", v: string) => setVerificationDetails(p => p.map(x => x.id === id ? { ...x, [f]: v } : x));

  const submitAccreditationVerification = async () => {
    setAccreditationSubmitBusy(true);
    setAccreditationSubmitError("");
    try {
      const res = await fetch("/api/v1/organizer/festivals/accreditation-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accreditationTypes: accreditations,
          proofs: verificationDetails
            .filter(v => v.name.trim())
            .map(v => v.documentUrl.startsWith("data:")
              ? { name: v.name, document: v.documentUrl, documentFilename: v.documentFilename }
              : { name: v.name, documentUrl: v.documentUrl }),
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setAccreditationSubmitError(json?.error?.message || "Failed to submit. Please try again.");
        return;
      }
      setVerificationSubmitted(true);
      setAccreditationVerificationStatus("pending");
      setAccreditationVerificationReviewNote(null);
      setShowVerificationModal(false);
    } finally {
      setAccreditationSubmitBusy(false);
    }
  };

  // Featured gallery images: the organizer's picks (max 4), else the first 4.
  const GALLERY_MAX = 20;
  const GALLERY_FEATURED_MAX = 4;
  const galleryPickedIdx = galleryImages
    .map((u, i) => (galleryFeaturedPicks.includes(u) ? i : -1))
    .filter(i => i >= 0)
    .slice(0, GALLERY_FEATURED_MAX);
  const galleryFeaturedAuto = galleryPickedIdx.length === 0;
  const galleryFeaturedIdx = galleryFeaturedAuto ? galleryImages.slice(0, GALLERY_FEATURED_MAX).map((_, i) => i) : galleryPickedIdx;
  const toggleGalleryFeatured = (i: number) => {
    const url = galleryImages[i];
    const current = galleryFeaturedIdx.map(k => galleryImages[k]);
    if (current.includes(url)) { setGalleryFeaturedPicks(current.filter(u => u !== url)); return; }
    if (current.length >= GALLERY_FEATURED_MAX) { alert(`You can feature up to ${GALLERY_FEATURED_MAX} images. Un-feature one first.`); return; }
    setGalleryFeaturedPicks([...current, url]);
  };
  const addSponsor = () => setSponsors(p => [...p, { id: Date.now(), title: "", logo: "" }]);
  const removeSponsor = (id: number) => setSponsors(p => p.filter(s => s.id !== id));
  // The copy goes right after the original, with its title and logo carried over.
  const duplicateSponsor = (id: number) => setSponsors(p => {
    const i = p.findIndex(s => s.id === id);
    if (i < 0) return p;
    const copyId = Math.max(0, ...p.map(s => s.id)) + 1;
    return [...p.slice(0, i + 1), { ...p[i], id: copyId }, ...p.slice(i + 1)];
  });
  const updateSponsor = (id: number, f: "title" | "logo", v: string) => setSponsors(p => p.map(s => s.id === id ? { ...s, [f]: v } : s));
  const [draggedSponsorIndex, setDraggedSponsorIndex] = useState<number | null>(null);
  const handleSponsorDrop = (targetIndex: number) => {
    if (draggedSponsorIndex === null || draggedSponsorIndex === targetIndex) return;
    const updated = [...sponsors];
    const [moved] = updated.splice(draggedSponsorIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setSponsors(updated);
    setDraggedSponsorIndex(null);
  };

  const inp = "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
  const lbl = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";
  const currencySymbol = currency.match(/\(([^)]+)\)/)?.[1] ?? "$";
  const activeEventTypes = eventSubTypes.length ? eventSubTypes : [DEFAULT_EVENT_TYPE];
  // Category / Genre options come from the super admin's Event Types &
  // Categories, shown grouped under each event type the organizer selected.
  const eventTypeGroups = Array.from(new Set(activeEventTypes))
    .map(t => eventTypeOptions.find(o => o.name === t))
    .filter((o): o is EventTypeTaxonomy => !!o);
  // Picks that no longer exist under a selected type (renamed/removed by the
  // admin, or the type was deselected) stay visible so they can be unticked.
  const orphanCategories = selectedCategories.filter(c => !eventTypeGroups.some(g => g.categories.includes(c)));
  const orphanGenres = selectedGenres.filter(c => !eventTypeGroups.some(g => g.genres.includes(c)));
  const chipCls = (sel: boolean) => `px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${sel ? "bg-primary text-white border-primary" : "border-slate-200 dark:border-slate-700 text-slate-500"}`;
  const toggleCategory = (cat: string) => setSelectedCategories(p => p.includes(cat) ? p.filter(c => c !== cat) : [...p, cat]);
  const toggleGenre = (genre: string) => setSelectedGenres(p => p.includes(genre) ? p.filter(g => g !== genre) : [...p, genre]);
  const Toggle = ({ on, onToggle }: { on: boolean; onToggle: () => void }) => (
    <button type="button" onClick={onToggle} className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${on ? "bg-primary" : "bg-slate-200 dark:bg-slate-700"}`}>
      <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ${on ? "translate-x-4" : "translate-x-0"}`} />
    </button>
  );

  // Contact field with an inline per-field visibility selector (Public / Creators / Private).
  // Defined as a plain function (not a component) so inputs keep focus between renders.
  const contactField = ({
    fieldKey,
    label,
    placeholder,
    value,
    onChange,
    type = "text",
    hint,
    className = "",
  }: {
    fieldKey: keyof OrgContactVisibility;
    label: string;
    placeholder: string;
    value: string;
    onChange: (val: string) => void;
    type?: string;
    hint?: string;
    className?: string;
  }) => {
    const level = contactVisibility[fieldKey];
    const current = CONTACT_VISIBILITY_OPTIONS.find(o => o.value === level)!;
    const open = openVisibilityKey === fieldKey;
    return (
      <div key={fieldKey} className={className}>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label className="text-xs font-bold text-slate-600 dark:text-slate-400">{label}</label>
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setOpenVisibilityKey(open ? null : fieldKey)}
              className={`flex items-center gap-1.5 pl-1.5 pr-1 py-0.5 rounded-md border text-[10px] font-bold transition-all ${open ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700 hover:border-primary/40"}`}
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-label={`${label} visibility`}
            >
              <svg className="w-3 h-3" style={{ color: current.color }} fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                {CONTACT_VISIBILITY_ICON[current.value]}
              </svg>
              <span className="text-slate-600 dark:text-slate-300">{current.label}</span>
              <svg className={`w-3 h-3 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
            </button>
            <AnimatePresence>
              {open && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setOpenVisibilityKey(null)} />
                  <motion.ul
                    initial={{ opacity: 0, y: -4, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.97 }}
                    transition={{ duration: 0.12 }}
                    role="listbox"
                    className="absolute right-0 z-30 mt-1.5 w-44 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg overflow-hidden p-1"
                  >
                    {CONTACT_VISIBILITY_OPTIONS.map(opt => {
                      const active = opt.value === level;
                      return (
                        <li key={opt.value}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={active}
                            onClick={() => { setFieldVisibility(fieldKey, opt.value); setOpenVisibilityKey(null); }}
                            className={`w-full flex items-start gap-2 px-2 py-1.5 rounded-md text-left transition-colors ${active ? "bg-primary/8" : "hover:bg-slate-50 dark:hover:bg-slate-800"}`}
                          >
                            <svg className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: opt.color }} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                              {CONTACT_VISIBILITY_ICON[opt.value]}
                            </svg>
                            <span className="flex-1 min-w-0">
                              <span className={`block text-[11px] font-bold ${active ? "text-accent" : "text-slate-700 dark:text-slate-200"}`}>{opt.label}</span>
                              <span className="block text-[10px] text-slate-400 leading-tight">{opt.desc}</span>
                            </span>
                            {active && (
                              <svg className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </motion.ul>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
        <input
          type={type} id={"mf-"+fieldKey} aria-label={label}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={inp}
        />
        {hint && <p className="text-[10px] text-slate-400 mt-1">{hint}</p>}
      </div>
    );
  };

  const goToStep=(index:number)=>{
    if (!festivalSteps[index]) return;
    if (index===2 && !formatChosen && tab!=="format") index=1;
    setTab(festivalSteps[index][0]);
    setShowErrors(false);
    setPreview(false);
    requestAnimationFrame(()=>{tabsBarRef.current?.scrollIntoView({block:"start"});tabsBarRef.current?.focus({preventScroll:true});});
  };
  function showIssue(issue:SetupIssue) {
    goToStep(festivalSteps.findIndex(([id])=>id===issue.step));
    if (issue.field.startsWith("category-")) setExpandedCategory(categories[Number(issue.field.split("-")[1])]?.id??null);
    setShowErrors(true);
    requestAnimationFrame(()=>{
      const node=document.getElementById("mf-"+issue.field);
      if (!node) return;
      for(let parent=node.parentElement;parent;parent=parent.parentElement) if(parent instanceof HTMLDetailsElement) parent.open=true;
      node.scrollIntoView({block:"center"});
      const control=node.matches("input,select,button,textarea")?node:node.querySelector<HTMLElement>("input,button,select,textarea");
      control?.focus({preventScroll:true});
    });
  }
  const renderFestivalVerificationStatus = () =>
    festivalVerificationForMode && venueVerificationStatus === "rejected" ? (
      <div className="flex items-center gap-3 p-3 rounded-lg border border-[#e22635]/30 bg-[#e22635]/5">
        <div className="w-8 h-8 rounded-lg bg-[#e22635]/15 text-[#e22635] flex items-center justify-center shrink-0">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-black text-[#e22635]">Verification Rejected</p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">{venueVerificationReviewNote || "Please review your details and resubmit."}</p>
        </div>
        <button type="button" onClick={() => setShowVenueVerification(true)} className="text-[11px] font-bold text-accent hover:underline shrink-0">Edit &amp; Resubmit</button>
      </div>
    ) : festivalVerificationForMode && venueVerificationStatus === "approved" ? (
      <div className="flex items-center gap-3 p-3 rounded-lg border border-[#1cac78]/30 bg-[#1cac78]/5">
        <div className="w-8 h-8 rounded-lg bg-[#1cac78]/15 text-[#1cac78] flex items-center justify-center shrink-0">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-black text-[#1cac78]">Verified</p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">Event verification approved. Check listing eligibility in Review & publish.</p>
        </div>
        <button type="button" onClick={() => setShowVenueVerification(true)} className="text-[11px] font-bold text-accent hover:underline shrink-0">View</button>
      </div>
    ) : festivalVerificationForMode ? (
      <div className="flex items-center gap-3 p-3 rounded-lg border border-amber-400/30 bg-amber-400/5">
        <div className="w-8 h-8 rounded-lg bg-amber-400/15 text-amber-500 flex items-center justify-center shrink-0">
          <svg className="w-4 h-4 animate-pulse" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-black text-amber-600 dark:text-amber-400">In Progress</p>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">Uploaded — our team will review your documents within 1–2 business days.</p>
        </div>
        <button type="button" onClick={() => setShowVenueVerification(true)} className="text-[11px] font-bold text-accent hover:underline shrink-0">Edit</button>
      </div>
    ) : (
      <button type="button" onClick={() => setShowVenueVerification(true)}
        className="mf-primary">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
        Upload Verification Details
      </button>
    );

  const renderSessions = () => (
    <div id="mf-sessions" className="space-y-3">
                <h4 className="mf-label">Screening sessions</h4>
                {datesRestricted && <EventScheduleLockNotice dateRemaining={dateChangesRemaining} datesLocked={datesLocked} timeRemaining={timeChangesRemaining} timesLocked={timesLocked}/>}
                {eventDates.map((ed,idx)=>{
                  const existingSession=datesRestricted && idx<savedEventDatesCount;
                  const venue=venues.find(v=>v.assignedDateIds.includes(ed.id));
                  return <div key={ed.id} className="mf-session" id={"mf-session-"+idx}>
                    <div className="mf-row"><strong>{eventMode==="physical"?venue?.name||"Venue":"Screening"} · {idx+1}</strong>
                      <button type="button" className="mf-link" onClick={()=>duplicateSession(ed)}>Duplicate session</button>
                      {!existingSession && eventDates.length>1 && (eventMode!=="physical" || (venue?.assignedDateIds.length??0)>1) && <button type="button" className="mf-error" onClick={()=>removeSession(ed.id)}>Remove session</button>}
                    </div>
                    <div className="mf-grid">
                      <label>Session name<input className={inp} value={ed.title} onChange={e=>updateEventDate(ed.id,"title",e.target.value)} placeholder="Opening screening"/></label>
                      <label>Time zone *<select className={inp} value={ed.timezone??timezone} disabled={existingSession} onChange={e=>updateEventDate(ed.id,"timezone",e.target.value)}>{timezoneOptions(ed.timezone??timezone).map(t=><option key={t}>{t}</option>)}</select></label>
                      {(["date","endDate","timingFrom","timingTo"] as const).map((field,i)=>
                        <label key={field}>{["Start date","End date","Start time","End time"][i]} *
                          <input className={inp} type={i<2?"date":"time"} required disabled={existingSession && (i<2?datesLocked:timesLocked)}
                            value={ed[field] || (field==="endDate"?ed.date:"")} onChange={e=>updateEventDate(ed.id,field,e.target.value)}/>
                        </label>)}
                    </div>
                  </div>;
                })}
                {eventMode==="physical"?venues.map((v,i)=><button key={v.id} type="button" className="mf-secondary mr-2" onClick={()=>addSessionToVenue(v.id)}>+ Add session · {v.name||"Venue "+(i+1)}</button>):
                  <button type="button" className="mf-secondary" onClick={addEventDate}>+ Add session</button>}
              </div>
  );
  const selectStreamingMethod = (method: "builtin" | Provider) => {
    if (method === "builtin") {
      setStreamingPlatform("builtin");
      return;
    }
    setStreamingPlatform("external");
    setExternalStreamLinks(prev => {
      if (prev.length === 0) {
        return [{ id: Date.now(), provider: method, url: "", kind: method === "Zoom" || method === "Google Meet" ? "live" : "recorded", assignedDateIds: [] }];
      }
      return prev.map((l, idx) => idx === 0 ? {
        ...l,
        provider: method,
        kind: method === "Zoom" || method === "Google Meet" ? "live" : l.kind,
      } : l);
    });
  };
  const activeExternalProvider: Provider = externalStreamLinks[0]?.provider ?? "YouTube";
  const renderStreamingSetup = (compact = false) => (
    <div className="space-y-4" id={compact?undefined:"mf-stream"}>
      <div>
        <p className="mf-label mb-2">Streaming method *</p>
        <div className="mf-provider-grid" role="group" aria-label="Streaming method">
          <button
            type="button"
            className="mf-provider-btn"
            aria-pressed={streamingPlatform === "builtin"}
            onClick={() => selectStreamingMethod("builtin")}
          >
            <span>Bunny Stream</span>
            <small>{videoConfigured ? "Direct video upload" : "Setup keys missing"}</small>
          </button>
          {providers.map((p) => (
            <button
              key={p}
              type="button"
              className="mf-provider-btn"
              aria-pressed={streamingPlatform === "external" && activeExternalProvider === p}
              onClick={() => selectStreamingMethod(p)}
            >
              <span>{p}</span>
              <small>{p === "YouTube" || p === "Vimeo" ? "Embed preview" : p === "Zoom" || p === "Google Meet" ? "Meeting link" : "HTTPS link"}</small>
            </button>
          ))}
        </div>
      </div>
      {streamingPlatform==="builtin" ? <div className="mf-session">
        <p>{!videoConfigured?"Bunny Stream is currently unavailable because server hosting keys (BUNNY_STREAM_*) have not been configured yet. You can choose YouTube, Vimeo, Zoom, Google Meet, or an External link above while hosting is being set up.":streamingPlan?
          (STREAMING_PLANS[streamingPlan.planId]?.name??"Custom")+" plan · "+streamingPlan.storageGB+" GB":"Direct upload requires an active streaming plan."}</p>
        {videoConfigured && <button type="button" className="mf-link" onClick={()=>setBuyPlanOpen(true)}>{streamingPlan?"Change plan":"View plans"}</button>}
        {videoConfigured && streamingPlan && !compact && <button type="button" className="mf-secondary" disabled={saving} onClick={async()=>{
          if (await ensureDraft()) onNavigate?.("online-screening");
        }}>Save & open playlist uploads ↗</button>}
      </div>:<>
        <p className="mf-hint">Access is limited to confirmed bookings where enabled. Use a provider invitation for private meetings. No link appears on the public page.</p>
        {externalStreamLinks.map((link,idx)=><section key={link.id} className="mf-session">
          <div className="mf-row"><strong>Link {idx+1}</strong>
            {externalStreamLinks.length>1 && <button type="button" className="mf-error" onClick={()=>removeExternalStreamLink(link.id)}>Remove link</button>}
          </div>
          <StreamFields input={inp} index={idx} link={link} update={patch=>setExternalStreamLinks(p=>p.map(l=>l.id===link.id?{...l,...patch}:l))}/>
          <p className="mf-hint">Leave unassigned for all sessions, or select specific screenings.</p>
          <div className="mf-row">
            {eventDates.map((ed,i)=><button key={ed.id} type="button" className="mf-secondary" aria-pressed={link.assignedDateIds.includes(ed.id)} onClick={()=>toggleExternalStreamLinkDate(link.id,ed.id)}>{ed.title || "Session "+(i+1)} {ed.date} {ed.timingFrom}</button>)}
          </div>
        </section>)}
        {externalStreamLinks.length<20 && <button type="button" className="mf-secondary" onClick={addExternalStreamLink}>+ Add streaming link</button>}
      </>}
    </div>
  );

  if (loading) {
    return (
      <div className="glass rounded-lg p-6">
        <SkeletonList rows={4} />
      </div>
    );
  }

  return (
    <div className="mf-wizard" data-step={tab}>
      <div className="glass rounded-2xl p-4 sm:p-6">
        <div className="mf-row mf-top">
          <div>
            <div className="mf-row"><h2 className="text-xl font-bold">Manage Festivals</h2><span className="mf-badge">{status}</span></div>
            <p className="mf-hint" aria-live="polite">{saving?"Saving festival…":saved?"Changes saved":draft.status==="saving"?"Saving draft…":draft.status==="dirty"?"Unsaved changes":draft.status==="saved"?"Private draft saved":resumed?"Resumed your saved draft":publicNow?"Draft edits stay private until you save changes.":"Your work is saved automatically."}</p>
          </div>
          <button type="button" className="mf-secondary" disabled={!canManageFestival||saving||draft.status==="saving"} onClick={()=>void draft.saveDraft()}><Save size={15}/>Save as draft</button>
        </div>
        {draft.error && <div role="alert" className="mf-error">{draft.error} <button type="button" className="mf-link" onClick={()=>void draft.saveDraft()}>Retry</button> · <button type="button" className="mf-link" onClick={()=>window.location.reload()}>Reload</button></div>}

        {!canManageFestival && (
          <div role="status" className="mb-6 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 px-4 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
            Read-only view for team members — only the festival owner can save changes or archive editions.
          </div>
        )}

        {saveError && (
          <div role="alert" className="mb-6 flex items-start gap-2.5 text-xs text-red-600 dark:text-red-400 bg-red-500/5 border border-red-500/20 rounded-lg px-3.5 py-3">
            <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            <span>
              {saveError}
              {(saveErrorCode === "DATE_CHANGE_LIMIT_REACHED" || saveErrorCode === "DATE_DECREASE_NOT_ALLOWED" || saveErrorCode === "TIME_CHANGE_LIMIT_REACHED" || saveErrorCode === "TIME_DECREASE_NOT_ALLOWED") && (
                <>
                  {" "}
                  Contact <a href="mailto:support@boxofficezone.com" className="font-bold underline">support@boxofficezone.com</a>.
                </>
              )}
            </span>
          </div>
        )}

        <div className="mf-progress">
          <div className="mf-row">
            <span>{publicNow?"Listing details":"Setup progress"} · {progress}%</span>
            <span>Step {activeStepIndex+1} of 8</span>
          </div>
          <progress aria-label="Applicable setup sections complete" value={done} max={applicable.length}/>
        </div>
        <div className="mf-layout">
          <nav aria-label="Festival setup" className="mf-steps">
            {festivalSteps.map(([id,label],index)=>{
              const hasIssue = issues.some(issue => issue.step === id);
              const isOptionalEmpty = id === "submission-form" && questions.length === 0 && !hasIssue;
              const complete = id === "publish" ? (isPublished && issues.length === 0) : completed.has(id);
              return <button type="button" key={id} onClick={()=>goToStep(index)} aria-current={tab===id?"step":undefined}>
                <span className={complete?"mf-done":hasIssue?"mf-step-warn":""}>{complete?<Check size={16} aria-label="Complete"/>:index+1}</span>
                <div className="mf-step-text">
                  <span className="truncate">{label}</span>
                  {isOptionalEmpty && <small className="mf-step-opt">Optional</small>}
                </div>
              </button>;
            })}
          </nav>
          <div className="min-w-0">
            <div className="mf-heading" ref={tabsBarRef} tabIndex={-1}>
              <select aria-label="Go to setup step" value={tab} onChange={e=>goToStep(e.target.selectedIndex)} className={inp}>
                {festivalSteps.map(([id,label],i)=><option key={id} value={id}>{i+1}. {label}</option>)}
              </select>
              <h3>{festivalSteps[activeStepIndex][1]}</h3>
              <p className="mf-hint">{festivalSteps[activeStepIndex][2]}</p>
            </div>
            {(showErrors || tab==="publish") && issues.length>0 && <div className="mf-list" aria-live="polite">
              {tab==="publish" && <strong>{publicNow?"Details to review":"Incomplete setup"}</strong>}
              {issues.filter(i=>tab==="publish"||i.step===tab).map((i,n)=><button key={n} type="button" className="mf-link" onClick={()=>showIssue(i)}>{i.message} ↗</button>)}
            </div>}
            <fieldset className="min-w-0" disabled={!canManageFestival || saving}>
            {/* ── Festival Details ── */}
            {tab === "details" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="mf-name" className={lbl}>Event Name *</label>
                    <input id="mf-name" required type="text" value={festivalName} onChange={e => setFestivalName(e.target.value)} className={inp} placeholder="e.g. Berlin International Film Festival" />
                  </div>
                  <div>
                    <label htmlFor="mf-edition" className={lbl}>Edition / years running</label>
                    <input id="mf-edition" type="number" value={eventYearRunning} onChange={e => setEventYearRunning(e.target.value)} className={inp} placeholder="e.g. 25 (for 25th edition)" min={1} />
                  </div>
                </div>

                <EventSubTypesPicker eventSubTypes={eventSubTypes} onToggle={toggleSubType} limit={eventTypeLimit} eventTypes={eventTypeOptions.length?eventTypeOptions.map(o=>o.name):festivalFilters.EVENT_TYPES.filter(t=>t!=="All")}/>
                {subTypePrompt && <p role="status" className="mf-hint">Your plan allows three types. Deselect one before adding {subTypePrompt}.</p>}
                <label className="mf-label block">Short description <span title="Shown below your event title" className="mf-hint">· {shortDescription.length}/280</span>
                  <textarea maxLength={280} value={shortDescription} rows={2} onChange={e=>setShortDescription(e.target.value)} className={inp} placeholder="What makes this edition special?"/>
                </label>
                <label className="mf-label block">Full description *
                  <textarea id="mf-about" required rows={4} value={about} onChange={e=>setAbout(e.target.value)} className={inp} placeholder="Describe the programme and who should take part."/>
                </label>
                <details className="mf-more"><summary>Accreditation, festival history & awards</summary>
                  <div className="space-y-6">
                {/* Event Accreditation */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className={lbl + " mb-0"}>Event Accreditation</label>
                    <div className="flex items-center gap-2">
                      {accreditations.length > 0 && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-primary/10 text-accent">{accreditations.length} selected</span>
                      )}
                      <button type="button" onClick={() => { setShowAddCustomAccreditation(true); setEditCustomAccreditationId(null); setNewCustomAccreditation({ title: "", subtitle: "", logo: null }); }}
                        className="px-3 py-1.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/10 text-xs font-bold text-accent flex items-center gap-1.5 transition-all">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                        Add Custom
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-4">Select any official accreditations your festival holds. Verification of past work will be required.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {accreditationCatalog.length === 0 && (
                      <p className="text-xs text-slate-400 py-2 sm:col-span-2">No accreditation types configured yet.</p>
                    )}
                    {accreditationCatalog.map(a => {
                      const checked = accreditations.includes(a.slug);
                      const gradient = `linear-gradient(to bottom right, ${a.accentColorFrom}, ${a.accentColorTo})`;
                      return (
                        <button key={a.id} type="button"
                          onClick={() => setAccreditations(p => checked ? p.filter(x => x !== a.slug) : [...p, a.slug])}
                          className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl border-2 text-left transition-all overflow-hidden group cursor-pointer ${checked ? "" : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-slate-50/30 dark:bg-slate-900/20"}`}
                          style={checked ? { borderColor: `${a.accentColorFrom}99`, backgroundColor: `${a.accentColorFrom}14` } : undefined}
                        >
                          {/* Gradient accent bar */}
                          <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-xl transition-opacity" style={{ background: gradient, opacity: checked ? 1 : 0 }} />
                          {/* Icon bubble */}
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all overflow-hidden ${checked ? "text-white shadow-lg" : "bg-slate-100 dark:bg-slate-800 text-slate-400"}`}
                            style={checked ? { background: gradient } : undefined}
                          >
                            {a.logo ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={a.logo} alt={a.name} className="w-full h-full object-cover" />
                            ) : (
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 2l2 7h7l-5.5 4 2 7L12 17l-5.5 3 2-7L3 9h7l2-7z" /></svg>
                            )}
                          </div>
                          {/* Text */}
                          <div className="flex-1 min-w-0">
                            <p className={`text-xs font-black leading-tight ${checked ? "text-slate-900 dark:text-white" : "text-slate-600 dark:text-slate-400"}`}>{a.name}</p>
                            {a.subtitle && <p className="text-[10px] text-slate-400 mt-0.5">{a.subtitle}</p>}
                          </div>
                          {/* Check indicator */}
                          <div
                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${checked ? "border-transparent" : "border-slate-300 dark:border-slate-600"}`}
                            style={checked ? { background: gradient } : undefined}
                          >
                            {checked && <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Add / Edit custom accreditation form */}
                  {showAddCustomAccreditation && (
                    <div className="mt-3 p-4 rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="relative shrink-0">
                          <label className="relative w-12 h-12 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center overflow-hidden cursor-pointer hover:border-primary/60 transition-all bg-white dark:bg-slate-900 block">
                            {newCustomAccreditation.logo ? (
                              <img src={newCustomAccreditation.logo} alt="logo" className="w-full h-full object-cover" />
                            ) : (
                              <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M4 8h16M4 4h16a1 1 0 011 1v14a1 1 0 01-1 1H4a1 1 0 01-1-1V5a1 1 0 011-1z" /></svg>
                            )}
                            <input type="file" accept="image/*" className="hidden" title={imageSpecHint(IMAGE_SPECS.logo)} onChange={e => {
                              const f = e.target.files?.[0]; if (!f) return;
                              e.target.value = "";
                              const sizeError = checkImageFile(f, IMAGE_SPECS.logo);
                              if (sizeError) { alert(sizeError); return; }
                              const r = new FileReader();
                              r.onload = ev => setNewCustomAccreditation(p => ({ ...p, logo: ev.target?.result as string }));
                              r.readAsDataURL(f);
                            }} />
                          </label>
                          {newCustomAccreditation.logo && (
                            <button type="button" onClick={() => setNewCustomAccreditation(p => ({ ...p, logo: null }))}
                              title="Remove image"
                              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#e22635] text-white flex items-center justify-center shadow-md hover:bg-[#c41e2a] transition-all">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                          )}
                        </div>
                        <div className="flex-1 space-y-2">
                          <input type="text" placeholder="Title (e.g. Palme d'Or Qualifying)" value={newCustomAccreditation.title} onChange={e => setNewCustomAccreditation(p => ({ ...p, title: e.target.value }))} className={inp} />
                          <input type="text" placeholder="Subtitle (e.g. Qualifying Festival)" value={newCustomAccreditation.subtitle} onChange={e => setNewCustomAccreditation(p => ({ ...p, subtitle: e.target.value }))} className={inp} />
                        </div>
                      </div>
                      <ImageSpecHint spec={IMAGE_SPECS.logo} className="text-[10px] text-slate-400" />
                      <div className="flex gap-2">
                        <button type="button" onClick={() => {
                          if (!newCustomAccreditation.title.trim()) return;
                          if (editCustomAccreditationId) {
                            setCustomAccreditations(p => p.map(c => c.id === editCustomAccreditationId ? { ...c, ...newCustomAccreditation } : c));
                            setEditCustomAccreditationId(null);
                          } else {
                            const id = `custom-${Date.now()}`;
                            setCustomAccreditations(p => [...p, { id, ...newCustomAccreditation }]);
                            setAccreditations(p => [...p, id]);
                          }
                          setNewCustomAccreditation({ title: "", subtitle: "", logo: null }); setShowAddCustomAccreditation(false);
                        }} className="px-4 py-1.5 rounded-lg bg-primary text-white text-xs font-black">{editCustomAccreditationId ? "Save" : "Add"}</button>
                        <button type="button" onClick={() => { setShowAddCustomAccreditation(false); setEditCustomAccreditationId(null); setNewCustomAccreditation({ title: "", subtitle: "", logo: null }); }} className="px-4 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-500">Cancel</button>
                      </div>
                    </div>
                  )}

                  {/* Custom accreditations */}
                  {customAccreditations.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                      {customAccreditations.map(c => {
                        const checked = accreditations.includes(c.id);
                        return (
                          <div key={c.id}
                            className={`relative flex items-center gap-2 sm:gap-3 px-3 py-2.5 rounded-xl border-2 text-left transition-all overflow-hidden cursor-pointer ${checked ? "border-primary/60 bg-primary/8" : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-slate-50/30 dark:bg-slate-900/20"}`}
                            onClick={() => setAccreditations(p => checked ? p.filter(x => x !== c.id) : [...p, c.id])}>
                            <div className={`absolute left-0 top-0 bottom-0 w-1 rounded-l-xl bg-gradient-to-b from-primary to-primary-dark transition-opacity ${checked ? "opacity-100" : "opacity-0"}`} />
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all overflow-hidden ${checked ? "bg-gradient-to-br from-primary to-primary-dark text-white shadow-lg" : "bg-slate-100 dark:bg-slate-800 text-slate-400"}`}>
                              {c.logo ? (
                                <img src={c.logo} alt={c.title} className="w-full h-full object-cover" />
                              ) : (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 2l2 7h7l-5.5 4 2 7L12 17l-5.5 3 2-7L3 9h7l2-7z" /></svg>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-xs font-black leading-tight truncate ${checked ? "text-slate-900 dark:text-white" : "text-slate-600 dark:text-slate-400"}`}>{c.title}</p>
                              {c.subtitle && <p className="text-[10px] text-slate-400 mt-0.5 truncate">{c.subtitle}</p>}
                            </div>
                            {/* Action buttons — always visible, sized for easy tapping on touch devices */}
                            <div className="flex items-center gap-1 shrink-0">
                              <button type="button" onClick={e => { e.stopPropagation(); setEditCustomAccreditationId(c.id); setNewCustomAccreditation({ title: c.title, subtitle: c.subtitle, logo: c.logo }); setShowAddCustomAccreditation(true); }}
                                className="p-2 rounded-lg bg-white/60 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-accent hover:border-primary/40 hover:bg-primary/8 transition-all">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                              </button>
                              <button type="button" onClick={e => { e.stopPropagation(); setCustomAccreditations(p => p.filter(x => x.id !== c.id)); setAccreditations(p => p.filter(x => x !== c.id)); }}
                                className="p-2 rounded-lg bg-white/60 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-[#e22635] hover:border-[#e22635]/40 hover:bg-[#e22635]/8 transition-all">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                              </button>
                              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ml-2 ${checked ? "bg-gradient-to-br from-primary to-primary-dark border-transparent" : "border-slate-300 dark:border-slate-600"}`}>
                                {checked && <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Upload verification proof, once at least one accreditation is selected */}
                  {accreditations.length > 0 && (
                    <div className="mt-4">
                      {verificationSubmitted && accreditationVerificationStatus === "rejected" ? (
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#e22635]/10 border border-[#e22635]/30 text-[11px] font-bold text-[#e22635]">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                            Rejected{accreditationVerificationReviewNote ? `: ${accreditationVerificationReviewNote}` : ""}
                          </span>
                          <button type="button" onClick={() => setShowVerificationModal(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#e22635] text-white text-[11px] font-bold hover:bg-[#c41e2a] transition-all">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                            Edit &amp; Resubmit
                          </button>
                        </div>
                      ) : verificationSubmitted && accreditationVerificationStatus === "approved" ? (
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1cac78]/10 border border-[#1cac78]/30 text-[11px] font-bold text-[#1cac78]">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                            Verified
                          </span>
                          <button type="button" onClick={() => setShowVerificationModal(true)} className="text-[11px] font-bold text-accent hover:underline shrink-0">View</button>
                        </div>
                      ) : verificationSubmitted ? (
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-400/10 border border-amber-400/30 text-[11px] font-bold text-amber-600 dark:text-amber-400">
                            <svg className="w-3.5 h-3.5 animate-pulse" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                            In Progress
                          </span>
                          <button type="button" onClick={() => setShowVerificationModal(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#e22635] text-white text-[11px] font-bold hover:bg-[#c41e2a] transition-all">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                            Edit &amp; Resubmit
                          </button>
                        </div>
                      ) : (
                        <button type="button" onClick={() => setShowVerificationModal(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#e22635] text-white text-[11px] font-bold hover:bg-[#c41e2a] transition-all">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                          Upload Verification Details
                        </button>
                      )}
                      <p className="text-[11px] text-slate-400 mt-1.5">Proof of past work and official documentation required before your accreditation(s) can be approved.</p>
                    </div>
                  )}

                  {/* Verification details modal */}
                  {showVerificationModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
                      <div className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto bg-white dark:bg-[#0a0a0a] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center shrink-0">
                            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5-5m0 0l5 5m-5-5v12" /></svg>
                          </div>
                          <div className="flex-1">
                            <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">{verificationSubmitted ? "Edit Verification Details" : "Upload Verification Details"}</h3>
                            <p className="text-[11px] text-slate-400 mt-0.5">Proof of eligibility required before approval</p>
                          </div>
                          <button onClick={() => setShowVerificationModal(false)} className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all shrink-0">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                          </button>
                        </div>

                        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">Add the name of each past work or credential and its supporting document. Our team will review these to approve your accreditation(s). You can add up to {accreditations.length} (one per selected accreditation) — at least one name is required.</p>

                        <div className="space-y-3">
                          {verificationDetails.map((v, idx) => (
                            <div key={v.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Entry #{idx + 1}</span>
                                {verificationDetails.length > 1 && (
                                  <button type="button" onClick={() => removeVerificationDetail(v.id)} className="p-1 text-slate-400 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded transition-all">
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                                  </button>
                                )}
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-400 mb-1">Name of Past Work / Credential <span className="text-[#e22635]">*</span></label>
                                <input type="text" value={v.name} onChange={e => updateVerificationDetail(v.id, "name", e.target.value)} className={inp} placeholder="e.g. 2025 Cannes Film Festival Official Selection" />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-400 mb-1">Supporting Document</label>
                                <div className="relative mb-1.5">
                                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                                  <input
                                    type={v.documentUrl.startsWith("data:") ? "text" : "url"}
                                    readOnly={v.documentUrl.startsWith("data:")}
                                    placeholder="Paste document URL (https://...)"
                                    value={v.documentUrl.startsWith("data:") ? v.documentFilename : v.documentUrl}
                                    onChange={e => updateVerificationDetail(v.id, "documentUrl", e.target.value)}
                                    className={inp + " pl-9" + (v.documentUrl.startsWith("data:") ? " cursor-default" : "")}
                                  />
                                </div>
                                <label className="block cursor-pointer">
                                  <div className="border border-dashed border-slate-200 dark:border-slate-700 rounded-lg py-1.5 text-center hover:border-primary/50 hover:bg-primary/2 transition-all">
                                    <p className="text-[11px] font-bold text-slate-500">Or upload document</p>
                                  </div>
                                  <input type="file" className="hidden" onChange={e => {
                                    const f = e.target.files?.[0];
                                    if (!f) return;
                                    updateVerificationDetail(v.id, "documentFilename", f.name);
                                    const r = new FileReader();
                                    r.onload = ev => updateVerificationDetail(v.id, "documentUrl", ev.target?.result as string);
                                    r.readAsDataURL(f);
                                  }} />
                                </label>
                              </div>
                            </div>
                          ))}
                        </div>

                        {verificationDetails.length < accreditations.length && (
                          <button type="button" onClick={addVerificationDetail}
                            className="w-full px-3 py-2 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/10 text-xs font-bold text-accent flex items-center justify-center gap-1.5 transition-all">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                            Add Another
                          </button>
                        )}

                        {accreditationSubmitError && <p className="text-[11px] text-[#e22635]">{accreditationSubmitError}</p>}

                        <div className="flex gap-2 pt-1 border-t border-slate-100 dark:border-slate-800/60 mt-2">
                          <button type="button" disabled={!verificationDetails.some(v => v.name.trim()) || accreditationSubmitBusy}
                            onClick={submitAccreditationVerification}
                            className="flex-1 px-4 py-2.5 rounded-lg bg-[#e22635] text-white text-xs font-black hover:bg-[#c41e2a] transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                            {accreditationSubmitBusy ? "Submitting…" : verificationSubmitted ? "Resubmit for Review" : "Submit for Review"}
                          </button>
                          <button type="button" onClick={() => setShowVerificationModal(false)} className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-500">
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Event Prospective */}
                <div>
                  <label className={lbl}>Event Prospective</label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {([
                      { key: "attendance", label: "Audience Attendance" },
                      { key: "submissions", label: "Estimated Submissions" },
                      { key: "projectsSelected", label: "Projects Selected" },
                      { key: "awardsPresented", label: "Awards Presented" },
                      { key: "prizeAmount", label: "Prize Amount" },
                      { key: "venues", label: "Number of Venues" },
                    ] as const).map(({ key, label }) => (
                      <div key={key}>
                        <label className="block text-[10px] font-bold text-slate-400 mb-1">{label}</label>
                        {key === "prizeAmount" ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-500 shrink-0">{currencySymbol}</span>
                            <input type="text" inputMode="decimal" value={prospective.prizeAmount} onChange={e => setProspective(p => ({ ...p, prizeAmount: e.target.value.replace(/[^\d.,]/g, "") }))} className={inp} placeholder="e.g. 50,000" />
                          </div>
                        ) : key === "venues" ? (
                          <input type="text" inputMode="numeric" value={prospective.venues} onChange={e => setProspective(p => ({ ...p, venues: e.target.value.replace(/\D/g, "") }))} className={inp} placeholder="e.g. 3" />
                        ) : (
                          <input type="text" value={prospective[key]} onChange={e => setProspective(p => ({ ...p, [key]: e.target.value }))} className={inp} placeholder="e.g. 5,000" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Awards & Prizes */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className={lbl + " mb-0"}>Awards & Prizes</label>
                    <button type="button" onClick={() => { setShowAddAward(true); setEditAwardId(null); setNewAward({ title: "", description: "" }); }} className="px-3 py-1.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/10 text-xs font-bold text-accent flex items-center gap-1.5 transition-all">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                      Add Award &amp; Prize
                    </button>
                  </div>

                  {/* Section description */}
                  <textarea rows={2} value={awardsDesc} onChange={e => setAwardsDesc(e.target.value)} className={inp + " resize-none"} placeholder="Section description shown on your festival page (e.g. Celebrating excellence in filmmaking...)" />

                  {/* Award Icon / Logo */}
                  <div>
                    <label className={lbl}>Award Icon / Logo <span className="font-normal text-slate-400">(applies to all prize cards)</span></label>
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-lg bg-amber-500/10 border-2 border-dashed border-amber-400/30 flex items-center justify-center overflow-hidden shrink-0">
                        {awardsLogo ? <img src={awardsLogo} alt="Award icon" className="w-full h-full object-cover" /> : <svg className="w-6 h-6 text-amber-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="8" r="6" /><path strokeLinecap="round" strokeLinejoin="round" d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" /></svg>}
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="cursor-pointer">
                          <div className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:border-amber-400/40 transition-all">{awardsLogo ? "Change Icon" : "Upload Icon"}</div>
                          <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (!f) return; e.target.value = ""; const sizeError = checkImageFile(f, IMAGE_SPECS.icon); if (sizeError) { alert(sizeError); return; } const r = new FileReader(); r.onload = ev => setAwardsLogo(ev.target?.result as string); r.readAsDataURL(f); }} />
                        </label>
                        {awardsLogo && <button type="button" onClick={() => setAwardsLogo(null)} className="px-3 py-2 rounded-lg border border-[#e22635]/20 text-xs font-bold text-[#e22635] hover:bg-[#e22635]/5 transition-all">Remove</button>}
                      </div>
                    </div>
                    <ImageSpecHint spec={IMAGE_SPECS.icon} className="text-[10px] text-slate-400 mt-1.5" />
                  </div>


                  {/* Add / Edit inline form */}
                  {showAddAward && (
                    <div className="p-4 rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 space-y-3">
                      <input type="text" placeholder="Award title (e.g. Best Feature Film)" value={newAward.title} onChange={e => setNewAward(p => ({ ...p, title: e.target.value }))} maxLength={275} className={inp} />
                      <textarea rows={2} placeholder="Description (e.g. Grand Jury prize for the best overall feature. Includes $5,000 cash prize.)" value={newAward.description} onChange={e => setNewAward(p => ({ ...p, description: e.target.value }))} className={inp + " resize-none"} />
                      <div className="flex gap-2">
                        <button type="button" onClick={() => {
                          if (!newAward.title.trim()) return;
                          if (editAwardId) {
                            setAwards(p => p.map(a => a.id === editAwardId ? { ...a, ...newAward } : a));
                            setEditAwardId(null);
                          } else {
                            setAwards(p => [...p, { id: Date.now().toString(), ...newAward }]);
                          }
                          setNewAward({ title: "", description: "" }); setShowAddAward(false);
                        }} className="px-4 py-1.5 rounded-lg bg-primary text-white text-xs font-black">{editAwardId ? "Save" : "Add"}</button>
                        <button type="button" onClick={() => { setShowAddAward(false); setEditAwardId(null); setNewAward({ title: "", description: "" }); }} className="px-4 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-500">Cancel</button>
                      </div>
                    </div>
                  )}

                  {awards.length === 0 ? (
                    <div className="text-center py-8 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                      <p className="text-xs text-slate-400">No awards added yet. Click &quot;Add Award &amp; Prize&quot; to get started.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {awards.map((a, idx) => (
                        <div
                          key={a.id}
                          draggable
                          onDragStart={() => setDraggedAwardIndex(idx)}
                          onDragOver={e => e.preventDefault()}
                          onDrop={() => handleAwardDrop(idx)}
                          onDragEnd={() => setDraggedAwardIndex(null)}
                          className={`glass relative flex items-center gap-3 px-4 py-3 rounded-lg border transition-all duration-300 cursor-grab active:cursor-grabbing ${draggedAwardIndex === idx ? "opacity-40 border-dashed border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700/60 hover:shadow-lg"}`}
                        >
                          <svg className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0 select-none" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" /></svg>
                          <div className="w-10 h-10 rounded-lg flex items-center justify-center text-amber-500 bg-gradient-to-br from-amber-500/15 to-amber-600/5 border border-amber-500/20 shrink-0 overflow-hidden">
                            {awardsLogo ? (
                              <img src={awardsLogo} alt="award" className="w-full h-full object-cover rounded-lg" />
                            ) : (
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="8" r="6" /><path strokeLinecap="round" strokeLinejoin="round" d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" /></svg>
                            )}
                          </div>
                          <div className="flex-1 min-w-0 pr-28">
                            <p className="text-sm font-bold text-slate-900 dark:text-white leading-tight">{a.title}</p>
                            {a.description && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">{a.description}</p>}
                          </div>
                          {/* Action buttons */}
                          <div className="absolute top-2 right-2 flex items-center gap-1">
                            <button type="button" onClick={() => duplicateAward(a.id)} title="Duplicate"
                              className="px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:border-primary/50 hover:text-accent transition-all">
                              Duplicate
                            </button>
                            <button type="button" onClick={() => { setEditAwardId(a.id); setNewAward({ title: a.title, description: a.description }); setShowAddAward(true); }} title="Edit" className="p-1 text-slate-400 hover:text-accent hover:bg-primary/8 rounded transition-all">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                            </button>
                            <button type="button" onClick={() => setAwards(p => p.filter(x => x.id !== a.id))} title="Delete" className="p-1 text-slate-400 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded transition-all">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                  </div>
                </details>
              </div>
            )}
            {(tab==="format" || (tab==="setup" && !formatChosen)) && <div id="mf-format">
              <div className="mf-grid">
                {(["physical","online"] as const).map(mode=>{
                  const isLocked = editionPublished && eventMode !== mode;
                  const isSelected = formatChosen && mode === eventMode;
                  return <button key={mode} className={`mf-format${isLocked ? " mf-format-locked" : ""}`} type="button"
                    aria-pressed={isSelected} disabled={isLocked} onClick={()=>switchMode(mode)}>
                    {mode==="physical"?<Building2 size={28}/>:<Globe2 size={28}/>}
                    <strong>{mode==="physical"?"Physical Event":"Online Event"}</strong>
                    <span>{mode==="physical"?"Welcome an in-person audience at one or more venues.":"Screen films or host sessions online."}</span>
                    {isSelected && <Check className="mf-mark" size={20}/>}
                    {isLocked && <span className="mf-format-lock-pill"><LockKeyhole size={11}/>Locked</span>}
                  </button>;
                })}
              </div>
              {eventMode==="manage_only" && <p className="mf-hint mt-3">Current format · Manage only (legacy)</p>}
              {editionPublished?<div className="mf-session mt-4 flex items-start gap-2.5"><LockKeyhole size={16} className="shrink-0 mt-0.5 text-amber-500"/><div><p className="font-bold text-slate-900 dark:text-white">Format locked for this published edition</p><p className="mf-hint">Because this edition has already been published, switching between Physical and Online is locked to protect existing bookings, submissions, and verification. Contact support if it needs to change. <button type="button" className="mf-link" onClick={()=>onNavigate?.("support")}>Open support ↗</button></p></div></div>:
                <p className="mf-hint mt-4">{formatChosen ? <>Selected: <strong>{eventMode === "physical" ? "Physical Event" : "Online Event"}</strong>. You can switch until first publication — click <strong>Save &amp; continue</strong> to configure {eventMode === "physical" ? "venues" : "streaming"}.</> : "Choose one format for this edition. You can switch until you publish. Only the active setup is published."}</p>}
            </div>}
            {tab==="setup" && formatChosen && <div className="space-y-5">
              {eventMode==="physical" && <div id="mf-venues" className="space-y-4">
                  <div className="mf-row">
                    <h4 className="mf-label">Venue details</h4>
                    <button type="button" className="mf-secondary" onClick={addVenue}>+ Add venue</button>
                  </div>
                  {venues.map((venue,idx)=>{
                    const locked=datesRestricted && eventDates.slice(0,savedEventDatesCount).some(d=>venue.assignedDateIds.includes(d.id));
                    return <section className="mf-session" key={venue.id}>
                      <div className="mf-row"><strong>Venue {idx+1}</strong>
                        <button className="mf-link" type="button" onClick={()=>duplicateVenue(venue.id)}>Copy venue & sessions</button>
                        {venues.length>1 && !locked && <button type="button" className="mf-error" onClick={()=>removeVenue(venue.id)}>Remove venue</button>}
                      </div>
                      <div className="mf-grid">
                        {(["name","address","country","region","city","postalCode","capacity","mapUrl"] as const).map((key,i)=>
                          <label key={key}>{["Venue name *","Full street address *","Country","State / region","City","Postal code","Seating capacity","Location URL"][i]}
                            <input type={key==="capacity"?"number":key==="mapUrl"?"url":"text"} min={key==="capacity"?1:undefined}
                              id={"mf-"+(key==="capacity"?"capacity-"+idx:key==="mapUrl"?"map-"+idx:"venue-"+idx+"-"+key)}
                              required={i<2} className={inp} value={venue[key]??""} onChange={e=>updateVenue(venue.id,key,e.target.value)}/>
                          </label>)}
                      </div>
                      {(venue.address || venue.mapUrl) && <details><summary>Preview map</summary><VenueMapPreview venue={venue}/></details>}
                    </section>;
                  })}
                </div>}
              {eventMode==="online" && <>
                <h4 className="mf-label">Online event setup</h4>
                {renderStreamingSetup()}
                <label className="flex gap-2 items-center text-xs"><input id="mf-agreement" type="checkbox" checked={onlineAgreed} onChange={e=>setOnlineAgreed(e.target.checked)}/>I understand this is a fully online event and no physical venue will be listed. *</label>
              </>}
              {eventMode==="manage_only" && <p>No venue or screening required for legacy Manage Only events.</p>}
              {eventMode!=="manage_only" && <div id="mf-verify" className="mf-session">
                <strong>Event verification</strong>
                {!verified && <p className="mf-hint">Keep this festival in Draft or Private until the team approves your {eventMode==="physical"?"venue documents":"screening setup"}.</p>}
                {renderFestivalVerificationStatus()}
              </div>}
              {renderSessions()}
                  {/* Festival Verification Details popup (Physical / Online) */}
                  {showVenueVerification && (() => {
                    const isOnline = currentVerificationMode === "online";
                    const linksValid = venueWebsiteLinks.every(l => !l.trim() || isHttpLink(l));
                    const filledPlatformLinks = externalStreamLinks.filter(l => l.url.trim());
                    const proofReady = isOnline
                      ? streamingPlatform==="builtin" ? !!streamingPlan && videoConfigured : filledPlatformLinks.length>0 && filledPlatformLinks.every(l=>!streamProblem(l))
                      : venueProofDocs.length > 0;
                    const canSubmit = proofReady && !!venueContactInfo.trim() && linksValid && !venueVerificationBusy;
                    return createPortal(
                    <div role="dialog" aria-modal="true" aria-label="Festival verification" className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
                      <div className="relative w-full max-w-lg bg-white dark:bg-[#0a0a0a] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-start justify-between gap-3">
                          <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${isOnline ? "from-primary to-primary-dark" : "from-[#e22635] to-[#a51420]"} flex items-center justify-center shrink-0`}>
                            {isOnline ? (
                              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /><path strokeLinecap="round" strokeLinejoin="round" d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" /></svg>
                            ) : (
                              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" /></svg>
                            )}
                          </div>
                          <div className="flex-1">
                            <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">Festival Verification Details</h3>
                            <p className="text-[11px] text-slate-400 mt-0.5">{isOnline ? "Submit your online screening setup and festival details for review" : "Submit proof of venue and festival details for review"}</p>
                          </div>
                          <button onClick={() => setShowVenueVerification(false)} className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all shrink-0">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                          </button>
                        </div>

                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          To keep BoxOfficeZone trustworthy for creators and audiences, we verify organizers before making festivals publicly visible. Upload the details below to submit for review.{" "}
                          {VERIFICATION_CONFIDENTIALITY_NOTE}
                        </p>

                        {isOnline ? (
                          <div className="space-y-3">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 mb-1">Proof of Online Screening <span className="text-[#e22635]">*</span></label>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">Host on the BoxOfficeZone built-in player, or add your streaming platform&apos;s access link(s) and assign them to your event dates.</p>
                            </div>
                            {renderStreamingSetup(true)}
                          </div>
                        ) : (
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1">Proof of Venue <span className="text-[#e22635]">*</span></label>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-2">Signed contract or official letter on venue letterhead. Up to 5 files.</p>
                          {venueProofDocs.length > 0 && (
                            <div className="space-y-1.5 mb-2">
                              {venueProofDocs.map((d, idx) => (
                                <div key={idx} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <svg className="w-4 h-4 text-accent shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{d.filename}</p>
                                  </div>
                                  <button type="button" onClick={() => setVenueProofDocs(p => p.filter((_, i) => i !== idx))} className="p-1 text-slate-400 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded transition-all shrink-0">
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          {venueProofDocs.length < 5 && (
                            <label className="block cursor-pointer">
                              <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-5 text-center hover:border-primary/50 hover:bg-primary/2 transition-all">
                                <svg className="w-6 h-6 text-slate-300 mx-auto mb-1" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                                <p className="text-xs font-bold text-slate-500">Click to upload document (PDF, DOC, JPEG, PNG, up to 1 MB) — up to {5 - venueProofDocs.length} more</p>
                              </div>
                              <input type="file" multiple accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp" className="hidden" onChange={e => {
                                const files = Array.from(e.target.files ?? []).slice(0, Math.max(0, 5 - venueProofDocs.length));
                                e.target.value = "";
                                files.forEach(file => {
                                  if(file.size>MAX_ATTACHMENT_BYTES){setVenueVerificationError("Choose a document up to 1 MB.");return;}
                                  const r = new FileReader();
                                  r.onerror=()=>setVenueVerificationError("Could not read the file. Choose it again.");
                                  r.onload = ev => setVenueProofDocs(p => p.length >= 5 ? p : [...p, { filename: file.name, dataUrl: ev.target?.result as string }]);
                                  r.readAsDataURL(file);
                                });
                              }} />
                            </label>
                          )}
                        </div>
                        )}

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1">Contact Information for Festival Representative <span className="text-[#e22635]">*</span></label>
                          <input type="text" value={venueContactInfo} onChange={e => setVenueContactInfo(e.target.value)} className={inp} placeholder="Name, phone, and email" />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1">Past Festival History or Portfolio <span className="font-normal">(optional)</span></label>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-2">Up to 5 attachments, each up to 1 MB max.</p>
                          <AttachmentListInput files={venuePastDocs} onChange={setVenuePastDocs} />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 mb-1">Festival Website or Social Media Presence <span className="font-normal">(optional)</span></label>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-2">Up to 5 links can be shared.</p>
                          <LinkListInput links={venueWebsiteLinks} onChange={setVenueWebsiteLinks} inputClassName={inp} />
                        </div>

                        {venueVerificationError && <p className="text-[11px] text-[#e22635]">{venueVerificationError}</p>}

                        <div className="flex gap-2 pt-1">
                          <button type="button" disabled={!canSubmit}
                            onClick={async () => {
                              setVenueVerificationError("");
                              setVenueVerificationBusy(true);
                              try {
                                if (!await ensureDraft()) {setVenueVerificationError("Save your event details first. Check the event name and links.");return;}
                                const res = await fetch("/api/v1/organizer/festivals/venue-verification", {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({
                                    eventMode: currentVerificationMode,
                                    contactInfo: venueContactInfo.trim(),
                                    pastEventDocs: venuePastDocs.map(d => ({ data: d.dataUrl, filename: d.filename })),
                                    websiteLinks: venueWebsiteLinks.map(l => l.trim()).filter(Boolean),
                                    ...(isOnline
                                      ? {
                                          streamingPlatform,
                                          platformLinks: streamingPlatform === "external"
                                            ? filledPlatformLinks.map(l => ({
                                                url: l.url.trim(),
                                                // Readable date/time labels for the admin reviewer (the
                                                // ids are only local row ids on this page).
                                                assignedDates: l.assignedDateIds
                                                  .map(id => eventDates.find(ed => ed.id === id))
                                                  .filter((ed): ed is EventDate => !!ed)
                                                  .map(ed => [ed.date, ed.timingFrom ? `${ed.timingFrom}${ed.timingTo ? `–${ed.timingTo}` : ""}` : ""].filter(Boolean).join(" ")),
                                              }))
                                            : [],
                                        }
                                      : { proofDocs: venueProofDocs.map(d => ({ data: d.dataUrl, filename: d.filename })) }),
                                  }),
                                });
                                if (!res.ok) {
                                  const json = await res.json().catch(() => null);
                                  setVenueVerificationError(json?.error?.message || "Failed to submit. Please try again.");
                                  return;
                                }
                                setVenueVerificationSubmitted(true);
                                setReviewedTarget(activeTarget);
                                setVenueVerificationMode(currentVerificationMode);
                                setVenueVerificationStatus("pending");
                                setVenueVerificationReviewNote(null);
                                setShowVenueVerification(false);
                              } catch {
                                setVenueVerificationError("Upload failed. Check your connection and retry.");
                              } finally {
                                setVenueVerificationBusy(false);
                              }
                            }}
                            className="flex-1 px-4 py-2.5 rounded-lg bg-[#e22635] text-white text-xs font-black hover:bg-[#c41e2a] transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                            {venueVerificationBusy ? "Submitting…" : "Submit for Verification"}
                          </button>
                          <button type="button" onClick={() => setShowVenueVerification(false)} className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-500">Cancel</button>
                        </div>
                      </div>
                    </div>, document.body
                    );
                  })()}

                  {/* Mounted once, outside both places that open it, so "Buy Plan"
                      works from the Online verification popup too. */}
                  <BuyStreamingPlanModal
                    open={buyPlanOpen}
                    onClose={() => setBuyPlanOpen(false)}
                    onPurchased={(record) => setStreamingPlan(record)}
                    activePlanId={streamingPlan?.planId ?? null}
                  />

            </div>}
            {tab==="submission-form" && (<div className="space-y-6" id="mf-questions">
                <SubmissionFormBuilder questions={questions} setQuestions={setQuestions}/>
                <p className="mf-hint">Request project details or a secure document URL with a required text question. Include agreements in your rules and add a confirmation question.</p>
                {/* Rules & Regulations */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className={lbl + " mb-0"}>Rules & Regulations</label>
                    <button type="button" onClick={addRule} className="px-3 py-1.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/10 text-xs font-bold text-accent flex items-center gap-1.5 transition-all">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                      Add Rule
                    </button>
                  </div>
                  <ExpandableTextarea value={rulesDesc} onChange={setRulesDesc} className={inp} placeholder="Section description shown on your festival page (e.g. Please review all submission rules carefully before applying...)" />
                  <div className="space-y-3">
                    {rules.map((rule, idx) => (
                      <div
                        key={rule.id}
                        draggable
                        onDragStart={() => setDraggedRuleIndex(idx)}
                        onDragOver={e => e.preventDefault()}
                        onDrop={() => handleRuleDrop(idx)}
                        onDragEnd={() => setDraggedRuleIndex(null)}
                        className={`rounded-lg border overflow-hidden transition-all cursor-grab active:cursor-grabbing ${draggedRuleIndex === idx ? "opacity-40 border-dashed border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30"}`}
                      >
                        <div className="flex items-center gap-3 px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                          <svg className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0 select-none" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" /></svg>
                          <span className="w-5 h-5 rounded-full bg-primary/10 text-accent text-[10px] font-black flex items-center justify-center shrink-0">{idx + 1}</span>
                          <input
                            type="text"
                            value={rule.title}
                            onChange={e => updateRule(rule.id, "title", e.target.value)}
                            placeholder="Rule title (e.g. Language & Subtitles)"
                            maxLength={275}
                            className="flex-1 bg-transparent text-xs font-bold text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none"
                          />
                          <button type="button" onClick={() => duplicateRule(rule.id)} title="Duplicate"
                            className="px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:border-primary/50 hover:text-accent transition-all shrink-0">
                            Duplicate
                          </button>
                          {rules.length > 0 && (
                            <button type="button" onClick={() => removeRule(rule.id)} title="Delete" className="p-1 text-slate-400 hover:text-[#e22635] transition-colors shrink-0">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                          )}
                        </div>
                        <ExpandableTextarea
                          value={rule.description}
                          onChange={v => updateRule(rule.id, "description", v)}
                          placeholder="Describe this rule..."
                          className="w-full bg-transparent px-4 py-3 text-xs text-slate-700 dark:text-slate-300 placeholder:text-slate-400 focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Download Our Catalog (festival catalog / attachments) */}
                <div>
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <input type="text" value={attachLabel} onChange={e => setAttachLabel(e.target.value)} className="bg-transparent text-sm font-bold text-slate-800 dark:text-white focus:outline-none border-b border-transparent hover:border-slate-300 dark:hover:border-slate-600 focus:border-primary transition-all w-full" />
                      <p className="text-[10px] text-slate-500 mt-0.5 normal-case font-normal">(Festival Catalog, Prospectus, etc.)</p>
                    </div>
                    <span className={`shrink-0 text-xs font-bold ${attachments.length >= MAX_ATTACHMENTS ? "text-[#1cac78]" : "text-slate-500 dark:text-slate-400"}`}>
                      {attachments.length}/{MAX_ATTACHMENTS} &middot; Maximum {MAX_ATTACHMENTS} upload
                    </span>
                  </div>

                  {/* Link input */}
                  <div className="flex gap-2 mb-3">
                    <input type="url" placeholder="Paste document URL and press Add" value={attachLinkInput} onChange={e => setAttachLinkInput(e.target.value)} disabled={attachments.length >= MAX_ATTACHMENTS} className={inp + " flex-1 disabled:opacity-50 disabled:cursor-not-allowed"} />
                    <button type="button" disabled={attachments.length >= MAX_ATTACHMENTS} onClick={() => { const url = attachLinkInput.trim(); if (url && !webUrl(url)) {setAttachError("Enter an HTTP or HTTPS document URL.");return;} if (url && attachments.length < MAX_ATTACHMENTS) { setAttachments(p => [...p, { id: Date.now(), title: url, url, type: "link" }]); setAttachLinkInput(""); setAttachError(""); } }}
                      className="px-4 py-2.5 text-xs font-bold rounded-lg bg-primary/10 text-accent hover:bg-primary/20 border border-primary/20 transition-all shrink-0 disabled:opacity-40 disabled:cursor-not-allowed">Add Link</button>
                  </div>

                  {/* OR divider */}
                  <div className="flex items-center gap-3 my-3">
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">or</span>
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                  </div>

                  {/* File upload */}
                  <label className={`block ${attachments.length >= MAX_ATTACHMENTS ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}>
                    <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-5 text-center hover:border-primary/50 hover:bg-primary/2 transition-all">
                      <svg className="w-6 h-6 text-slate-300 mx-auto mb-1" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                      <p className="text-xs font-bold text-slate-500">Click to upload file (PDF, DOC, JPEG, PNG, WEBP)</p>
                      <p className="text-[11px] font-semibold text-slate-400 mt-1">Max size 1 MB per document</p>
                    </div>
                    <input type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp" className="hidden" disabled={attachments.length >= MAX_ATTACHMENTS} onChange={async e => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      if (attachments.length >= MAX_ATTACHMENTS) return;
                      if (f.size > MAX_ATTACHMENT_BYTES) { setAttachError(`${f.name} is larger than 1 MB. Please upload a smaller document.`); return; }
                      setAttachError("");
                      const url = await readFileAsDataUrl(f);
                      setAttachments(p => p.length >= MAX_ATTACHMENTS ? p : [...p, { id: Date.now() + Math.random(), title: f.name, url, type: "file" as const }]);
                    }} />
                  </label>
                  {attachError && <p className="text-[11px] text-[#e22635] mt-1.5">{attachError}</p>}

                  {attachments.length > 0 && (
                    <div className="space-y-2 mt-3">
                      {attachments.map(att => (
                        <div key={att.id} className="flex items-center gap-3 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40">
                          <svg className="w-4 h-4 text-accent shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                          <input type="text" value={att.title} onChange={e => setAttachments(p => p.map(a => a.id === att.id ? { ...a, title: e.target.value } : a))} className="flex-1 bg-transparent text-xs font-semibold text-slate-800 dark:text-white focus:outline-none border-b border-transparent hover:border-slate-300 focus:border-primary transition-all" placeholder="Attachment title" />
                          <button type="button" onClick={() => setAttachments(p => p.filter(a => a.id !== att.id))} className="p-1.5 text-slate-400 hover:text-[#e22635] transition-colors">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* ── Dates & Deadlines ── */}
            {tab === "deadlines" && (
              <div className="space-y-6">
                {datesRestricted && <ScheduleLockNotice what="date" remaining={dateChangesRemaining} locked={datesLocked} />}

                <div>
                  <label className={lbl}>Submission Open Date <span className="text-[#e22635]">*</span></label>
                  <input id="mf-open" aria-label="Submission opening date" type="date" value={submissionOpenDate} onChange={e => setSubmissionOpenDate(e.target.value)} disabled={datesLocked && !!submissionOpenDate} required
                    className={inp + (datesLocked && !!submissionOpenDate ? " opacity-60 cursor-not-allowed" : "") + (!submissionOpenDate ? " !border-[#e22635]/50" : "")} />
                  {!submissionOpenDate && <p className="text-[10px] font-bold text-[#e22635] mt-1">Submission Open Date is required before your festival can be published.</p>}
                </div>

                {(() => {
                  const rounds = deadlines.slice(0, -1);
                  const finalIdx = deadlines.length - 1;
                  const finalDl = deadlines[finalIdx];
                  const canAddRound = rounds.length < MAX_DEADLINES && !datesRestricted;
                  const finalIsNew = finalIdx >= savedDeadlinesCount;
                  const finalDateDisabled = datesLocked && !finalIsNew;
                  return (
                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <label className={lbl + " mb-0"}>Event Deadlines</label>
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              Up to {MAX_DEADLINES} deadlines ({rounds.length}/{MAX_DEADLINES} added) plus your Last / Final Deadline — {MAX_DEADLINES + 1} in total.
                            </p>
                          </div>
                          <button type="button" onClick={addDeadline} disabled={!canAddRound}
                            title={datesRestricted ? "Your festival is live — contact support@boxofficezone.com to add a deadline." : undefined}
                            className="px-3 py-1.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/10 text-xs font-bold text-accent flex items-center gap-1.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                            Add Deadline {rounds.length >= MAX_DEADLINES && "(Max)"}
                          </button>
                        </div>
                        {datesRestricted && (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-3">Your festival is live, so new deadlines can&apos;t be added here. To add one, contact <a href="mailto:support@boxofficezone.com" className="font-bold text-accent hover:underline">support@boxofficezone.com</a>.</p>
                        )}
                        {rounds.length > 0 && (
                          <div className="space-y-4">
                            {rounds.map((dl, idx) => {
                              const isNewRow = idx >= savedDeadlinesCount;
                              const dateDisabled = datesLocked && !isNewRow;
                              return (
                                <div key={dl.id} className="p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30 space-y-3">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Deadline {idx + 1}</span>
                                    <div className="flex items-center gap-1.5">
                                      <button type="button" onClick={() => duplicateDeadline(dl.id)} disabled={!canAddRound}
                                        title={datesRestricted ? "Your festival is live — contact support@boxofficezone.com to add a deadline." : rounds.length >= MAX_DEADLINES ? `Maximum ${MAX_DEADLINES} deadlines` : "Duplicate"}
                                        className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:border-primary/50 hover:text-accent transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                                        Duplicate
                                      </button>
                                      <button type="button" onClick={() => removeDeadline(dl.id)} disabled={datesRestricted && !isNewRow}
                                        title={datesRestricted && !isNewRow ? "Your festival is live — saved deadlines can't be deleted. Contact support@boxofficezone.com." : "Delete"}
                                        className="px-2.5 py-1 rounded-md border border-[#e22635]/25 text-[10px] font-bold text-[#e22635] hover:bg-[#e22635]/5 transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                                        Delete
                                      </button>
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    <div>
                                      <label className="block text-[10px] font-bold text-slate-400 mb-1">Deadline Title</label>
                                      <input aria-label="Deadline title" id={"mf-deadline-"+idx+"-title"} type="text" value={dl.title} onChange={e => updateDeadline(dl.id, "title", e.target.value)} className={inp} placeholder="e.g. Early Bird" />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-bold text-slate-400 mb-1">Date</label>
                                      <input aria-label="Deadline date" id={"mf-deadline-"+idx+"-date"} type="date" value={dl.date} onChange={e => updateDeadline(dl.id, "date", e.target.value)} disabled={dateDisabled} className={inp + (dateDisabled ? " opacity-60 cursor-not-allowed" : "")} />
                                    </div>
                                  </div>
                                  <div className="flex justify-end">
                                    {(() => {
                                      const inAll = deadlineInAllCategories(dl.id);
                                      return (
                                        <button type="button" onClick={() => toggleDeadlineForAllCategories(dl.id)}
                                          title={inAll ? "Click to remove this deadline from every category" : "Tick this deadline in every category on Categories & Fees"}
                                          className={`px-2.5 py-1 rounded-md border text-[10px] font-bold transition-all ${inAll ? "border-[#1cac78]/40 bg-[#1cac78]/10 text-[#1cac78]" : "border-primary/30 bg-primary/5 text-accent hover:bg-primary/10"}`}>
                                          {inAll ? "✓ Selected in all categories" : "Select this deadline to all categories"}
                                        </button>
                                      );
                                    })()}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Last / Final Deadline — always present, can't be removed */}
                      {finalDl && (
                        <div className="p-4 rounded-lg border-2 border-primary/30 bg-primary/5 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-black text-accent uppercase tracking-wider">Last / Final Deadline</span>
                            <span className="text-[10px] font-bold text-slate-400">Required · can&apos;t be removed</span>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 mb-1">Deadline Title <span className="text-[#e22635]">*</span></label>
                              <input aria-label="Final deadline title" id={"mf-deadline-"+(deadlines.length-1)+"-title"} type="text" value={finalDl.title} onChange={e => updateDeadline(finalDl.id, "title", e.target.value)} required
                                className={inp + (!finalDl.title.trim() ? " !border-[#e22635]/50" : "")} placeholder="e.g. Last Deadline or Final Deadline" />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 mb-1">Date <span className="text-[#e22635]">*</span></label>
                              <input aria-label="Final deadline date" id={"mf-deadline-"+(deadlines.length-1)+"-date"} type="date" value={finalDl.date} onChange={e => updateDeadline(finalDl.id, "date", e.target.value)} disabled={finalDateDisabled} required
                                className={inp + (finalDateDisabled ? " opacity-60 cursor-not-allowed" : "") + (!finalDl.date ? " !border-[#e22635]/50" : "")} />
                            </div>
                          </div>
                          {(!finalDl.title.trim() || !finalDl.date) && (
                            <p className="text-[10px] font-bold text-[#e22635]">The final deadline&apos;s title and date are required before your festival can be published.</p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                <div>
                  <label className={lbl}>Notification Date <span className="text-[#e22635]">*</span></label>
                  <input aria-label="Notification date" id="mf-notification" type="date" value={notificationDate} onChange={e => setNotificationDate(e.target.value)} disabled={datesLocked && !!notificationDate} required
                    className={inp + (datesLocked && !!notificationDate ? " opacity-60 cursor-not-allowed" : "") + (!notificationDate ? " !border-[#e22635]/50" : "")} />
                  {!notificationDate && <p className="text-[10px] font-bold text-[#e22635] mt-1">Notification Date is required before your festival can be published.</p>}
                </div>

                <div>
                  <label className={lbl}>Result Date <span className="text-[#e22635]">*</span></label>
                  <input aria-label="Result date" id="mf-result" type="date" value={resultDate} onChange={e => setResultDate(e.target.value)} disabled={datesLocked && !!resultDate} required
                    className={inp + (datesLocked && !!resultDate ? " opacity-60 cursor-not-allowed" : "") + (!resultDate ? " !border-[#e22635]/50" : "")} />
                  {!resultDate && <p className="text-[10px] font-bold text-[#e22635] mt-1">Result Date is required before your festival can be published.</p>}
                </div>
                {(voting.start||voting.end) && <p className="mf-hint">Voting window (admin) · {voting.start} – {voting.end}</p>}
                {renderSessions()}
              </div>
            )}

            {/* ── Categories & Fees ── */}
            {tab === "categories" && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Categories & Fees</p>
                    <p className="text-xs text-slate-400 mt-0.5">Define submission categories, fees, and advanced entry rules.</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <select
                      value={currency}
                      onChange={e => setCurrency(e.target.value)}
                      title="Currency for all fees. Changing it does not convert amounts you have already entered."
                      className={inp + " py-2 text-[11px] w-auto"}
                    >
                      {CURRENCIES.map(c => <option key={c}>{c}</option>)}
                    </select>
                    <button type="button" onClick={addCategory} className="px-3 py-1.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/10 text-xs font-bold text-accent flex items-center gap-1.5 transition-all shrink-0">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                      Add Category
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {categories.map((cat, idx) => {
                    const isOpen = expandedCategory === cat.id;
                    return (
                      <div key={cat.id}
                        onDragOver={e => { if (draggedCategoryIndex !== null) e.preventDefault(); }}
                        onDrop={e => { e.preventDefault(); if (draggedCategoryIndex !== null) moveCategory(draggedCategoryIndex, idx); setDraggedCategoryIndex(null); }}
                        className={`border rounded-lg overflow-hidden transition-all ${draggedCategoryIndex === idx ? "opacity-40 border-dashed border-primary" : "border-slate-200 dark:border-slate-700"}`}>
                        <div draggable onDragStart={() => setDraggedCategoryIndex(idx)} onDragEnd={() => setDraggedCategoryIndex(null)}
                          className="flex items-center justify-between p-4 cursor-pointer bg-slate-50/50 dark:bg-slate-900/30 hover:bg-slate-100/60 dark:hover:bg-slate-800/30 transition-colors" onClick={() => setExpandedCategory(isOpen ? null : cat.id)}>
                          <div className="flex items-center gap-3">
                            {categories.length > 1 && (
                              <svg className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0 cursor-grab" aria-label="Drag to reorder" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" /></svg>
                            )}
                            <span className="text-[10px] font-black text-slate-400 uppercase">#{idx + 1}</span>
                            <span className="text-sm font-bold text-slate-800 dark:text-white">{cat.name || "Unnamed Category"}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {categories.length > 1 && (
                              <div className="flex items-center gap-0.5">
                                <button type="button" onClick={e => { e.stopPropagation(); moveCategory(idx, idx - 1); }} disabled={idx === 0} title="Move up" aria-label="Move category up"
                                  className="p-1 rounded text-slate-400 hover:text-accent hover:bg-primary/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-slate-400">
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
                                </button>
                                <button type="button" onClick={e => { e.stopPropagation(); moveCategory(idx, idx + 1); }} disabled={idx === categories.length - 1} title="Move down" aria-label="Move category down"
                                  className="p-1 rounded text-slate-400 hover:text-accent hover:bg-primary/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-slate-400">
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                                </button>
                              </div>
                            )}
                            <button type="button" onClick={e => { e.stopPropagation(); duplicateCategory(cat.id); }} title="Duplicate this category"
                              className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:border-primary/50 hover:text-accent transition-all">
                              Duplicate
                            </button>
                            {categories.length > 1 && (
                              <button type="button" onClick={e => { e.stopPropagation(); removeCategory(cat.id); }} className="text-[10px] font-bold text-[#e22635] hover:underline px-2">Remove</button>
                            )}
                            <svg className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                          </div>
                        </div>

                        {isOpen && (
                          <div className="p-4 space-y-5 border-t border-slate-100 dark:border-slate-800">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-400 mb-1">Category Name</label>
                                <input aria-label="Category name" id={"mf-category-"+idx} type="text" value={cat.name} onChange={e => updateCategory(cat.id, "name", e.target.value)} className={inp} placeholder="e.g. Feature Film" />
                              </div>
                              <div>
                                <CategoryDeadlineDropdown
                                  deadlines={deadlines}
                                  selectedIds={withFinalDeadline(cat.deadlineIds)}
                                  lockedId={finalDeadlineId}
                                  onToggle={(deadlineId) => toggleCategoryDeadline(cat.id, deadlineId)}
                                />
                              </div>
                              <div className="md:col-span-2">
                                <label className="block text-[10px] font-bold text-slate-400 mb-1">Category Description</label>
                                <textarea rows={2} value={cat.description} onChange={e => updateCategory(cat.id, "description", e.target.value)} className={inp + " resize-none"} placeholder="Describe this category..." />
                              </div>
                            </div>

                            {/* Standard (free) plan can't charge entry fees, so no pricing is shown at all. */}
                            {!isStandardPlan && (
                              <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Default Entry Fees</p>
                                <>
                                  <p className="text-[11px] text-slate-400 mb-2">
                                    Used for any assigned deadline that doesn&apos;t have its own rate set below — e.g. to charge more as a deadline gets closer, give a later round its own rate.
                                  </p>
                                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                    {([{ key: "standardFee", label: "Standard Fee" }, { key: "proFee", label: "Pro Fee" }, { key: "premiumFee", label: "Premium Fee" }, { key: "studentFee", label: "Student Fee (Optional)" }] as const).map(({ key, label }) => (
                                      <div key={key}>
                                        <label className="block text-[10px] font-bold text-slate-400 mb-1">{label}</label>
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-xs font-bold text-slate-500 shrink-0">{currencySymbol}</span>
                                          <input type="text" value={cat[key]} onChange={e => updateCategory(cat.id, key, e.target.value)} className={inp} placeholder="0.00" />
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                  <p className="text-[11px] text-slate-400 mt-2">
                                    BoxOfficeZone keeps a share of each paid submission (see Setup → Pricing Settings). It comes out of your payout — it&apos;s never added to what the creator pays.
                                  </p>
                                </>
                              </div>
                            )}

                            {!isStandardPlan && withFinalDeadline(cat.deadlineIds).length > 0 && (() => {
                              const shownIds = withFinalDeadline(cat.deadlineIds).slice().sort((a, b) => deadlines.findIndex(d => d.id === a) - deadlines.findIndex(d => d.id === b));
                              return (
                                <div>
                                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Per-Deadline Rates</p>
                                  <p className="text-[11px] text-slate-400 mb-2">
                                    The Last / Final Deadline is always selected and needs its Standard, Pro and Premium prices. Other deadlines are optional — leave a field blank to use the default fee above, or remove the deadline from this category.
                                  </p>
                                  <div className="space-y-3">
                                    {shownIds.map((deadlineId) => {
                                      const dl = deadlines.find(d => d.id === deadlineId);
                                      if (!dl) return null;
                                      const isFinal = deadlineId === finalDeadlineId;
                                      const missing = isFinal ? missingFinalPrices(cat) : [];
                                      const price = cat.deadlinePrices[deadlineId] ?? EMPTY_DEADLINE_PRICE;
                                      return (
                                        <div key={deadlineId} className={`rounded-lg border p-3 ${isFinal ? "border-2 border-primary/30 bg-primary/5" : "border-slate-200 dark:border-slate-700"}`}>
                                          <div className="flex items-center justify-between gap-2 mb-2">
                                            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                                              {dl.title || "Untitled deadline"}{dl.date && <span className="font-normal text-slate-400"> · {dl.date}</span>}
                                              {isFinal && <span className="ml-2 text-[10px] font-black text-accent uppercase tracking-wider">Last / Final Deadline</span>}
                                            </p>
                                            {isFinal ? (
                                              <span className="text-[10px] font-bold text-slate-400 shrink-0">Always selected</span>
                                            ) : (
                                              <button type="button" onClick={() => removeDeadlineFromCategory(cat.id, deadlineId)} className="text-[10px] font-bold text-[#e22635] hover:underline shrink-0">Remove</button>
                                            )}
                                          </div>
                                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                            {([{ key: "standardFee", label: "Standard" }, { key: "proFee", label: "Pro" }, { key: "premiumFee", label: "Premium" }, { key: "studentFee", label: "Student (optional)" }] as const).map(({ key, label }) => {
                                              const required = isFinal && key !== "studentFee";
                                              const isMissing = required && (missing as string[]).includes(key);
                                              return (
                                                <div key={key}>
                                                  <label className="block text-[10px] font-bold text-slate-400 mb-1">{label}{required && <span className="text-[#e22635]"> *</span>}</label>
                                                  <div className="flex items-center gap-1.5">
                                                    <span className="text-xs font-bold text-slate-500 shrink-0">{currencySymbol}</span>
                                                    <input
                                                      type="text"
                                                      value={price[key]}
                                                      onChange={e => updateCategoryDeadlinePrice(cat.id, deadlineId, key, e.target.value)}
                                                      className={inp + (isMissing ? " !border-[#e22635]/50" : "")}
                                                      placeholder={cat[key] || "0.00"}
                                                    />
                                                  </div>
                                                </div>
                                              );
                                            })}
                                          </div>
                                          {missing.length > 0 && (
                                            <p className="text-[10px] font-bold text-[#e22635] mt-2">Standard, Pro and Premium prices are required for the final deadline before your festival can be published.</p>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })()}

                            <div>
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-3">Advanced Features</p>
                              <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-[10px] font-bold text-slate-400 mb-1">Completion Date (earliest eligible)</label>
                                    <div className="flex flex-wrap gap-2 mb-2">
                                      {COMPLETION_DATE_PRESETS.map(preset => {
                                        const active = preset.months === null
                                          ? !!cat.completionDate && !COMPLETION_DATE_PRESETS.some(p => p.months !== null && monthsAgoDateString(p.months) === cat.completionDate)
                                          : monthsAgoDateString(preset.months) === cat.completionDate;
                                        return (
                                          <button
                                            key={preset.id}
                                            type="button"
                                            onClick={() => {
                                              if (preset.months !== null) {
                                                updateCategory(cat.id, "completionDate", monthsAgoDateString(preset.months));
                                                return;
                                              }
                                              // "Custom" doesn't set a value itself — it just hands focus to
                                              // the date field below and opens the native picker, so it's a
                                              // real action instead of a dead button.
                                              const input = document.getElementById(`completion-date-${cat.id}`) as HTMLInputElement | null;
                                              input?.focus();
                                              input?.showPicker?.();
                                            }}
                                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all ${active ? "bg-primary text-white border-primary" : "border-slate-200 dark:border-slate-700 text-slate-500"}`}
                                          >
                                            {preset.label}
                                          </button>
                                        );
                                      })}
                                    </div>
                                    <input id={`completion-date-${cat.id}`} type="date" value={cat.completionDate} onChange={e => updateCategory(cat.id, "completionDate", e.target.value)} className={inp} />
                                    <p className="text-[10px] text-slate-400 mt-1">Films completed on or after this date are eligible — pick a shortcut above or set a custom date.</p>
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Project Origin</label>
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                    <input type="text" value={cat.projectOriginCity} onChange={e => updateCategory(cat.id, "projectOriginCity", e.target.value)} className={inp} placeholder="City" />
                                    <input type="text" value={cat.projectOriginState} onChange={e => updateCategory(cat.id, "projectOriginState", e.target.value)} className={inp} placeholder="State" />
                                    <input type="text" value={cat.projectOriginCountry} onChange={e => updateCategory(cat.id, "projectOriginCountry", e.target.value)} className={inp} placeholder="Country" />
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  <div className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30">
                                    <div>
                                      <p className="text-xs font-bold text-slate-800 dark:text-white">Student Project Only</p>
                                      <p className="text-[10px] text-slate-400">Restrict to student submissions only</p>
                                    </div>
                                    <Toggle on={cat.studentOnly} onToggle={() => updateCategory(cat.id, "studentOnly", !cat.studentOnly)} />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] font-bold text-slate-400 mb-1">Password (submitter must enter to submit)</label>
                                    <input type="text" value={cat.password} onChange={e => updateCategory(cat.id, "password", e.target.value)} className={inp} placeholder="Leave blank for no password" />
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-[10px] font-bold text-slate-400 mb-2">Runtime Accept</label>
                                  <div className="flex flex-wrap gap-2 mb-2">
                                    {(["none", "under", "over", "between"] as const).map(type => {
                                      const active = type === "none" ? !cat.runtimeType : cat.runtimeType === type;
                                      return (
                                        <button key={type} type="button" onClick={() => updateCategory(cat.id, "runtimeType", type === "none" ? "" : type)}
                                          className={`px-3 py-1.5 rounded-lg border text-xs font-bold capitalize transition-all ${active ? "bg-primary text-white border-primary" : "border-slate-200 dark:border-slate-700 text-slate-500"}`}>
                                          {type}
                                        </button>
                                      );
                                    })}
                                  </div>
                                  {cat.runtimeType && (
                                    <div className="flex items-center gap-2">
                                      <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pr-3 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20 transition-all">
                                        <input type="text" value={cat.runtimeValue} onChange={e => updateCategory(cat.id, "runtimeValue", e.target.value.replace(/\D/g, ""))} inputMode="numeric" className="w-16 bg-transparent px-3.5 py-2.5 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none" placeholder="60" />
                                        <span className="text-[10px] font-bold text-slate-400 shrink-0">mins</span>
                                      </div>
                                      {cat.runtimeType === "between" && (
                                        <>
                                          <span className="text-xs text-slate-400 shrink-0">and</span>
                                          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pr-3 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20 transition-all">
                                            <input type="text" value={cat.runtimeMax} onChange={e => updateCategory(cat.id, "runtimeMax", e.target.value.replace(/\D/g, ""))} inputMode="numeric" className="w-16 bg-transparent px-3.5 py-2.5 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none" placeholder="90" />
                                            <span className="text-[10px] font-bold text-slate-400 shrink-0">mins</span>
                                          </div>
                                        </>
                                      )}
                                    </div>
                                  )}
                                </div>

                                <div>
                                  <label className="block text-[10px] font-bold text-slate-400 mb-2">Project Type</label>
                                  <div className="flex flex-wrap gap-2">
                                    {[...adminProjectTypes, ...cat.projectTypes.filter(t => !adminProjectTypes.includes(t))].map(type => (
                                      <button key={type} type="button" onClick={() => toggleProjectType(cat.id, type)}
                                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all ${cat.projectTypes.includes(type) ? "bg-primary text-white border-primary" : "border-slate-200 dark:border-slate-700 text-slate-500"}`}>
                                        {type}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {tab==="categories" && <button type="button" className="mf-link mt-4" onClick={async()=>{if(await draft.saveDraft()) onNavigate?.("discount-waiver");}}>Save draft & open discounts and waivers ↗</button>}

            {/* ── Contact ── */}
            {tab === "contact" && (
              <div className="space-y-6">
                {/* Event Organizers */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <label className={lbl + " mb-0"}>Event Organizer</label>
                      <ImageSpecHint spec={IMAGE_SPECS.avatar} className="text-[10px] text-slate-400" />
                    </div>
                    <button type="button" onClick={addOrganizer} className="px-3 py-1.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/10 text-xs font-bold text-accent flex items-center gap-1.5 transition-all">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                      Add Organizer
                    </button>
                  </div>
                  <div className="space-y-3">
                    {organizers.map(org => (
                      <div key={org.id} className="flex gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30">
                        {/* Optional avatar */}
                        <div className="shrink-0">
                          <label className="block text-[10px] font-bold text-slate-400 mb-1">Photo <span className="font-normal">(optional)</span></label>
                          <div className="relative w-[42px]">
                            <label className="w-[42px] h-[42px] rounded-full border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center overflow-hidden cursor-pointer hover:border-primary/60 transition-all bg-white dark:bg-slate-900">
                              {org.image ? (
                                <img src={org.image} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                              )}
                              <input type="file" accept="image/*" className="hidden" title={imageSpecHint(IMAGE_SPECS.avatar)} onChange={e => {
                                const f = e.target.files?.[0]; if (!f) return;
                                e.target.value = "";
                                const sizeError = checkImageFile(f, IMAGE_SPECS.avatar);
                                if (sizeError) { alert(sizeError); return; }
                                const r = new FileReader();
                                r.onload = ev => updateOrganizer(org.id, "image", ev.target?.result as string);
                                r.readAsDataURL(f);
                              }} />
                            </label>
                            {org.image && (
                              <button type="button" onClick={() => updateOrganizer(org.id, "image", "")} title="Remove photo"
                                className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#e22635] text-white flex items-center justify-center shadow-md hover:bg-[#c41e2a] transition-all">
                                <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 flex-1 min-w-0">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 mb-1">Name</label>
                            <input type="text" value={org.name} onChange={e => updateOrganizer(org.id, "name", e.target.value)} className={inp} placeholder="Organizer name" />
                          </div>
                          <div className="flex gap-2 items-end">
                            <div className="flex-1">
                              <label className="block text-[10px] font-bold text-slate-400 mb-1">Position</label>
                              <input type="text" value={org.position} onChange={e => updateOrganizer(org.id, "position", e.target.value)} className={inp} placeholder="e.g. Festival Director" />
                            </div>
                            {organizers.length > 1 && (
                              <button type="button" onClick={() => removeOrganizer(org.id)} className="p-2 text-slate-400 hover:text-[#e22635] transition-colors shrink-0 mb-0.5">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mb-4">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Contact Details</p>
                  <p className="text-xs text-slate-400">Set who can see each contact detail using the visibility control beside its label — <span className="font-bold text-[#1cac78]">Public</span> (anyone), <span className="font-bold text-amber-500">Creators</span> (verified submitters only) or <span className="font-bold text-[#e22635]">Private</span> (only you).</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {contactField({ fieldKey: "phone", label: "Phone No", placeholder: "+1 000 000 0000", value: contactPhone, onChange: setContactPhone, type: "tel" })}
                  {contactField({ fieldKey: "email", label: "Email ID", placeholder: "contact@festival.com", value: contactEmail, onChange: setContactEmail, type: "email" })}
                  {contactField({ fieldKey: "website", label: "Website", placeholder: "https://yourfestival.com", value: contactWebsite, onChange: setContactWebsite, type: "url" })}
                  {contactField({ fieldKey: "address", label: "Address", placeholder: "Street, City, Country", value: contactAddress, onChange: setContactAddress })}
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">City</label>
                    <input type="text" value={city} onChange={e => setCity(e.target.value)} placeholder="e.g. Kolkata" className={inp} />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Country</label>
                    <select value={country} onChange={e => setCountry(e.target.value)} className={inp}>
                      <option value="">Select country</option>
                      {(country && !COUNTRIES.includes(country) ? [country, ...COUNTRIES] : COUNTRIES).map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <p className="text-[10px] text-slate-400 mt-1">City and country show on your festival page and cards.</p>
                  </div>
                  {contactField({ fieldKey: "company", label: "Company / Production House", placeholder: "e.g. Lisbon Indie Film Production", value: companyName, onChange: setCompanyName })}
                  {contactField({ fieldKey: "registration", label: "Company Registration Number (Optional)", placeholder: "Trade License / SSN / CIF / EIN / ITIN", value: companyRegistrationNumber, onChange: setCompanyRegistrationNumber, hint: "Optional. Your company / tax identifier." })}
                </div>

                <div className="mb-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Social Links</p>
                  <p className="text-xs text-slate-400">Add links to your festival&apos;s social media profiles (Optional)</p>
                </div>
                <div id="mf-social" className="p-3.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-3">Social Media URL</label>
                  <div className="space-y-3">
                    {SOCIAL_PLATFORMS.map(platform => {
                      const icons: Record<string, React.ReactNode> = {
                        Website: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-.778.099-1.533.284-2.253" /></svg>,
                        Instagram: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" /></svg>,
                        Twitter: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>,
                        Facebook: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>,
                        YouTube: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M23.495 6.205a3.007 3.007 0 0 0-2.088-2.088c-1.87-.501-9.396-.501-9.396-.501s-7.507-.01-9.396.501A3.007 3.007 0 0 0 .527 6.205a31.247 31.247 0 0 0-.522 5.805 31.247 31.247 0 0 0 .522 5.783 3.007 3.007 0 0 0 2.088 2.088c1.868.502 9.396.502 9.396.502s7.506 0 9.396-.502a3.007 3.007 0 0 0 2.088-2.088 31.247 31.247 0 0 0 .5-5.783 31.247 31.247 0 0 0-.5-5.805zM9.609 15.601V8.408l6.264 3.602z" /></svg>,
                        Vimeo: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M23.977 6.416c-.105 2.338-1.739 5.543-4.894 9.609-3.268 4.247-6.026 6.37-8.29 6.37-1.409 0-2.578-1.294-3.553-3.881L5.322 11.4C4.603 8.816 3.834 7.522 3.01 7.522c-.179 0-.806.378-1.881 1.132L0 7.197a315.065 315.065 0 0 0 3.881-3.459c1.753-1.522 3.067-2.322 3.936-2.447 2.065-.204 3.337 1.219 3.806 4.198.509 3.198.883 5.284 1.093 6.265.609 2.768 1.275 4.148 2.013 4.148.567 0 1.419-.905 2.577-2.707 1.137-1.803 1.743-3.17 1.796-4.09.101-1.538-.45-2.319-1.643-2.319-.586 0-1.19.135-1.809.403 1.204-3.892 3.494-5.789 6.88-5.641 2.498.086 3.704 1.715 3.447 4.859z" /></svg>,
                        LinkedIn: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>,
                        IMDb: <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M14.31 9.588v.005c-.077-.048-1.001-.005-1.001-.005v4.815c1.001 0 1.606.009 1.729-.526.13-.545.098-3.029.098-3.29s-.007-.999-.826-.999zM24 2.4v19.2A2.4 2.4 0 0 1 21.6 24H2.4A2.4 2.4 0 0 1 0 21.6V2.4A2.4 2.4 0 0 1 2.4 0h19.2A2.4 2.4 0 0 1 24 2.4zM6.84 15.74H5.12V8.262H6.84V15.74zm7.175-7.478v7.478h-1.476l-.133-.632c-.717.702-1.53.803-2.484.73V8.262h3.093zm4.655 1.72c.032-1.022-.505-1.72-1.556-1.72h-2.72v7.479h1.683v-2.45l.27.014c.37.018.63.065.73.426l.006.16V15.74h1.587v-1.863c0-.704-.343-1.045-1.038-1.222.649-.272.997-.823.997-1.554l.041-2.12zM17.7 9.902h.94c.41 0 .57.2.57.658v.765c0 .496-.14.73-.57.73h-.94V9.902z" /></svg>,
                        Threads: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4-.8L3 20l1.3-3.9A7.96 7.96 0 013 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>,
                      };
                      return (
                        <div key={platform} className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 text-slate-500 dark:text-slate-400">
                            {icons[platform] ?? null}
                          </div>
                          <div className="flex-1">
                            <input
                              type="url"
                              placeholder={platform === "Website" ? "https://yourfestival.com" : `https://${platform.toLowerCase()}.com/yourfestival`}
                              value={socialLinks[platform] || ""}
                              onChange={(e) => setSocialLinks(p => ({ ...p, [platform]: e.target.value }))}
                              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                            />
                          </div>
                          <span className="text-xs font-bold text-slate-400 w-20 shrink-0">{platform}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            )}

            {/* ── Additional Settings ── */}
            {tab==="categories" && (<details className="mf-more" open={initialTabParam==="settings"}><summary>Advanced settings · taxonomy & tracking</summary>
              <div className="space-y-6">
                <div>
                  <label className={lbl}>Select Category</label>
                  <p className="text-[10px] text-slate-400 mb-2">Please select the categories that apply to your event</p>
                  <div className="space-y-4">
                    {eventTypeGroups.map(g => (
                      <div key={g.name}>
                        <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">{g.name} -</p>
                        <div className="flex flex-wrap gap-2">
                          {g.categories.map(cat => (
                            <button key={cat} type="button" onClick={() => toggleCategory(cat)} className={chipCls(selectedCategories.includes(cat))}>{cat}</button>
                          ))}
                        </div>
                      </div>
                    ))}
                    {orphanCategories.length > 0 && (
                      <div>
                        <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">Other -</p>
                        <div className="flex flex-wrap gap-2">
                          {orphanCategories.map(cat => (
                            <button key={cat} type="button" onClick={() => toggleCategory(cat)} className={chipCls(true)}>{cat}</button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className={lbl}>Select Genre</label>
                  <p className="text-[10px] text-slate-400 mb-2">Please select the genres that apply to your event</p>
                  <div className="space-y-4">
                    {eventTypeGroups.map(g => (
                      <div key={g.name}>
                        <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">{g.name} -</p>
                        <div className="flex flex-wrap gap-2">
                          {g.genres.map(genre => (
                            <button key={genre} type="button" onClick={() => toggleGenre(genre)} className={chipCls(selectedGenres.includes(genre))}>{genre}</button>
                          ))}
                        </div>
                      </div>
                    ))}
                    {orphanGenres.length > 0 && (
                      <div>
                        <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">Other -</p>
                        <div className="flex flex-wrap gap-2">
                          {orphanGenres.map(genre => (
                            <button key={genre} type="button" onClick={() => toggleGenre(genre)} className={chipCls(true)}>{genre}</button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className={lbl}>Tracking Sequence</label>
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1fr_auto] gap-3 items-end">
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="text-[10px] font-bold text-slate-400">Prefix</span>
                        <div className="group/tip relative inline-flex">
                          <button type="button" tabIndex={-1} className="w-3.5 h-3.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300 text-[9px] font-bold flex items-center justify-center hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors">?</button>
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-72 max-w-[80vw] p-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xl text-xs leading-relaxed text-slate-600 dark:text-slate-300 opacity-0 pointer-events-none group-hover/tip:opacity-100 group-hover/tip:pointer-events-auto transition-opacity z-30">
                            Every submission to your festival is assigned a unique Tracking Number. Here you can add a customized prefix. For example, the Nashville Film Festival might choose the prefix &quot;NFF&quot;, in which case a tracking number would look like this: NFF1000
                          </div>
                        </div>
                      </div>
                      <input type="text" value={trackingPrefix} onChange={e => setTrackingPrefix(e.target.value)} className={inp} placeholder="e.g. NFF" />
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold text-slate-400 mb-1">Starting Number</span>
                      <input type="text" value={trackingStartNumber} onChange={e => setTrackingStartNumber(e.target.value.replace(/[^0-9]/g, ""))} className={inp} placeholder="1000" />
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold text-slate-400 mb-1">Suffix <span className="font-medium">(optional)</span></span>
                      <input type="text" value={trackingSuffix} onChange={e => setTrackingSuffix(resolveTrackingSuffix(e.target.value))} className={inp} placeholder="e.g. -26" />
                    </div>
                    <div className="pb-2.5 text-xs font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {resolveTrackingPrefix(trackingPrefix, festivalName)}{resolveTrackingStart(Number(trackingStartNumber) || null)}{trackingSuffix}
                    </div>
                  </div>
                </div>
              </div>
            </details>)}

            {/* ── News ── */}
            {tab==="contact" && (<details className="mf-more" open={initialTabParam==="news"}><summary>News & press</summary>
              <div className="space-y-6">
                <div className="pt-4 mt-2">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">News</p>
                      <p className="text-xs text-slate-400">Add press news, reviews or feature publications for this festival (Optional)</p>
                    </div>
                    <button
                      type="button"
                      onClick={addNewsItem}
                      className="px-3 py-1.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/10 text-xs font-bold text-accent flex items-center gap-1.5 transition-all shrink-0"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                      </svg>
                      Add News
                    </button>
                  </div>

                  {news.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-2">No News added yet.</p>
                  ) : (
                    <div className="space-y-4">
                      {news.map((item, idx) => (
                        <div
                          key={item.id}
                          draggable
                          onDragStart={() => setDraggedNewsIndex(idx)}
                          onDragOver={e => e.preventDefault()}
                          onDrop={() => handleNewsDrop(idx)}
                          onDragEnd={() => setDraggedNewsIndex(null)}
                          className={`glass rounded-lg p-4 space-y-4 relative transition-all border ${draggedNewsIndex === idx ? 'opacity-40 border-dashed border-primary bg-primary/5' : 'border-slate-200 dark:border-slate-700/80'}`}
                        >
                          {/* Header row with drag handle and remove button */}
                          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800/80">
                            <div className="flex items-center gap-1.5 text-slate-400 select-none">
                              <div className="cursor-grab active:cursor-grabbing hover:text-accent p-1">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" /></svg>
                              </div>
                              <span className="text-[10px] font-bold uppercase tracking-wider">News #{idx + 1}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => duplicateNewsItem(item.id)}
                                title="Duplicate News"
                                className="px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:border-primary/50 hover:text-accent transition-all"
                              >
                                Duplicate
                              </button>
                              <button
                                type="button"
                                onClick={() => removeNewsItem(item.id)}
                                className="p-1.5 text-slate-400 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all"
                                title="Remove News"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                              </button>
                            </div>
                          </div>

                          {/* Core Fields */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">News Name</label>
                              <input
                                type="text"
                                placeholder="e.g. A Masterpiece of Modern Cinema"
                                value={item.newsName}
                                onChange={(e) => updateNewsItem(item.id, 'newsName', e.target.value)}
                                className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Publisher Name</label>
                              <input
                                type="text"
                                placeholder="e.g. The Hollywood Reporter"
                                value={item.publisherName}
                                onChange={(e) => updateNewsItem(item.id, 'publisherName', e.target.value)}
                                className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                              />
                            </div>
                            <div className="md:col-span-2">
                              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">News URL</label>
                              <input
                                type="url"
                                placeholder="https://..."
                                value={item.newsUrl}
                                onChange={(e) => updateNewsItem(item.id, 'newsUrl', e.target.value)}
                                className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                              />
                            </div>

                            {/* Thumbnail Section */}
                            <div className="md:col-span-2">
                              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Thumbnail Image</label>
                              <div className="flex flex-col sm:flex-row gap-3">
                                <div className="w-16 h-16 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
                                  {item.thumbnailUrl ? (
                                    <img src={item.thumbnailUrl} alt="Thumbnail" className="w-full h-full object-cover" />
                                  ) : (
                                    <svg className="w-6 h-6 text-slate-300 dark:text-slate-600" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" /></svg>
                                  )}
                                </div>
                                <div className="flex-1 space-y-2">
                                  <div className="relative">
                                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                                    <input
                                      type="url"
                                      placeholder="Paste image URL (https://...)"
                                      value={item.thumbnailUrl}
                                      onChange={(e) => updateNewsItem(item.id, 'thumbnailUrl', e.target.value)}
                                      className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-4 py-2 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                                    />
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">or</span>
                                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                                  </div>
                                  <label className="block cursor-pointer">
                                    <div className="border border-dashed border-slate-200 dark:border-slate-700 rounded-lg py-1.5 text-center hover:border-primary/50 hover:bg-primary/2 transition-all">
                                      <p className="text-[11px] font-bold text-slate-500">Upload thumbnail image</p>
                                      <ImageSpecHint spec={IMAGE_SPECS.landscape} />
                                    </div>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      className="hidden"
                                      onChange={async (e) => {
                                        const file = e.target.files?.[0];
                                        e.target.value = "";
                                        const sizeError = file && checkImageFile(file, IMAGE_SPECS.landscape);
                                        if (sizeError) { alert(sizeError); return; }
                                        if (file) {
                                          updateNewsItem(item.id, 'thumbnailUrl', await readFileAsDataUrl(file));
                                        }
                                      }}
                                    />
                                  </label>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                      <p className="text-[10px] text-slate-400 text-center mt-1">Drag news to reorder</p>
                    </div>
                  )}
                </div>
              </div>
            </details>)}

            {/* ── Media Upload ── */}
            {tab==="contact" && (<details className="mf-more" open={initialTabParam==="media"}><summary>Media upload · logo, cover, gallery & sponsors</summary>
              <div className="space-y-8">
                <label className="mf-label">Public promotional video URL<input type="url" id="mf-promo" value={promoVideo} className={inp} onChange={e=>setPromoVideo(e.target.value)} placeholder="https://…"/></label>
                <div className="mb-4">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Media Upload</p>
                  <p className="text-xs text-slate-400">Upload photos for your festival&apos;s public page. Add via direct upload or by pasting a link.</p>
                </div>

                {/* Festival Logo */}
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">Festival Logo</p>

                  {festivalLogo && (
                    <div className="flex items-center gap-3 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 mb-3">
                      <img src={festivalLogo} alt="Festival logo" className="w-10 h-10 rounded-md object-cover shrink-0 border border-slate-200 dark:border-slate-700" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">{festivalLogo.startsWith('data:') ? 'Uploaded logo' : festivalLogo}</p>
                        <p className="text-[10px] text-slate-400">{festivalLogo.startsWith('data:') ? 'Uploaded file' : 'External link'}</p>
                      </div>
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded-full shrink-0 ${festivalLogo.startsWith('data:') ? 'bg-[#1cac78]/10 text-[#1cac78]' : 'bg-primary/10 text-accent'}`}>
                        {festivalLogo.startsWith('data:') ? 'FILE' : 'LINK'}
                      </span>
                      <button type="button" onClick={() => setFestivalLogo("")} className="p-1.5 text-slate-300 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all shrink-0">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    </div>
                  )}

                  <div className="space-y-3">
                    <div className="relative">
                      <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                      <input
                        type="url"
                        placeholder="Paste logo image URL (https://...)"
                        value={festivalLogo.startsWith("data:") ? "" : festivalLogo}
                        onChange={(e) => setFestivalLogo(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">or</span>
                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                    </div>
                    <label className="block cursor-pointer">
                      <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-4 text-center hover:border-primary/50 hover:bg-primary/2 transition-all group">
                        <svg className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-1 group-hover:text-accent/40 transition-colors" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                        <p className="text-xs font-bold text-slate-500">Click to upload festival logo</p>
                        <ImageSpecHint spec={IMAGE_SPECS.logo} />
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const sizeError = checkImageFile(file, IMAGE_SPECS.logo);
                          if (sizeError) {
                            setFestivalLogoError(sizeError);
                            e.target.value = "";
                            return;
                          }
                          setFestivalLogoError("");
                          setFestivalLogo(await readFileAsDataUrl(file));
                        }}
                      />
                    </label>
                    {festivalLogoError && <p className="text-[11px] text-red-500">{festivalLogoError}</p>}
                  </div>
                </div>

                {/* Festival Cover Image */}
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">Festival Cover Image</p>

                  {coverImage && (
                    <div className="flex items-center gap-3 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 mb-3">
                      <img src={coverImage} alt="Cover" className="w-20 h-10 rounded-md object-cover shrink-0 border border-slate-200 dark:border-slate-700" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">{coverImage.startsWith('data:') ? 'Uploaded cover image' : coverImage}</p>
                        <p className="text-[10px] text-slate-400">{coverImage.startsWith('data:') ? 'Uploaded file' : 'External link'}</p>
                      </div>
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded-full shrink-0 ${coverImage.startsWith('data:') ? 'bg-[#1cac78]/10 text-[#1cac78]' : 'bg-primary/10 text-accent'}`}>
                        {coverImage.startsWith('data:') ? 'FILE' : 'LINK'}
                      </span>
                      <button type="button" onClick={() => setCoverImage("")} className="p-1.5 text-slate-300 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all shrink-0">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    </div>
                  )}

                  <div className="space-y-3">
                    <div className="relative">
                      <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                      <input
                        type="url"
                        placeholder="Paste cover image URL (https://...)"
                        value={coverImage.startsWith("data:") ? "" : coverImage}
                        onChange={(e) => setCoverImage(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">or</span>
                      <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                    </div>
                    <label className="block cursor-pointer">
                      <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-4 text-center hover:border-primary/50 hover:bg-primary/2 transition-all group">
                        <svg className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-1 group-hover:text-accent/40 transition-colors" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                        <p className="text-xs font-bold text-slate-500">Click to upload cover image</p>
                        <ImageSpecHint spec={IMAGE_SPECS.festivalCover} />
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const sizeError = checkImageFile(file, IMAGE_SPECS.festivalCover);
                          if (sizeError) {
                            setCoverImageError(sizeError);
                            e.target.value = "";
                            return;
                          }
                          setCoverImageError("");
                          setCoverImage(await readFileAsDataUrl(file));
                        }}
                      />
                    </label>
                    {coverImageError && <p className="text-[11px] text-red-500">{coverImageError}</p>}
                  </div>
                </div>

                <GalleryMediaSection
                  title="Gallery Images"
                  fileAccept="image/*"
                  uploadLabel="Click to upload photos"
                  linkPlaceholder="Paste an image URL..."
                  items={galleryImages}
                  isImage={true}
                  maxItems={GALLERY_MAX}
                  featuredIndexes={galleryFeaturedIdx}
                  featuredAuto={galleryFeaturedAuto}
                  featuredLimit={GALLERY_FEATURED_MAX}
                  onToggleFeatured={toggleGalleryFeatured}
                  onAddLink={(url) => setGalleryImages(prev => [...prev, url])}
                  onAddFiles={async (files) => {
                    const dataUrls = await Promise.all(files.map(readFileAsDataUrl));
                    setGalleryImages(prev => [...prev, ...dataUrls]);
                  }}
                  onRemove={(i) => setGalleryImages(prev => prev.filter((_, idx) => idx !== i))}
                  onReorder={(from, to) => setGalleryImages(prev => {
                    const next = [...prev];
                    const [moved] = next.splice(from, 1);
                    next.splice(to, 0, moved);
                    return next;
                  })}
                />

                {/* Sponsorships */}
                <div>
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sponsorships</p>
                      <p className="text-xs text-slate-400 mt-0.5">Add sponsor logos to display on your festival page (Optional)</p>
                    </div>
                    <button
                      type="button"
                      onClick={addSponsor}
                      className="px-3 py-1.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/10 text-xs font-bold text-accent flex items-center gap-1.5 transition-all shrink-0"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                      Add Sponsor
                    </button>
                  </div>

                  {sponsors.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-2">No sponsors added yet.</p>
                  ) : (
                    <div className="space-y-4">
                      {sponsors.map((sponsor, idx) => (
                        <div
                          key={sponsor.id}
                          draggable
                          onDragStart={() => setDraggedSponsorIndex(idx)}
                          onDragOver={e => e.preventDefault()}
                          onDrop={() => handleSponsorDrop(idx)}
                          onDragEnd={() => setDraggedSponsorIndex(null)}
                          className={`glass rounded-lg p-4 border transition-all ${draggedSponsorIndex === idx ? 'opacity-40 border-dashed border-primary bg-primary/5' : 'border-slate-200 dark:border-slate-700/80'}`}
                        >
                          <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-100 dark:border-slate-800/80">
                            <div className="flex items-center gap-1.5 text-slate-400 select-none">
                              <div className="cursor-grab active:cursor-grabbing hover:text-accent p-1">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" /></svg>
                              </div>
                              <span className="text-[10px] font-bold uppercase tracking-wider">Sponsor #{idx + 1}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => duplicateSponsor(sponsor.id)}
                                title="Duplicate Sponsor"
                                className="px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:border-primary/50 hover:text-accent transition-all"
                              >
                                Duplicate
                              </button>
                              <button
                                type="button"
                                onClick={() => removeSponsor(sponsor.id)}
                                className="p-1.5 text-slate-400 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all"
                                title="Remove Sponsor"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-4">
                            {/* Logo */}
                            <div className="w-16 h-16 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
                              {sponsor.logo ? (
                                <img src={sponsor.logo} alt="Sponsor logo" className="w-full h-full object-cover" />
                              ) : (
                                <svg className="w-6 h-6 text-slate-300 dark:text-slate-600" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" /></svg>
                              )}
                            </div>

                            <div className="flex-1 space-y-3">
                              <div>
                                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Sponsor Title <span className="font-normal text-slate-400">(Optional)</span></label>
                                <input
                                  type="text"
                                  placeholder="e.g. Acme Studios"
                                  value={sponsor.title}
                                  onChange={(e) => updateSponsor(sponsor.id, "title", e.target.value)}
                                  className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Sponsor Logo</label>
                                <div className="relative mb-1.5">
                                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                                  <input
                                    type="url"
                                    placeholder="Paste logo image URL (https://...)"
                                    value={sponsor.logo}
                                    onChange={(e) => updateSponsor(sponsor.id, "logo", e.target.value)}
                                    className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-4 py-2 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                                  />
                                </div>
                                <label className="block cursor-pointer">
                                  <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-4 text-center hover:border-primary/50 hover:bg-primary/2 transition-all group">
                                    <svg className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-1 group-hover:text-accent/40 transition-colors" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                                    <p className="text-xs font-bold text-slate-500">Click to upload logo image</p>
                                    <p className="text-[10px] text-slate-400 mt-0.5">{imageSpecHint(IMAGE_SPECS.logo)}</p>
                                  </div>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      e.target.value = "";
                                      const sizeError = file && checkImageFile(file, IMAGE_SPECS.logo);
                                      if (sizeError) { alert(sizeError); return; }
                                      if (file) updateSponsor(sponsor.id, "logo", await readFileAsDataUrl(file));
                                    }}
                                  />
                                </label>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </details>)}

            {/* ── Publish ── */}
            {tab === "publish" && (
              <div className="space-y-7">
                <section className="mf-session">
                  <div className="mf-row"><strong>{festivalName || "Untitled event"}</strong><button className="mf-link" type="button" onClick={()=>setPreview(!preview)}>{preview?"Close preview":"Preview festival"}</button></div>
                  {preview && <article className="mf-preview">
                    {coverImage && <img alt="" src={coverImage} className="w-full object-cover aspect-[3/1]"/>}
                    {festivalLogo && <img src={festivalLogo} alt="Festival logo" className="w-16 h-16 rounded-xl object-cover"/>}
                    <h3>{festivalName}</h3><p>{shortDescription}</p><p>{eventSubTypes.join(" · ")} · {eventMode}</p>
                    <p className="whitespace-pre-wrap">{about}</p>
                    {contactVisibility.email==="public" && <p>{contactEmail}</p>}
                    {promoVideo && webUrl(promoVideo,true) && <a href={promoVideo} target="_blank" rel="noopener noreferrer">Watch trailer ↗</a>}
                    {rules.map(rule=><p key={rule.id}>{rule.title} {rule.description}</p>)}
                  </article>}
                  {[
                    [eventSubTypes.join(", "),eventYearRunning && "Edition "+eventYearRunning,shortDescription].filter(Boolean).join(" · "),
                    eventMode==="physical"?"Physical event":eventMode==="online"?"Online event":"Manage only",
                    (eventMode==="physical"
                      ? (venues.map(v=>[v.name,v.address,v.city,v.region,v.country,v.postalCode].filter(Boolean).join(", ")).filter(Boolean).join(" · ") || "No venue details yet")
                      : (streamingPlatform==="builtin"
                        ? (videoConfigured ? "Bunny Stream" : "Bunny Stream (keys pending)")
                        : (externalStreamLinks.map(l=>l.provider??"External").join(", ") || "No streaming link yet")))
                      +" · Verification "+(festivalVerificationForMode?venueVerificationStatus:"not submitted"),
                    [
                      submissionOpenDate && `Opens ${submissionOpenDate}`,
                      ...deadlines.map(d=>[d.title,d.date].filter(Boolean).join(" ")).filter(Boolean),
                      notificationDate && `Notify ${notificationDate}`,
                      ...eventDates.map(d=>{
                        const span = [d.date, d.endDate && d.endDate !== d.date ? `– ${d.endDate}` : ""].filter(Boolean).join(" ");
                        const time = [d.timingFrom, d.timingTo].filter(Boolean).join("–");
                        return [d.title, span, time, d.date ? (d.timezone??timezone) : ""].filter(Boolean).join(" ");
                      }).filter(Boolean),
                      resultDate && `Results ${resultDate}`,
                    ].filter(Boolean).join(" · "),
                    currency+" · "+categories.map(c=>c.name+(isStandardPlan?" · Free":" "+[c.standardFee,c.proFee,c.premiumFee].join("/"))).join(", "),
                    questions.length+" questions · "+rules.length+" rules · "+attachments.length+" attachments",
                    [contactEmail,contactPhone,contactWebsite,festivalLogo && "Logo",coverImage && "Cover",galleryImages.length+" gallery images"].filter(Boolean).join(" · "),
                  ].map((summary,i)=><button type="button" className="mf-summary" key={i} onClick={()=>goToStep(i)}>
                    <strong>{festivalSteps[i][1]} ↗</strong><span>{summary||"Add details"}</span></button>)}
                  {festivalCreated && <a className="mf-link" href={"/festivals/"+publishedSlug} target="_blank" rel="noopener noreferrer">Open last saved festival page ↗</a>}
                </section>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Festival Page URL</p>
                  {festivalCreated && slugChangedOnce ? (
                    <>
                      <p className="text-xs text-slate-400 mb-3">You&apos;ve already used your one free URL change. Further changes require administrator review and approval before they go live.</p>
                      <div className="flex rounded-lg shadow-sm max-w-xl mb-2">
                        <span className="inline-flex items-center px-3.5 rounded-l-lg border border-r-0 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0">
                          boxofficezone.com/festivals/
                        </span>
                        <input
                          type="text"
                          disabled={!!pendingUrlChangeRequest}
                          value={tempFestivalUrl}
                          onChange={e => setTempFestivalUrl(e.target.value)}
                          className="flex-1 min-w-0 block w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-r-lg text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                        />
                      </div>
                      {tempFestivalUrl && (
                        <p className="text-[10px] text-slate-400 mt-1">
                          Preview: <span className="font-semibold text-accent underline font-mono">boxofficezone.com/festivals/{tempFestivalUrl.trim()}</span>
                        </p>
                      )}

                      {urlChangeError && <p className="text-[11px] text-red-500 mt-1">{urlChangeError}</p>}

                      {pendingUrlChangeRequest && (
                        <div className="mt-3 max-w-md p-3 bg-amber-500/10 dark:bg-amber-500/5 border border-amber-500/20 rounded-lg space-y-2">
                          <div className="flex items-start gap-2">
                            <svg className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <div className="text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                              <span className="font-bold text-amber-600 dark:text-amber-500 block">URL Change Request Pending</span>
                              Waiting for admin to approve change to <code className="font-bold text-slate-700 dark:text-slate-300">{pendingUrlChangeRequest}</code>.
                            </div>
                          </div>
                          <button
                            onClick={cancelFestivalUrlChange}
                            disabled={urlChangeBusy}
                            className="text-[10px] font-bold text-[#e22635] hover:underline text-left block disabled:opacity-50"
                          >
                            Cancel Change Request
                          </button>
                        </div>
                      )}

                      {!pendingUrlChangeRequest && tempFestivalUrl !== festivalUrl && (
                        <button
                          onClick={() => { if (tempFestivalUrl.trim()) submitFestivalUrlChange(tempFestivalUrl.trim()); }}
                          disabled={urlChangeBusy}
                          className="mt-3 max-w-md w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-500/90 text-white text-xs font-bold transition-all shadow-xs disabled:opacity-50"
                        >
                          {urlChangeBusy ? "Submitting…" : "Request Change"}
                        </button>
                      )}
                    </>
                  ) : festivalCreated && !slugChangedOnce ? (
                    <>
                      <p className="text-xs text-slate-400 mb-3">You can change your festival&apos;s URL <strong>one time</strong> for free — after that, further changes need admin approval. Check availability before saving.</p>
                      <div className="flex rounded-lg shadow-sm max-w-xl mb-2">
                        <span className="inline-flex items-center px-3.5 rounded-l-lg border border-r-0 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0">
                          boxofficezone.com/festivals/
                        </span>
                        <input
                          type="text"
                          value={tempFestivalUrl}
                          onChange={e => { setTempFestivalUrl(e.target.value); setSlugCheck(null); }}
                          className="flex-1 min-w-0 block w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-r-lg text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                        />
                      </div>

                      {tempFestivalUrl !== festivalUrl && (
                        <button
                          type="button"
                          onClick={() => checkSlugAvailability(tempFestivalUrl)}
                          disabled={!tempFestivalUrl.trim() || slugCheck?.checking}
                          className="px-3 py-1.5 rounded-lg border border-primary/25 bg-primary/5 hover:bg-primary/10 text-xs font-bold text-accent disabled:opacity-50 transition-all"
                        >
                          {slugCheck?.checking ? "Checking…" : "Check Availability"}
                        </button>
                      )}

                      {slugCheck && slugCheck.checkedValue === tempFestivalUrl.trim() && !slugCheck.checking && (
                        slugCheck.available ? (
                          <p className="text-[11px] font-bold text-[#1cac78] mt-2 flex items-center gap-1.5">
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                            Available — save your changes to confirm this URL.
                          </p>
                        ) : (
                          <div className="mt-2">
                            <p className="text-[11px] font-bold text-[#e22635]">That URL is already taken. Try one of these:</p>
                            <div className="flex flex-wrap gap-2 mt-1.5">
                              {slugCheck.suggestions.map(s => (
                                <button
                                  key={s}
                                  type="button"
                                  onClick={() => { setTempFestivalUrl(s); checkSlugAvailability(s); }}
                                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:border-primary/50 hover:text-accent transition-all"
                                >
                                  {s}
                                </button>
                              ))}
                            </div>
                          </div>
                        )
                      )}

                      {tempFestivalUrl && (
                        <p className="text-[10px] text-slate-400 mt-2">
                          Preview: <span className="font-semibold text-accent underline font-mono">boxofficezone.com/festivals/{tempFestivalUrl.trim()}</span>
                        </p>
                      )}

                      {urlChangeError && <p className="text-[11px] text-red-500 mt-2">{urlChangeError}</p>}

                      {tempFestivalUrl.trim() && tempFestivalUrl !== festivalUrl && (
                        <button
                          type="button"
                          onClick={() => submitFestivalUrlChange(tempFestivalUrl.trim())}
                          disabled={urlChangeBusy || (slugCheck?.checkedValue === tempFestivalUrl.trim() && !slugCheck.available)}
                          className="mt-3 max-w-md w-full py-2.5 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs font-bold transition-all shadow-xs disabled:opacity-50"
                        >
                          {urlChangeBusy ? "Saving…" : "Save URL"}
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="text-xs text-slate-400 mb-3">Leave this blank to auto-assign a URL from your festival&apos;s name once you save — if that name is already taken, a few digits get appended automatically.</p>
                      <div className="flex rounded-lg shadow-sm max-w-xl">
                        <span className="inline-flex items-center px-3.5 rounded-l-lg border border-r-0 border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0">
                          boxofficezone.com/festivals/
                        </span>
                        <input
                          type="text"
                          value={festivalUrl}
                          onChange={e => setFestivalUrl(e.target.value)}
                          placeholder="auto-generated from festival name"
                          className="flex-1 min-w-0 block w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-r-lg text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                        />
                      </div>
                    </>
                  )}
                </div>

                {/* Festival Visibility */}
                <div id="mf-visibility">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Festival Visibility</p>
                  {isStandardPlan && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1.5 mb-3">
                      <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="10" rx="2" /><path strokeLinecap="round" strokeLinejoin="round" d="M8 10V7a4 4 0 018 0v3" /></svg>
                      Standard (free) plan festivals can be Private, Draft, or Unlisted — not listed publicly and not visible on creator profiles. Share your festival link directly to collect submissions. <a href="/organizer-dashboard?section=upgrade" className="font-bold underline hover:no-underline">Upgrade</a> for Public and Creator Profile visibility.
                    </p>
                  )}
                  {!isStandardPlan && publishVerification.status === "pending" && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1.5 mb-3">
                      <svg className="w-3.5 h-3.5 shrink-0 animate-pulse" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      Organizer verification in progress — Public and Creator Profile will unlock once it&apos;s approved.{verificationWish && <> Your festival will then be set to <strong>{verificationWish === "public" ? "Public" : "Creator Profile"}</strong> automatically if it&apos;s ready.</>}
                    </p>
                  )}
                  {!isStandardPlan && publishVerification.status === "rejected" && (
                    <p className="text-[11px] text-[#e22635] flex items-center gap-1.5 mb-3">
                      <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                      Organizer verification was rejected{publishVerification.reviewNote ? `: ${publishVerification.reviewNote}` : "."} Click Public or Creator Profile to resubmit.
                    </p>
                  )}
                  {!isStandardPlan && publishVerification.status === "unverified" && (
                    <p className="text-[11px] text-accent flex items-center gap-1.5 mb-3">
                      <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      Public and Creator Profile visibility require organizer verification — an ID and proof of past festival work.
                    </p>
                  )}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    {([
                      { id: "public" as const, label: "Public", desc: "Visible to everyone", color: "#1cac78" },
                      { id: "unlisted" as const, label: "Unlisted", desc: "Only visible via direct link", color: "#f59e0b" },
                      { id: "private" as const, label: "Private", desc: "Only you can see it", color: "#e22635" },
                      { id: "draft" as const, label: "Draft", desc: "Not published yet", color: "#64748b" },
                      { id: "creator" as const, label: "Creator Profile", desc: "Visible to creators only", color: "#0177cf" },
                    ]).map(opt => {
                      const planLocked = isStandardPlan && !["unlisted", "private", "draft"].includes(opt.id);
                      const needsVerification = !planLocked && ["public", "creator"].includes(opt.id) && publishVerification.status !== "verified";
                      const locked = planLocked || needsVerification;
                      const active = visibility === opt.id;
                      return (
                        <button type="button" aria-pressed={active} key={opt.id}
                          onClick={() => planLocked
                            ? (window.location.href = "/organizer-dashboard?section=upgrade")
                            : needsVerification
                              ? (() => {
                                  const wish = opt.id as "public" | "creator";
                                  setVerificationWish(wish);
                                  // Already submitted: just update which visibility to apply on approval.
                                  if (publishVerification.status === "pending") {
                                    fetch("/api/v1/organizer/verification", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestedVisibility: wish }) }).catch(() => {});
                                  }
                                  setShowPublishVerificationModal(true);
                                })()
                              : setVisibility(opt.id)}
                          style={active && !locked ? { borderColor: opt.color, backgroundColor: `${opt.color}0d` } : undefined}
                          className={`relative p-3.5 rounded-lg border-2 text-center cursor-pointer transition-all ${locked ? "opacity-50 cursor-not-allowed border-slate-200 dark:border-slate-800" : active ? "" : "border-slate-200 dark:border-slate-700 hover:border-primary/40 hover:bg-primary/3"}`}>
                          {locked && (
                            <svg className="w-3 h-3 text-slate-400 absolute top-2 right-2" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="10" rx="2" /><path strokeLinecap="round" strokeLinejoin="round" d="M8 10V7a4 4 0 018 0v3" /></svg>
                          )}
                          <p className="text-xs font-black mb-1.5" style={{ color: locked ? undefined : opt.color }}>{opt.label}</p>
                          <p className="text-[10px] text-slate-400 leading-snug">{planLocked ? "Requires plan upgrade" : needsVerification ? "Requires verification" : opt.desc}</p>
                        </button>
                      );
                    })}
                  </div>

                  {storedVisibility==="public" && (
                    <>
                      {approvalStatus === "pending" && (
                        <p className="mt-3 text-[11px] font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                          <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                          Under review — your festival will appear publicly once approved.
                        </p>
                      )}
                      {approvalStatus === "rejected" && (
                        <p className="mt-3 text-[11px] font-semibold text-[#e22635] flex items-center gap-1.5">
                          <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                          Your submission was rejected{rejectionReason ? `: ${rejectionReason}` : "."} Edit and save to resubmit for review.
                        </p>
                      )}
                    </>
                  )}
                </div>

                <div className="mf-row">
                  {isPublished && <a href={"/festivals/"+publishedSlug} target="_blank" rel="noopener noreferrer" className="mf-link">View festival ↗</a>}
                  <button type="button" className="mf-primary" disabled={saving||publishBlocked} onClick={()=>{
                    if(publicNow && !wouldPublish && !window.confirm("This will take the festival offline. Continue?")) return;
                    void handleSave();
                  }}>{saving?"Saving…":wouldPublish?(publicNow?"Save changes":"Publish festival"):visibility==="private"?"Save private festival":"Save festival draft"}</button>
                </div>

                {publishBlocked && festivalQuota && (
                  <div className="mt-3 rounded-lg border border-[#e22635]/30 bg-[#e22635]/5 px-4 py-3 text-xs text-[#e22635] font-semibold">
                    Your {planLabel} plan allows {festivalQuota.limit} {quotaNoun} to be published{quotaWithin}, and you&apos;ve published {festivalQuota.used}. Switch visibility to Draft to keep building it, then upgrade your plan or wait until your next plan period to publish.
                  </div>
                )}

                {showPublishVerificationModal && (
                  <OrgPublishVerificationModal
                    state={publishVerification}
                    onClose={() => setShowPublishVerificationModal(false)}
                    onSubmitted={loadPublishVerification}
                    requestedVisibility={verificationWish ?? undefined}
                  />
                )}

                {festivalCreated && (
                  <div className="pt-6 mt-6 border-t border-[#e22635]/20">
                    <p className="text-[10px] font-black text-[#e22635] uppercase tracking-widest mb-2">Danger Zone</p>
                    <div className="flex items-start justify-between gap-4 flex-wrap p-4 rounded-lg border border-[#e22635]/20 bg-[#e22635]/5">
                      <div>
                        <p className="text-sm font-bold text-slate-800 dark:text-white">Start New Festival / Workshop</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-lg">
                          Archives this edition&apos;s submissions, tickets, judges, and screening data into a downloadable backup, then wipes it so you can start the next edition fresh. Your festival / Workshop configuration (name, categories, deadlines, venues, etc.) stays as a template.
                        </p>
                        {festivalQuota && (
                          <p className={`text-xs mt-2 font-semibold ${festivalQuota.canStart ? "text-slate-500 dark:text-slate-400" : "text-[#e22635]"}`}>
                            {festivalQuota.unlimited
                              ? `${planLabel} plan · unlimited festivals / Workshops · ${festivalQuota.used} published${quotaWithinDash}`
                              : festivalQuota.canStart
                                ? `${planLabel} plan · ${festivalQuota.remaining} of ${festivalQuota.limit} ${quotaNoun} left to publish${quotaWithinDash}`
                                : `${planLabel} plan limit reached — ${festivalQuota.used}/${festivalQuota.limit} ${quotaNoun} published${quotaWithinDash}. You can still archive this one and build the next edition as a draft, but publishing it needs a plan upgrade or your next plan period.`}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => { setArchiveConfirmChecked(false); setArchiveEditionLabel(""); setArchiveError(""); setShowArchiveModal(true); }}
                        className="text-xs font-bold px-4 py-2.5 rounded-lg border border-[#e22635]/40 text-[#e22635] hover:bg-[#e22635]/10 transition-all shrink-0 whitespace-nowrap disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-not-allowed"
                      >
                        Start New Festival
                      </button>
                    </div>
                  </div>
                )}

                {showArchiveModal && (
                  <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
                    <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={() => !archiving && !archiveSuccess && setShowArchiveModal(false)} />
                    <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                      {archiveSuccess ? (
                        <div className="px-6 py-8 text-center space-y-2">
                          <div className="w-12 h-12 rounded-full bg-[#1cac78]/10 text-[#1cac78] flex items-center justify-center mx-auto">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                          </div>
                          <p className="text-sm font-bold text-slate-800 dark:text-white">Festival archived — starting fresh</p>
                          <p className="text-xs text-slate-400">Taking you to Festival History…</p>
                        </div>
                      ) : (
                        <>
                          <div className="px-6 pt-6 pb-2">
                            <h2 className="text-base font-black text-slate-900 dark:text-white">Start a new festival?</h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                              This will permanently delete, for this festival:
                            </p>
                            <ul className="text-xs text-slate-500 dark:text-slate-400 mt-2 list-disc pl-4 space-y-0.5">
                              <li>All submissions and their reviews/scores</li>
                              <li>All judges and judging assignments</li>
                              <li>All ticket orders, attendees, and ticket types</li>
                              <li>All online screening videos and playlists</li>
                              <li>Donations, audience votes, and published results</li>
                            </ul>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                              A full backup of this data will be saved and stays downloadable from <span className="font-bold">Festival History</span>. Your festival&apos;s name, categories, deadlines, venues, and other configuration are kept as-is.
                            </p>

                            <div className="mt-3">
                              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">Edition label (optional)</label>
                              <input
                                value={archiveEditionLabel}
                                onChange={(e) => setArchiveEditionLabel(e.target.value)}
                                placeholder="e.g. 2025 Edition"
                                className={inp}
                              />
                            </div>

                            <label className="flex items-start gap-2 mt-4 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={archiveConfirmChecked}
                                onChange={(e) => setArchiveConfirmChecked(e.target.checked)}
                                className="mt-0.5 w-4 h-4 accent-[#e22635] cursor-pointer shrink-0"
                              />
                              <span className="text-xs text-slate-600 dark:text-slate-300">
                                I understand this festival&apos;s submissions, tickets, and screening data will be permanently deleted (a backup will be saved).
                              </span>
                            </label>

                            {archiveError && <p className="text-xs text-[#e22635] mt-2">{archiveError}</p>}
                          </div>
                          <div className="px-6 py-4 flex gap-2.5">
                            <button
                              type="button"
                              disabled={archiving}
                              onClick={() => setShowArchiveModal(false)}
                              className="flex-1 text-xs font-bold px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 disabled:opacity-50 transition-all"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={archiving || !archiveConfirmChecked}
                              onClick={handleArchiveAndReset}
                              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-black text-white shadow-md transition-all bg-[#e22635] hover:bg-[#c81f2c] disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              {archiving ? "Archiving…" : "Delete & Start New"}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            </fieldset>
            <div className="mf-actions">
              <button type="button" className="mf-secondary" disabled={!activeStepIndex||saving} onClick={()=>goToStep(activeStepIndex-1)}><ChevronLeft size={15}/> Previous</button>
              {tab!=="publish" && <>
                <button type="button" className="mf-link" disabled={saving} onClick={()=>tab==="format" && !formatChosen?showIssue({step:"format",field:"format",message:"Choose a format."}):goToStep(activeStepIndex+1)}>Next <ChevronRight size={15}/></button>
                {canManageFestival && <button type="button" className="mf-primary" disabled={saving || draft.status==="saving"} onClick={async()=>{
                  const issue=issues.find(i=>i.step===tab && i.field!=="verify");
                  if (issue) {showIssue(issue);return;}
                  if (await draft.saveDraft(festivalSteps[activeStepIndex+1][0])) goToStep(activeStepIndex+1);
                }}>Save & continue <ChevronRight size={15}/></button>}
              </>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Submission Form Builder — persisted per-festival via /api/v1/organizer/submission-form ──
   A separate, creator-facing form from the Judging Form in
   OrgManageJudgesPanel.tsx (that one is the judge's scoring-time questions
   about the project; this one is the organizer's own extra questions asked
   of the creator at submission time, e.g. "which school is this for"). */
const SUBMISSION_FIELD_TYPES: { id: SubmissionQuestionType; label: string }[] = [
  { id: "text", label: "Text (Single Line)" },
  { id: "paragraph", label: "Paragraph" },
  { id: "yes_no", label: "Yes / No" },
  { id: "dropdown", label: "Dropdown" },
  { id: "checkbox", label: "Checkbox" },
];

function SubmissionFormBuilder({questions,setQuestions}:{questions:SubmissionCustomQuestion[];setQuestions:React.Dispatch<React.SetStateAction<SubmissionCustomQuestion[]>>}) {
  const [newFieldType, setNewFieldType] = useState<SubmissionQuestionType>("text");

  const inp = "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
  const lbl = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";

  const Toggle = ({ on, onToggle }: { on: boolean; onToggle: () => void }) => (
    <button
      type="button"
      onClick={onToggle}
      className={`relative w-9 h-5 rounded-full transition-colors shrink-0 ${on ? "bg-primary" : "bg-slate-200 dark:bg-slate-700"}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${on ? "translate-x-4" : ""}`} />
    </button>
  );

  const addQuestion = () => setQuestions((p) => [...p, { id: crypto.randomUUID(), type: newFieldType, label: "", options: [""], required: false }]);
  const removeQuestion = (id: string) => setQuestions((p) => p.filter((q) => q.id !== id));
  const updateQuestion = <K extends keyof SubmissionCustomQuestion>(id: string, field: K, value: SubmissionCustomQuestion[K]) =>
    setQuestions((p) => p.map((q) => (q.id === id ? { ...q, [field]: value } : q)));
  const addOption = (id: string) => setQuestions((p) => p.map((q) => (q.id === id ? { ...q, options: [...q.options, ""] } : q)));
  const updateOption = (id: string, idx: number, val: string) =>
    setQuestions((p) => p.map((q) => (q.id === id ? { ...q, options: q.options.map((o, i) => (i === idx ? val : o)) } : q)));
  const removeOption = (id: string, idx: number) =>
    setQuestions((p) => p.map((q) => (q.id === id ? { ...q, options: q.options.filter((_, i) => i !== idx) } : q)));

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Submission Form</p>
        <p className="text-xs text-slate-400 mt-0.5">
          Ask creators anything you need alongside their entry — e.g. which school a student film is for. Shown after they pick a category, before it&apos;s added to their cart.
        </p>
      </div>

      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <select
            value={newFieldType}
            onChange={(e) => setNewFieldType(e.target.value as SubmissionQuestionType)}
            className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-700 dark:text-white focus:outline-none focus:border-primary transition-all"
          >
            {SUBMISSION_FIELD_TYPES.map((ft) => <option key={ft.id} value={ft.id}>{ft.label}</option>)}
          </select>
          <button type="button" onClick={addQuestion} className="btn-ghost text-[11px] px-3 py-1.5 flex items-center gap-1 shrink-0">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
            Add Question
          </button>
        </div>
      </div>

      {questions.length === 0 && (
        <div className="text-center py-8 rounded-xl border border-dashed border-slate-200 dark:border-slate-700">
          <svg className="w-8 h-8 text-slate-300 mx-auto mb-2" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          <p className="text-xs text-slate-400">No submission questions yet — select a type above and click Add Question.</p>
        </div>
      )}

      <div className="space-y-3">
        {questions.map((q) => (
          <div key={q.id} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{SUBMISSION_FIELD_TYPES.find((f) => f.id === q.type)?.label}</span>
              <button type="button" onClick={() => removeQuestion(q.id)} className="p-1 text-slate-300 hover:text-[#e22635] rounded transition-all">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <input type="text" value={q.label} onChange={(e) => updateQuestion(q.id, "label", e.target.value)} className={inp} placeholder="Question label" />
            {(q.type === "dropdown" || q.type === "checkbox") && (
              <div className="space-y-2">
                <label className={lbl}>Options</label>
                {q.options.map((opt, oi) => (
                  <div key={oi} className="flex gap-2">
                    <input type="text" value={opt} onChange={(e) => updateOption(q.id, oi, e.target.value)} className={inp} placeholder={`Option ${oi + 1}`} />
                    {q.options.length > 1 && (
                      <button type="button" onClick={() => removeOption(q.id, oi)} className="p-1.5 text-slate-300 hover:text-[#e22635] rounded-lg transition-all">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    )}
                  </div>
                ))}
                <button type="button" onClick={() => addOption(q.id)} className="btn-ghost text-[11px] px-3 py-1 flex items-center gap-1">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                  Add Option
                </button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Toggle on={q.required} onToggle={() => updateQuestion(q.id, "required", !q.required)} />
              <span className="text-xs text-slate-500">Required</span>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
