"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Info,
  LockKeyhole,
  Paperclip,
  Plus,
  Save,
  Ticket,
  Trash2,
  X,
} from "lucide-react";
import { SkeletonList } from "./Skeleton";
import type { FieldState } from "@/lib/ticket-form-config";
import "./festival-wizard.css";

interface ProgramFile {
  id: number;
  dbId: string | null;
  name: string;
  fileName: string;
  fileUrl: string;
}

interface VenueTimeOption {
  id: string;
  venueId: string | null;
  venueName: string;
  title: string;
  date: string;
  timingFrom: string;
  timingTo: string;
}

interface TicketFeature {
  id: number;
  text: string;
}

interface TicketOption {
  id: number;
  dbId: string | null;
  name: string;
  date: string;
  time: string;
  venueTimeIds: string[];
  type: "free" | "paid" | "donation";
  description: string;
  features: TicketFeature[];
  price: string;
  quantity: string;
  salesStart: string;
  salesEnd: string;
  showRemaining: boolean;
  absorbFees: boolean;
  attendeeInfo: string;
}

interface CustomField {
  id: string;
  type: "text" | "paragraph" | "yes_no" | "dropdown" | "checkbox";
  label: string;
  options: string[];
  required: boolean;
}

type TicketStepId = "festival-details" | "ticket-details" | "custom-form" | "publish";

interface StepIssue {
  step: TicketStepId;
  message: string;
  ticketId?: number;
  focusId?: string;
}

const TICKET_STEPS: [TicketStepId, string, string][] = [
  ["festival-details", "Festival details", "Review the linked event and attach optional schedules or brochures."],
  ["ticket-details", "Ticket details", "Set ticket options, venues or sessions, pricing, inventory, and sales dates."],
  ["custom-form", "Custom form", "Choose what attendee information to collect during ticket checkout."],
  ["publish", "Publish", "Verify your ticket URL, synced festival visibility, and save your lineup."],
];

const TICKET_TYPES: { id: TicketOption["type"]; label: string; desc: string }[] = [
  { id: "paid", label: "Paid", desc: "Set a fixed price per ticket" },
  { id: "free", label: "Free", desc: "No charge for attendees" },
];

const LOCKED_FORM_FIELDS = ["Full Name", "Email"];
const TOGGLE_FORM_FIELDS: { key: "phone" | "address" | "gender" | "dateOfBirth"; label: string }[] = [
  { key: "phone", label: "Phone Number" },
  { key: "address", label: "Address" },
  { key: "gender", label: "Gender" },
  { key: "dateOfBirth", label: "Date of Birth" },
];
const FIELD_TYPES: { id: CustomField["type"]; label: string }[] = [
  { id: "text", label: "Text (Single Line)" },
  { id: "paragraph", label: "Paragraph" },
  { id: "yes_no", label: "Yes / No" },
  { id: "dropdown", label: "Dropdown" },
  { id: "checkbox", label: "Checkbox" },
];

const FIELD_STATE_ORDER: FieldState[] = ["disabled", "optional", "required"];
const FIELD_STATE_LABEL: Record<FieldState, string> = {
  disabled: "Disabled",
  optional: "Optional",
  required: "Required",
};
const FIELD_STATE_BADGE: Record<FieldState, string> = {
  disabled: "bg-slate-200/70 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300",
  optional: "bg-primary/10 text-accent",
  required: "bg-rose-500/12 text-rose-600 dark:text-rose-300",
};

const VISIBILITY_LABEL: Record<string, string> = {
  public: "Public",
  private: "Private",
  draft: "Draft",
  unlisted: "Unlisted",
  creator: "Creator Only",
};

const MAX_PROGRAM_FILE_BYTES = 6 * 1024 * 1024;

function salesWindowHint(salesStart: string, salesEnd: string): { text: string; tone: "live" | "scheduled" | "closed" | "invalid" } {
  const now = Date.now();
  const start = salesStart ? new Date(salesStart).getTime() : null;
  const end = salesEnd ? new Date(salesEnd).getTime() : null;
  if (start && end && start >= end) {
    return { text: "Sales end must be after sales start.", tone: "invalid" };
  }
  const fmt = (s: string) => new Date(s).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  if (start && now < start) return { text: `Hidden until ${fmt(salesStart)}, then lists automatically`, tone: "scheduled" };
  if (end && now > end) return { text: `Sales closed ${fmt(salesEnd)} — no longer listed`, tone: "closed" };
  if (!start && !end) return { text: "Lists as soon as the festival is published, with no close date", tone: "live" };
  if (end) return { text: `Listed now — sales close ${fmt(salesEnd)}`, tone: "live" };
  return { text: "Listed now, with no close date", tone: "live" };
}

function formatSlotLabel(opt: VenueTimeOption) {
  const dateLabel = opt.date
    ? new Date(`${opt.date}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : "Date TBD";
  const timeLabel = opt.timingFrom ? ` · ${opt.timingFrom}${opt.timingTo ? ` – ${opt.timingTo}` : ""}` : "";
  return { dateLabel, timeLabel };
}

function buildSnapshot(
  tickets: TicketOption[],
  programs: ProgramFile[],
  collectFrom: "buyer" | "creator" | "both",
  enabledFields: Record<"phone" | "address" | "gender" | "dateOfBirth", FieldState>,
  customFields: CustomField[],
) {
  return JSON.stringify({
    tickets: tickets.map((t) => ({
      dbId: t.dbId,
      name: t.name,
      date: t.date,
      time: t.time,
      venueTimeIds: [...t.venueTimeIds].sort(),
      type: t.type,
      description: t.description,
      features: t.features.map((f) => f.text.trim()),
      price: t.price,
      quantity: t.quantity,
      salesStart: t.salesStart,
      salesEnd: t.salesEnd,
      showRemaining: t.showRemaining,
      absorbFees: t.absorbFees,
    })),
    programs: programs.map((p) => ({
      dbId: p.dbId,
      name: p.name,
      fileName: p.fileName,
      fileUrlLen: p.fileUrl.length,
    })),
    collectFrom,
    enabledFields,
    customFields,
  });
}

interface Props {
  onBack?: () => void;
}

export default function OrgCreateTicketPanel({ onBack }: Props) {
  const [tab, setTab] = useState<TicketStepId>("festival-details");
  const [saved, setSaved] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [hasSavedTickets, setHasSavedTickets] = useState(false);
  const [baselineSnapshot, setBaselineSnapshot] = useState<string | null>(null);
  const headingRef = useRef<HTMLDivElement>(null);

  // Paid ticket types + BoxOfficeZone fee are Pro/Premium only.
  const [canSellPaid, setCanSellPaid] = useState(true);
  const [ticketFeePct, setTicketFeePct] = useState(0);

  // ── Festival Details ──
  const [eventName, setEventName] = useState("");
  const [isOnline, setIsOnline] = useState(false);
  const [festivalVisibility, setFestivalVisibility] = useState<string | null>(null);
  const [venueTimeOptions, setVenueTimeOptions] = useState<VenueTimeOption[]>([]);
  const [currency, setCurrency] = useState("USD ($)");
  const [programs, setPrograms] = useState<ProgramFile[]>([{ id: 1, dbId: null, name: "", fileName: "", fileUrl: "" }]);
  const [programError, setProgramError] = useState<string | null>(null);

  // ── Ticket Details ──
  const [tickets, setTickets] = useState<TicketOption[]>([{
    id: 1, dbId: null, name: "", date: "", time: "", venueTimeIds: [], type: "paid", description: "",
    features: [{ id: 1, text: "" }], price: "", quantity: "",
    salesStart: "", salesEnd: "", showRemaining: false,
    absorbFees: true, attendeeInfo: "",
  }]);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [expandedTicket, setExpandedTicket] = useState<number>(1);
  const [venueDropdownOpen, setVenueDropdownOpen] = useState<number | null>(null);
  const venueDropdownRef = useRef<HTMLDivElement>(null);
  const [collapsedVenueGroups, setCollapsedVenueGroups] = useState<Record<string, boolean>>({});

  // ── Custom Form ──
  const [collectFrom, setCollectFrom] = useState<"buyer" | "creator" | "both">("buyer");
  const [enabledFields, setEnabledFields] = useState<Record<"phone" | "address" | "gender" | "dateOfBirth", FieldState>>({
    phone: "optional", address: "disabled", gender: "disabled", dateOfBirth: "disabled",
  });
  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [newFieldType, setNewFieldType] = useState<CustomField["type"]>("text");

  // ── Real Discount Code Count ──
  const [activeTicketDiscounts, setActiveTicketDiscounts] = useState<number | null>(null);

  // ── Publish / Ticket URL ──
  const [ticketUrl, setTicketUrl] = useState("");
  const [tempTicketUrl, setTempTicketUrl] = useState("");
  const [ticketUrlChangedOnce, setTicketUrlChangedOnce] = useState(false);
  const [pendingTicketUrlRequest, setPendingTicketUrlRequest] = useState<string | null>(null);
  const [ticketUrlBusy, setTicketUrlBusy] = useState(false);
  const [ticketUrlError, setTicketUrlError] = useState("");
  const [copiedUrl, setCopiedUrl] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [saving, setSaving] = useState(false);

  const inp = "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
  const lbl = "block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5";
  const currencySymbol = currency.match(/\(([^)]+)\)/)?.[1] ?? "$";
  const activeStepIndex = TICKET_STEPS.findIndex(([id]) => id === tab);

  useEffect(() => {
    if (venueDropdownOpen === null) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (venueDropdownRef.current && !venueDropdownRef.current.contains(e.target as Node)) {
        setVenueDropdownOpen(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [venueDropdownOpen]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [typesRes, mineRes, discountRes] = await Promise.all([
          fetch("/api/v1/organizer/tickets/types"),
          fetch("/api/v1/organizer/festivals/mine"),
          fetch("/api/v1/organizer/discount-codes").catch(() => null),
        ]);
        if (cancelled) return;

        if (!typesRes.ok) {
          const body = await typesRes.json().catch(() => null);
          setLoadError(body?.error?.message ?? "Couldn't load ticket configuration.");
        }

        const json = await typesRes.json().catch(() => ({ data: { tickets: [] } }));
        if (cancelled) return;
        const paidAllowed = json.data?.canSellPaid ?? true;
        setCanSellPaid(paidAllowed);
        setTicketFeePct(json.data?.ticketFeePct ?? 0);

        const rows = (json.data?.tickets ?? []) as Array<{
          id: string; name: string; type: string; description: string; features?: string[]; date: string; time: string;
          price: string; quantity: number; salesStart: string; salesEnd: string;
          showRemaining: boolean; absorbFees: boolean;
          venueSlots: { venueId: string | null; date: string; time: string; timeTo: string }[];
        }>;
        const programRows = (json.data?.programs ?? []) as Array<{ id: string; name: string; fileName: string; fileUrl: string }>;
        const loadedFormConfig = json.data?.formConfig as {
          collectFrom?: "buyer" | "creator" | "both";
          enabledFields?: Partial<Record<"phone" | "address" | "gender" | "dateOfBirth", FieldState>>;
          customQuestions?: CustomField[];
        } | null;

        let nextCollectFrom: "buyer" | "creator" | "both" = "buyer";
        let nextEnabledFields: Record<"phone" | "address" | "gender" | "dateOfBirth", FieldState> = {
          phone: "optional", address: "disabled", gender: "disabled", dateOfBirth: "disabled",
        };
        let nextCustomFields: CustomField[] = [];
        if (loadedFormConfig) {
          if (loadedFormConfig.collectFrom) nextCollectFrom = loadedFormConfig.collectFrom;
          const ef = loadedFormConfig.enabledFields ?? {};
          nextEnabledFields = {
            phone: ef.phone ?? "disabled",
            address: ef.address ?? "disabled",
            gender: ef.gender ?? "disabled",
            dateOfBirth: ef.dateOfBirth ?? "disabled",
          };
          if (loadedFormConfig.customQuestions) nextCustomFields = loadedFormConfig.customQuestions;
        }
        setCollectFrom(nextCollectFrom);
        setEnabledFields(nextEnabledFields);
        setCustomFields(nextCustomFields);

        const nextPrograms: ProgramFile[] = programRows.length
          ? programRows.map((p, i) => ({ id: i + 1, dbId: p.id, name: p.name, fileName: p.fileName, fileUrl: p.fileUrl }))
          : [{ id: 1, dbId: null, name: "", fileName: "", fileUrl: "" }];
        setPrograms(nextPrograms);

        const nextTickets: TicketOption[] = rows.length
          ? rows.map((t, i) => ({
              id: i + 1,
              dbId: t.id,
              name: t.name,
              date: t.date,
              time: t.time,
              venueTimeIds: t.venueSlots.map((s) => `${s.venueId ?? "online"}::${s.date}::${s.time ?? ""}`),
              type: paidAllowed ? ((t.type as TicketOption["type"]) ?? "paid") : "free",
              description: t.description,
              features: t.features?.length ? t.features.map((text: string, fi: number) => ({ id: fi + 1, text })) : [{ id: 1, text: "" }],
              price: String(t.price ?? ""),
              quantity: String(t.quantity ?? ""),
              salesStart: t.salesStart,
              salesEnd: t.salesEnd,
              showRemaining: t.showRemaining,
              absorbFees: t.absorbFees,
              attendeeInfo: "",
            }))
          : [{
              id: 1, dbId: null, name: "", date: "", time: "", venueTimeIds: [],
              type: paidAllowed ? "paid" : "free", description: "",
              features: [{ id: 1, text: "" }], price: "", quantity: "",
              salesStart: "", salesEnd: "", showRemaining: false,
              absorbFees: true, attendeeInfo: "",
            }];

        setTickets(nextTickets);
        setHasSavedTickets(rows.length > 0);
        setExpandedTicket(nextTickets[0]?.id ?? 1);
        setBaselineSnapshot(buildSnapshot(nextTickets, nextPrograms, nextCollectFrom, nextEnabledFields, nextCustomFields));

        const mineJson = await mineRes.json().catch(() => ({ data: null }));
        if (cancelled) return;
        const f = mineJson.data;
        if (f) {
          setEventName(f.name ?? "");
          setIsOnline(!!f.isOnline);
          setFestivalVisibility(typeof f.visibility === "string" ? f.visibility : null);
          setCurrency(f.currency ?? "USD ($)");
          const dates = (f.eventDates ?? []) as { id: string; title: string | null; date: string | null; timingFrom: string | null; timingTo: string | null }[];
          const venues = (f.venues ?? []) as { id: string; name: string; assignedDates: string[] }[];
          const opts: VenueTimeOption[] = f.isOnline
            ? dates.map((ed) => {
                const date = ed.date ? ed.date.slice(0, 10) : "";
                return {
                  id: `online::${date}::${ed.timingFrom ?? ""}`,
                  venueId: null,
                  venueName: "Online",
                  title: ed.title ?? "",
                  date,
                  timingFrom: ed.timingFrom ?? "",
                  timingTo: ed.timingTo ?? "",
                };
              })
            : venues.flatMap((v) =>
                (v.assignedDates ?? [])
                  .map((edId: string): VenueTimeOption | null => {
                    const ed = dates.find((x) => x.id === edId);
                    if (!ed) return null;
                    const date = ed.date ? ed.date.slice(0, 10) : "";
                    return {
                      id: `${v.id}::${date}::${ed.timingFrom ?? ""}`,
                      venueId: v.id,
                      venueName: v.name || "Unnamed Venue",
                      title: ed.title ?? "",
                      date,
                      timingFrom: ed.timingFrom ?? "",
                      timingTo: ed.timingTo ?? "",
                    };
                  })
                  .filter((o): o is VenueTimeOption => !!o),
              );
          setVenueTimeOptions(opts);
        }

        if (discountRes && discountRes.ok) {
          const dj = await discountRes.json().catch(() => null);
          if (cancelled) return;
          const list = Array.isArray(dj?.data) ? (dj.data as Array<{ status?: string; raw?: { appliesTo?: string } }>) : null;
          if (list) {
            setActiveTicketDiscounts(
              list.filter((c) => c.status === "Active" && (c.raw?.appliesTo === "tickets" || c.raw?.appliesTo === "both")).length,
            );
          }
        }
      } catch {
        if (!cancelled) setLoadError("Couldn't reach the server. Check your connection and try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    fetch("/api/v1/organizer/festivals/ticket-url-change-request")
      .then((res) => res.json())
      .then((json) => {
        const state = json.data;
        if (!state) return;
        setTicketUrl(state.currentValue ?? "");
        setTempTicketUrl(state.currentValue ?? "");
        setTicketUrlChangedOnce(!!state.changedOnce);
        setPendingTicketUrlRequest(state.pending?.requestedValue ?? null);
      })
      .catch(() => {});
  }, []);

  const currentSnapshot = useMemo(
    () => buildSnapshot(tickets, programs, collectFrom, enabledFields, customFields),
    [tickets, programs, collectFrom, enabledFields, customFields],
  );
  const isDirty = baselineSnapshot !== null && currentSnapshot !== baselineSnapshot;

  const issues = useMemo<StepIssue[]>(() => {
    const list: StepIssue[] = [];
    for (let i = 0; i < tickets.length; i++) {
      const t = tickets[i];
      const label = t.name.trim() || `Ticket ${i + 1}`;
      if (!t.name.trim()) {
        list.push({ step: "ticket-details", message: `Enter a name for ticket option ${i + 1}.`, ticketId: t.id, focusId: `mt-ticket-name-${t.id}` });
      }
      if (t.type !== "free" && Number(t.price) < 0) {
        list.push({ step: "ticket-details", message: `"${label}" price can't be negative.`, ticketId: t.id, focusId: `mt-ticket-price-${t.id}` });
      }
      if (Number(t.quantity) < 0) {
        list.push({ step: "ticket-details", message: `"${label}" quantity can't be negative.`, ticketId: t.id, focusId: `mt-ticket-qty-${t.id}` });
      }
      if (t.salesStart && t.salesEnd && new Date(t.salesStart).getTime() >= new Date(t.salesEnd).getTime()) {
        list.push({ step: "ticket-details", message: `"${label}": sales end must be after sales start.`, ticketId: t.id, focusId: `mt-ticket-end-${t.id}` });
      }
    }
    for (let i = 0; i < customFields.length; i++) {
      const cf = customFields[i];
      if (!cf.label.trim()) {
        list.push({ step: "custom-form", message: `Enter a question label for custom question ${i + 1}.`, focusId: `mt-cf-label-${cf.id}` });
      }
      if ((cf.type === "dropdown" || cf.type === "checkbox") && cf.options.every((o) => !o.trim())) {
        list.push({ step: "custom-form", message: `Add at least one option for "${cf.label.trim() || `custom question ${i + 1}`}".`, focusId: `mt-cf-label-${cf.id}` });
      }
    }
    return list;
  }, [tickets, customFields]);

  const ticketIssuesById = useMemo(() => {
    const map: Record<number, string[]> = {};
    for (const issue of issues) {
      if (issue.ticketId != null) {
        map[issue.ticketId] = [...(map[issue.ticketId] ?? []), issue.message];
      }
    }
    return map;
  }, [issues]);

  const completedSteps = useMemo(() => {
    const done = new Set<TicketStepId>();
    if (eventName.trim().length > 0 || programs.some((p) => p.name.trim() || p.fileUrl)) {
      done.add("festival-details");
    }
    if (tickets.length > 0 && tickets.every((t) => t.name.trim()) && !issues.some((i) => i.step === "ticket-details")) {
      done.add("ticket-details");
    }
    if (customFields.length > 0 && !issues.some((i) => i.step === "custom-form")) {
      done.add("custom-form");
    }
    if (hasSavedTickets && !isDirty && issues.length === 0) {
      done.add("publish");
    }
    return done;
  }, [eventName, programs, tickets, customFields, hasSavedTickets, isDirty, issues]);

  // Applicable progress denominator keeps optional Custom Form out when empty.
  const applicableSteps: TicketStepId[] = customFields.length > 0
    ? ["festival-details", "ticket-details", "custom-form", "publish"]
    : ["festival-details", "ticket-details", "publish"];
  const doneApplicable = applicableSteps.filter((id) => completedSteps.has(id)).length;
  const progress = Math.round((doneApplicable / applicableSteps.length) * 100);

  const goToStep = (index: number) => {
    const target = TICKET_STEPS[Math.max(0, Math.min(TICKET_STEPS.length - 1, index))];
    setTab(target[0]);
    setVenueDropdownOpen(null);
    requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: false }));
  };

  const showIssue = (issue: StepIssue) => {
    setShowErrors(true);
    setTab(issue.step);
    if (issue.ticketId != null) setExpandedTicket(issue.ticketId);
    setTimeout(() => {
      if (issue.focusId) {
        const el = document.getElementById(issue.focusId);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        if (el instanceof HTMLElement) el.focus();
      } else {
        headingRef.current?.focus();
      }
    }, 60);
  };

  const submitTicketUrlChange = async (value: string) => {
    setTicketUrlBusy(true);
    setTicketUrlError("");
    try {
      const res = await fetch("/api/v1/organizer/festivals/ticket-url-change-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestedValue: value }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setTicketUrlError(json?.error?.message ?? "Couldn't submit that URL change.");
        return;
      }
      if (json.data.outcome === "applied") {
        setTicketUrl(json.data.value);
        setTempTicketUrl(json.data.value);
        setTicketUrlChangedOnce(true);
      } else if (json.data.outcome === "requested") {
        setPendingTicketUrlRequest(json.data.value);
      }
    } catch {
      setTicketUrlError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setTicketUrlBusy(false);
    }
  };

  const cancelTicketUrlChange = async () => {
    setTicketUrlBusy(true);
    setTicketUrlError("");
    try {
      await fetch("/api/v1/organizer/festivals/ticket-url-change-request", { method: "DELETE" });
      setPendingTicketUrlRequest(null);
      setTempTicketUrl(ticketUrl);
    } finally {
      setTicketUrlBusy(false);
    }
  };

  const handleSave = async (): Promise<boolean> => {
    setErrorBanner(null);
    if (issues.length > 0) {
      setShowErrors(true);
      setErrorBanner("Fix the highlighted ticket fields before saving.");
      showIssue(issues[0]);
      return false;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/v1/organizer/tickets/types", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tickets: tickets.map((t) => ({
            id: t.dbId,
            name: t.name,
            type: t.type,
            description: t.description,
            features: t.features.map((f) => f.text.trim()).filter(Boolean),
            price: t.price,
            quantity: t.quantity,
            date: t.date,
            time: t.time,
            salesStart: t.salesStart,
            salesEnd: t.salesEnd,
            showRemaining: t.showRemaining,
            absorbFees: t.absorbFees,
            venueSlots: t.venueTimeIds
              .map((id) => venueTimeOptions.find((o) => o.id === id))
              .filter((o): o is VenueTimeOption => !!o)
              .map((o) => ({ venueId: o.venueId, title: o.title, date: o.date, time: o.timingFrom, timeTo: o.timingTo })),
          })),
          programs: programs
            .filter((p) => p.name.trim() || p.fileUrl)
            .map((p) => ({ id: p.dbId, name: p.name, fileName: p.fileName, fileUrl: p.fileUrl })),
          formConfig: {
            collectFrom,
            enabledFields,
            customQuestions: customFields,
          },
        }),
      });
      const body = await res.json().catch(() => null);
      if (res.ok) {
        const savedRows: Array<{ id: string }> = body?.data?.tickets ?? [];
        const updatedTickets = tickets.map((t, i) => (savedRows[i] ? { ...t, dbId: savedRows[i].id } : t));
        setTickets(updatedTickets);
        const savedPrograms: Array<{ id: string; name: string; fileName: string; fileUrl: string }> = body?.data?.programs ?? [];
        const updatedPrograms = savedPrograms.length
          ? savedPrograms.map((p, i) => ({ id: i + 1, dbId: p.id, name: p.name, fileName: p.fileName, fileUrl: p.fileUrl }))
          : programs;
        if (savedPrograms.length) setPrograms(updatedPrograms);
        setHasSavedTickets(updatedTickets.length > 0);
        setBaselineSnapshot(buildSnapshot(updatedTickets, updatedPrograms, collectFrom, enabledFields, customFields));
        setShowErrors(false);
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
        return true;
      }
      if (res.status === 404) {
        setErrorBanner("Create a festival first, then come back to configure tickets.");
      } else {
        setErrorBanner(body?.error?.message ?? "Couldn't save tickets. Please try again.");
      }
      return false;
    } catch {
      setErrorBanner("Couldn't save tickets. Please try again.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  // Ticket helpers
  const addTicket = () => {
    const id = Date.now();
    setTickets((p) => [
      ...p,
      {
        id,
        dbId: null,
        name: "",
        date: "",
        time: "",
        venueTimeIds: [],
        type: canSellPaid ? "paid" : "free",
        description: "",
        features: [{ id: 1, text: "" }],
        price: "",
        quantity: "",
        salesStart: "",
        salesEnd: "",
        showRemaining: false,
        absorbFees: true,
        attendeeInfo: "",
      },
    ]);
    setExpandedTicket(id);
  };
  const removeTicket = (id: number) => setTickets((p) => p.filter((t) => t.id !== id));
  const updateTicket = <K extends keyof TicketOption>(id: number, f: K, v: TicketOption[K]) =>
    setTickets((p) => p.map((t) => (t.id === id ? { ...t, [f]: v } : t)));
  const addFeature = (tid: number) =>
    updateTicket(tid, "features", [...(tickets.find((t) => t.id === tid)?.features ?? []), { id: Date.now(), text: "" }]);
  const updateFeature = (tid: number, fid: number, val: string) =>
    updateTicket(tid, "features", tickets.find((t) => t.id === tid)?.features.map((f) => (f.id === fid ? { ...f, text: val } : f)) ?? []);
  const removeFeature = (tid: number, fid: number) =>
    updateTicket(tid, "features", tickets.find((t) => t.id === tid)?.features.filter((f) => f.id !== fid) ?? []);
  const toggleTicketVenueTime = (tid: number, opt: VenueTimeOption) =>
    setTickets((p) =>
      p.map((t) => {
        if (t.id !== tid) return t;
        const venueTimeIds = t.venueTimeIds.includes(opt.id) ? t.venueTimeIds.filter((id) => id !== opt.id) : [...t.venueTimeIds, opt.id];
        const first = venueTimeOptions.find((o) => o.id === venueTimeIds[0]);
        return { ...t, venueTimeIds, date: first?.date ?? "", time: first?.timingFrom ?? "" };
      }),
    );
  const toggleVenueGroup = (tid: number, venueName: string) => {
    const key = `${tid}:${venueName}`;
    setCollapsedVenueGroups((p) => ({ ...p, [key]: !p[key] }));
  };

  // Program helpers
  const addProgram = () => setPrograms((p) => [...p, { id: Date.now(), dbId: null, name: "", fileName: "", fileUrl: "" }]);
  const removeProgram = (id: number) => setPrograms((p) => p.filter((pr) => pr.id !== id));
  const updateProgram = (id: number, v: string) => setPrograms((p) => p.map((pr) => (pr.id === id ? { ...pr, name: v } : pr)));
  const uploadProgramFile = (id: number, file: File) => {
    setProgramError(null);
    if (file.size > MAX_PROGRAM_FILE_BYTES) {
      setProgramError(`"${file.name}" is too large. Max file size is 6MB.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setPrograms((p) => p.map((pr) => (pr.id === id ? { ...pr, fileName: file.name, fileUrl: dataUrl } : pr)));
    };
    reader.onerror = () => setProgramError(`Couldn't read "${file.name}". Please try again.`);
    reader.readAsDataURL(file);
  };
  const removeProgramFile = (id: number) => setPrograms((p) => p.map((pr) => (pr.id === id ? { ...pr, fileName: "", fileUrl: "" } : pr)));

  // Custom field helpers
  const addCustomField = () => setCustomFields((p) => [...p, { id: crypto.randomUUID(), type: newFieldType, label: "", options: [""], required: false }]);
  const removeCustomField = (id: string) => setCustomFields((p) => p.filter((f) => f.id !== id));
  const updateCustomField = <K extends keyof CustomField>(id: string, f: K, v: CustomField[K]) =>
    setCustomFields((p) => p.map((cf) => (cf.id === id ? { ...cf, [f]: v } : cf)));
  const addFieldOption = (id: string) => setCustomFields((p) => p.map((cf) => (cf.id === id ? { ...cf, options: [...cf.options, ""] } : cf)));
  const updateFieldOption = (id: string, idx: number, val: string) =>
    setCustomFields((p) => p.map((cf) => (cf.id === id ? { ...cf, options: cf.options.map((o, i) => (i === idx ? val : o)) } : cf)));
  const removeFieldOption = (id: string, idx: number) =>
    setCustomFields((p) => p.map((cf) => (cf.id === id ? { ...cf, options: cf.options.filter((_, i) => i !== idx) } : cf)));

  const Toggle = ({ on, onToggle, label }: { on: boolean; onToggle: () => void; label: string }) => (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onToggle}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${on ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"}`}
    >
      <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ${on ? "translate-x-4" : "translate-x-0"}`} />
    </button>
  );

  const ThreeStateToggle = ({ state, label, onChange }: { state: FieldState; label: string; onChange: (next: FieldState) => void }) => {
    const trackBg = state === "required" ? "bg-rose-500" : state === "optional" ? "bg-primary" : "bg-slate-300 dark:bg-slate-700";
    const knobLeft = state === "disabled" ? "2px" : state === "optional" ? "calc(50% - 10px)" : "calc(100% - 22px)";
    const cycle = () => onChange(FIELD_STATE_ORDER[(FIELD_STATE_ORDER.indexOf(state) + 1) % FIELD_STATE_ORDER.length]);
    return (
      <div className="flex items-center gap-2">
        <span className={`text-[9px] font-black uppercase tracking-wide px-2 py-1 rounded-full ${FIELD_STATE_BADGE[state]}`}>{FIELD_STATE_LABEL[state]}</span>
        <button
          type="button"
          onClick={cycle}
          aria-label={`${label}: currently ${FIELD_STATE_LABEL[state]}. Click to cycle.`}
          className={`relative inline-flex h-6 w-14 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${trackBg}`}
        >
          <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200" style={{ left: knobLeft }} />
        </button>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="mf-wizard">
        <div className="glass rounded-2xl p-4 sm:p-6">
          <SkeletonList rows={4} />
        </div>
      </div>
    );
  }

  const paidCount = tickets.filter((t) => t.type !== "free").length;
  const freeCount = tickets.length - paidCount;
  const totalSeats = tickets.reduce((sum, t) => sum + Math.max(0, Number(t.quantity) || 0), 0);
  const programCount = programs.filter((p) => p.name.trim() || p.fileUrl).length;
  const statusBadge = festivalVisibility ? (VISIBILITY_LABEL[festivalVisibility] ?? festivalVisibility) : hasSavedTickets ? "Configured" : "Setup";
  const statusHint = saving
    ? "Saving tickets…"
    : saved
      ? "Changes saved"
      : isDirty
        ? "Unsaved changes"
        : hasSavedTickets
          ? "All changes saved."
          : "Configure your tickets and save when ready.";

  return (
    <div className="mf-wizard" data-step={tab}>
      <div className="glass rounded-2xl p-4 sm:p-6">
        {/* Top Bar matching Manage Festivals */}
        <div className="mf-row mf-top">
          <div className="flex items-start gap-2.5">
            {onBack && (
              <button type="button" onClick={onBack} className="mf-secondary !min-h-[36px] !px-2.5" aria-label="Go back">
                <ChevronLeft size={16} />
              </button>
            )}
            <div>
              <div className="mf-row">
                <h2 className="text-xl font-bold">Manage Tickets</h2>
                <span className="mf-badge">{statusBadge}</span>
              </div>
              <p className="mf-hint" aria-live="polite">{statusHint}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className={`mf-primary ${saved ? "mf-primary-saved" : ""}`}
          >
            {saved ? <><Check size={15} /> Saved</> : saving ? "Saving…" : <><Save size={15} /> Save Changes</>}
          </button>
        </div>

        {loadError && (
          <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-800 dark:text-amber-300">
            <span>{loadError}</span>
            <button
              type="button"
              className="mf-link !p-0"
              onClick={() => {
                setLoading(true);
                setLoadError(null);
                setReloadKey((k) => k + 1);
              }}
            >
              Retry
            </button>
          </div>
        )}

        {errorBanner && (
          <div role="alert" className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
            <AlertTriangle size={15} className="shrink-0 mt-0.5" />
            <span className="flex-1">{errorBanner}</span>
            <button type="button" onClick={() => setErrorBanner(null)} aria-label="Dismiss error" className="shrink-0 hover:opacity-70">
              <X size={14} />
            </button>
          </div>
        )}

        {/* Progress Bar */}
        <div className="mf-progress">
          <div className="mf-row">
            <span>{hasSavedTickets ? "Ticket configuration" : "Setup progress"} · {progress}%</span>
            <span>Step {activeStepIndex + 1} of {TICKET_STEPS.length}</span>
          </div>
          <progress aria-label="Ticket setup sections complete" value={doneApplicable} max={applicableSteps.length} />
        </div>

        <div className="mf-layout">
          {/* Left Vertical Stepper */}
          <nav aria-label="Ticket setup" className="mf-steps">
            {TICKET_STEPS.map(([id, label], index) => {
              const hasIssue = issues.some((issue) => issue.step === id);
              const isOptionalEmpty =
                (id === "festival-details" && programCount === 0 && !hasIssue) ||
                (id === "custom-form" && customFields.length === 0 && !hasIssue);
              const complete = id === "publish"
                ? (hasSavedTickets && !isDirty && issues.length === 0)
                : completedSteps.has(id);
              return (
                <button
                  type="button"
                  key={id}
                  onClick={() => goToStep(index)}
                  aria-current={tab === id ? "step" : undefined}
                >
                  <span className={complete ? "mf-done" : hasIssue ? "mf-step-warn" : ""}>
                    {complete ? <Check size={16} aria-label="Complete" /> : index + 1}
                  </span>
                  <div className="mf-step-text">
                    <span className="truncate">{label}</span>
                    {isOptionalEmpty && <small className="mf-step-opt">Optional</small>}
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Active Step Content */}
          <div className="min-w-0">
            <div className="mf-heading" ref={headingRef} tabIndex={-1}>
              <select
                aria-label="Go to ticket setup step"
                value={tab}
                onChange={(e) => goToStep(e.target.selectedIndex)}
                className={inp}
              >
                {TICKET_STEPS.map(([id, label], i) => (
                  <option key={id} value={id}>{i + 1}. {label}</option>
                ))}
              </select>
              <h3>{TICKET_STEPS[activeStepIndex][1]}</h3>
              <p className="mf-hint">{TICKET_STEPS[activeStepIndex][2]}</p>
            </div>

            {(showErrors || tab === "publish") && issues.length > 0 && (
              <div className="mf-list" aria-live="polite">
                {tab === "publish" && <strong>Details to review</strong>}
                {issues
                  .filter((i) => tab === "publish" || i.step === tab)
                  .map((issue, n) => (
                    <button key={n} type="button" className="mf-link" onClick={() => showIssue(issue)}>
                      {issue.message} ↗
                    </button>
                  ))}
              </div>
            )}

            <fieldset className="min-w-0" disabled={saving}>
              {/* ── STEP 1: Festival Details ── */}
              {tab === "festival-details" && (
                <div className="space-y-6">
                  <div className="mf-session">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="mt-event-name" className="mf-label">Linked Event Name</label>
                      <Link href="/organizer-dashboard?section=manage-festivals" className="mf-link !min-h-0 !p-0 text-xs">
                        Edit in Manage Festivals <ArrowUpRight size={13} />
                      </Link>
                    </div>
                    <input
                      id="mt-event-name"
                      type="text"
                      value={eventName}
                      readOnly
                      disabled
                      className={`${inp} cursor-not-allowed opacity-75`}
                      placeholder="Set your festival name in Manage Festivals"
                    />
                    <p className="mf-hint flex items-center gap-1.5">
                      <Info size={13} className="shrink-0" />
                      <span>
                        Event name, currency ({currency}), and {isOnline ? "online sessions" : "venues & screening times"} sync automatically from Manage Festivals.
                      </span>
                    </p>
                  </div>

                  {/* Program Files */}
                  <div className="mf-session">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="mf-label">Festival Program Details</p>
                        <p className="mf-hint">Attach optional schedules, brochures, or event guides (max 6MB per file).</p>
                      </div>
                      <button type="button" onClick={addProgram} className="mf-secondary">
                        <Plus size={14} /> Add File
                      </button>
                    </div>

                    {programError && (
                      <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                        <span className="flex-1">{programError}</span>
                        <button type="button" onClick={() => setProgramError(null)} aria-label="Dismiss file error">
                          <X size={13} />
                        </button>
                      </div>
                    )}

                    <div className="space-y-3">
                      {programs.map((pr, idx) => (
                        <div key={pr.id} className="rounded-xl border border-slate-200/80 dark:border-slate-700/70 bg-slate-50/40 dark:bg-slate-900/25 p-3.5 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              Attachment {idx + 1}
                            </span>
                            {programs.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeProgram(pr.id)}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-500/10"
                                aria-label={`Remove attachment ${idx + 1}`}
                              >
                                <Trash2 size={13} /> Remove
                              </button>
                            )}
                          </div>
                          <div className="mf-grid">
                            <label>Program Name
                              <input
                                type="text"
                                value={pr.name}
                                onChange={(e) => updateProgram(pr.id, e.target.value)}
                                className={inp}
                                placeholder={`e.g. Day ${idx + 1} Schedule`}
                              />
                            </label>
                            <div>
                              <span className={lbl}>File / Attachment</span>
                              {pr.fileUrl ? (
                                <div className="flex items-center gap-2 rounded-lg border border-primary/35 bg-primary/8 px-3 py-2.5 min-h-[42px] mt-[7px]">
                                  <Paperclip size={14} className="text-accent shrink-0" />
                                  <a
                                    href={pr.fileUrl}
                                    download={pr.fileName}
                                    className="text-xs text-slate-800 dark:text-slate-100 truncate flex-1 hover:underline"
                                    title={pr.fileName}
                                  >
                                    {pr.fileName || "Uploaded file"}
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => removeProgramFile(pr.id)}
                                    className="shrink-0 text-slate-500 hover:text-rose-500"
                                    aria-label="Remove uploaded file"
                                  >
                                    <X size={14} />
                                  </button>
                                </div>
                              ) : (
                                <label className="mt-[7px] flex items-center gap-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5 min-h-[42px] cursor-pointer hover:border-primary/60 transition-colors">
                                  <Paperclip size={14} className="text-slate-400 shrink-0" />
                                  <span className="text-xs text-slate-500 dark:text-slate-400 truncate flex-1">Click to upload PDF, DOC, or image</span>
                                  <input
                                    type="file"
                                    className="hidden"
                                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (file) uploadProgramFile(pr.id, file);
                                      e.target.value = "";
                                    }}
                                  />
                                </label>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ── STEP 2: Ticket Details ── */}
              {tab === "ticket-details" && (
                <div className="space-y-4">
                  {tickets.map((ticket, tIdx) => {
                    const isOpen = expandedTicket === ticket.id;
                    const tIssues = ticketIssuesById[ticket.id] ?? [];
                    const priceSummary = ticket.type === "free"
                      ? "Free"
                      : ticket.price !== ""
                        ? `${currencySymbol}${ticket.price}`
                        : "Price unset";
                    const qtySummary = ticket.quantity !== "" ? `${ticket.quantity} qty` : "No qty set";
                    const winHint = salesWindowHint(ticket.salesStart, ticket.salesEnd);
                    const winToneClass =
                      winHint.tone === "invalid" || winHint.tone === "closed"
                        ? "border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                        : winHint.tone === "scheduled"
                          ? "border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                          : "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";

                    return (
                      <div key={ticket.id} className="mf-ticket-card">
                        <div className={`mf-ticket-head ${isOpen ? "mf-ticket-head-open" : ""}`}>
                          <button
                            type="button"
                            className="mf-ticket-toggle"
                            aria-expanded={isOpen}
                            onClick={() => setExpandedTicket(isOpen ? -1 : ticket.id)}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className={`mf-ticket-index ${tIssues.length > 0 ? "mf-ticket-index-warn" : ""}`}>
                                {tIdx + 1}
                              </span>
                              <div className="min-w-0">
                                <p className="text-sm font-bold truncate">{ticket.name || `Ticket Option ${tIdx + 1}`}</p>
                                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                  {priceSummary} · {qtySummary}
                                  {ticket.venueTimeIds.length > 0 ? ` · ${ticket.venueTimeIds.length} slot${ticket.venueTimeIds.length === 1 ? "" : "s"}` : ""}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="mf-badge capitalize">{ticket.type}</span>
                              <ChevronDown size={16} className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
                            </div>
                          </button>
                          {tickets.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeTicket(ticket.id)}
                              className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
                              aria-label={`Remove ${ticket.name || `ticket option ${tIdx + 1}`}`}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>

                        {isOpen && (
                          <div className="mf-ticket-body">
                            {/* Name */}
                            <div>
                              <label htmlFor={`mt-ticket-name-${ticket.id}`} className={lbl}>Ticket Name *</label>
                              <input
                                id={`mt-ticket-name-${ticket.id}`}
                                type="text"
                                aria-invalid={showErrors && !ticket.name.trim()}
                                value={ticket.name}
                                onChange={(e) => updateTicket(ticket.id, "name", e.target.value)}
                                className={inp}
                                placeholder="e.g. General Admission"
                              />
                              {showErrors && tIssues.map((msg) => (
                                <p key={msg} className="mf-error text-[11px] mt-1.5">{msg}</p>
                              ))}
                            </div>

                            {/* Venue / Session Slots */}
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className={lbl + " !mb-0"}>{isOnline ? "Select Session & Time" : "Select Venue Name & Time"}</span>
                                {venueTimeOptions.length === 0 && (
                                  <Link href="/organizer-dashboard?section=manage-festivals" className="mf-link !min-h-0 !p-0 text-[11px]">
                                    Add in Manage Festivals <ArrowUpRight size={12} />
                                  </Link>
                                )}
                              </div>
                              <p className="mf-hint mb-2.5">
                                {isOnline
                                  ? "Choose from the event dates & times configured in Manage Festivals."
                                  : "Choose from the venue & screening slot combinations configured in Manage Festivals."}
                              </p>

                              {venueTimeOptions.length === 0 ? (
                                <div className="flex items-center gap-2.5 p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/40 dark:bg-slate-900/25">
                                  <Calendar size={15} className="text-slate-400 shrink-0" />
                                  <p className="text-xs text-slate-500 dark:text-slate-400">
                                    {isOnline
                                      ? "No event dates found yet. Set up Event Date & Timing in Manage Festivals first."
                                      : "No venue & time combinations found yet. Set up venues and screening sessions in Manage Festivals first."}
                                  </p>
                                </div>
                              ) : (
                                <>
                                  <div className="relative" ref={venueDropdownOpen === ticket.id ? venueDropdownRef : undefined}>
                                    <button
                                      type="button"
                                      onClick={() => setVenueDropdownOpen(venueDropdownOpen === ticket.id ? null : ticket.id)}
                                      className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 min-h-[42px] border text-xs font-semibold text-left transition-all ${venueDropdownOpen === ticket.id ? "rounded-t-lg border-primary ring-1 ring-primary/20 bg-slate-50 dark:bg-slate-800/80" : "rounded-lg border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-primary/50"}`}
                                    >
                                      <span className={ticket.venueTimeIds.length === 0 ? "text-slate-400 font-normal" : "text-slate-800 dark:text-white"}>
                                        {ticket.venueTimeIds.length === 0
                                          ? (isOnline ? "Select session & time…" : "Select venue & time…")
                                          : `${ticket.venueTimeIds.length} slot${ticket.venueTimeIds.length === 1 ? "" : "s"} selected`}
                                      </span>
                                      <ChevronDown size={15} className={`text-slate-400 shrink-0 transition-transform ${venueDropdownOpen === ticket.id ? "rotate-180" : ""}`} />
                                    </button>
                                    {venueDropdownOpen === ticket.id && (
                                      <div className="absolute z-30 -mt-px w-full max-h-64 overflow-y-auto rounded-b-lg border border-t-0 border-primary bg-white dark:bg-slate-900 shadow-xl p-1.5">
                                        {Array.from(new Set(venueTimeOptions.map((o) => o.venueName))).map((venueName) => {
                                          const groupOpts = venueTimeOptions.filter((o) => o.venueName === venueName);
                                          const groupKey = `${ticket.id}:${venueName}`;
                                          const collapsed = !!collapsedVenueGroups[groupKey];
                                          const selectedCount = groupOpts.filter((o) => ticket.venueTimeIds.includes(o.id)).length;
                                          return (
                                            <div key={venueName}>
                                              <button
                                                type="button"
                                                onClick={() => toggleVenueGroup(ticket.id, venueName)}
                                                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-xs font-bold text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70"
                                              >
                                                <ChevronRight size={13} className={`text-slate-400 shrink-0 transition-transform ${collapsed ? "" : "rotate-90"}`} />
                                                <span className="flex-1 truncate">{venueName}</span>
                                                {selectedCount > 0 && <span className="mf-badge !py-0.5 !px-2 !text-[10px]">{selectedCount}</span>}
                                              </button>
                                              {!collapsed && (
                                                <div className="pl-5 space-y-0.5 mb-1">
                                                  {groupOpts.map((opt) => {
                                                    const selected = ticket.venueTimeIds.includes(opt.id);
                                                    const { dateLabel, timeLabel } = formatSlotLabel(opt);
                                                    return (
                                                      <button
                                                        key={opt.id}
                                                        type="button"
                                                        onClick={() => toggleTicketVenueTime(ticket.id, opt)}
                                                        className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-xs font-semibold text-left transition-colors ${selected ? "bg-primary/12 text-accent" : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60"}`}
                                                      >
                                                        <span className={`flex items-center justify-center w-4 h-4 rounded border shrink-0 ${selected ? "bg-primary border-primary text-white" : "border-slate-300 dark:border-slate-600"}`}>
                                                          {selected && <Check size={11} strokeWidth={3} />}
                                                        </span>
                                                        <span className="flex flex-col leading-tight min-w-0">
                                                          {opt.title && <span className="truncate">{opt.title}</span>}
                                                          <span className={opt.title ? "font-normal text-[10px] text-slate-500 dark:text-slate-400" : ""}>{dateLabel}{timeLabel}</span>
                                                        </span>
                                                      </button>
                                                    );
                                                  })}
                                                </div>
                                              )}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>

                                  {ticket.venueTimeIds.length > 0 && (
                                    <div className="mf-chip-list">
                                      {ticket.venueTimeIds.map((id) => {
                                        const opt = venueTimeOptions.find((o) => o.id === id);
                                        if (!opt) return null;
                                        const { dateLabel, timeLabel } = formatSlotLabel(opt);
                                        return (
                                          <span key={id} className="mf-chip">
                                            <span>
                                              <strong>{opt.title || opt.venueName}</strong>
                                              <span className="opacity-70"> · {opt.title ? `${opt.venueName} · ` : ""}{dateLabel}{timeLabel}</span>
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() => toggleTicketVenueTime(ticket.id, opt)}
                                              className="rounded p-0.5 hover:bg-rose-500/15 hover:text-rose-500"
                                              aria-label={`Remove slot ${opt.title || opt.venueName}`}
                                            >
                                              <X size={11} />
                                            </button>
                                          </span>
                                        );
                                      })}
                                    </div>
                                  )}
                                </>
                              )}
                            </div>

                            {/* Ticket Type / Payment Method */}
                            <div>
                              <span className={lbl}>Payment Method</span>
                              <div className="mf-choice-grid">
                                {TICKET_TYPES.map((tt) => {
                                  const locked = tt.id === "paid" && !canSellPaid;
                                  const active = ticket.type === tt.id && !locked;
                                  return (
                                    <button
                                      key={tt.id}
                                      type="button"
                                      disabled={locked}
                                      aria-pressed={active}
                                      onClick={() => !locked && updateTicket(ticket.id, "type", tt.id)}
                                      className={`mf-choice-card ${locked ? "mf-choice-card-locked cursor-not-allowed" : ""}`}
                                    >
                                      <div className="w-full flex items-center justify-between gap-2">
                                        <strong className="text-xs">{tt.label}</strong>
                                        {locked ? (
                                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/45 bg-amber-500/12 px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                                            <LockKeyhole size={10} /> Locked
                                          </span>
                                        ) : active ? (
                                          <Check size={14} />
                                        ) : null}
                                      </div>
                                      <span className="text-[11px] opacity-75">
                                        {locked ? "Upgrade to Pro or Premium to sell paid tickets" : tt.desc}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                              {!canSellPaid && (
                                <p className="mf-hint mt-2 flex items-center gap-1.5">
                                  <Info size={13} className="shrink-0" />
                                  <span>Your plan includes free ticketing. Paid tickets (with a {ticketFeePct || 7}% fee on Pro) unlock on Pro and Premium.</span>
                                </p>
                              )}
                            </div>

                            {/* Description */}
                            <div>
                              <label htmlFor={`mt-ticket-desc-${ticket.id}`} className={lbl}>Ticket Description</label>
                              <textarea
                                id={`mt-ticket-desc-${ticket.id}`}
                                rows={3}
                                value={ticket.description}
                                onChange={(e) => updateTicket(ticket.id, "description", e.target.value)}
                                className={`${inp} resize-y`}
                                placeholder="What does this ticket include?"
                              />
                            </div>

                            {/* Features */}
                            <div>
                              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                <span className={lbl + " !mb-0"}>Ticket Features</span>
                                <button type="button" onClick={() => addFeature(ticket.id)} className="mf-secondary !min-h-[34px] !py-1.5 !px-3">
                                  <Plus size={13} /> Add Feature
                                </button>
                              </div>
                              <div className="space-y-2">
                                {ticket.features.map((f) => (
                                  <div key={f.id} className="flex gap-2 items-center">
                                    <span className="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                                      <Check size={12} strokeWidth={2.75} />
                                    </span>
                                    <input
                                      type="text"
                                      value={f.text}
                                      onChange={(e) => updateFeature(ticket.id, f.id, e.target.value)}
                                      className={inp}
                                      placeholder="e.g. Access to all screenings"
                                    />
                                    {ticket.features.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => removeFeature(ticket.id, f.id)}
                                        className="p-2 text-slate-400 hover:text-rose-500 rounded-lg"
                                        aria-label="Remove feature"
                                      >
                                        <X size={14} />
                                      </button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Price & Quantity */}
                            <div className="mf-grid">
                              <label>Ticket Price {ticket.type === "free" && <span className="font-normal opacity-65">(Free)</span>}
                                <div className="relative mt-[7px]">
                                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">{currencySymbol}</span>
                                  <input
                                    id={`mt-ticket-price-${ticket.id}`}
                                    type="number"
                                    min="0"
                                    value={ticket.price}
                                    onChange={(e) => updateTicket(ticket.id, "price", e.target.value)}
                                    disabled={ticket.type === "free"}
                                    className={`${inp} pl-7 disabled:opacity-50 disabled:cursor-not-allowed`}
                                    placeholder="0.00"
                                  />
                                </div>
                                <span className="block mf-hint !text-[11px] mt-1">Shown in {currency}, synced from Manage Festivals.</span>
                              </label>
                              <label>Quantity Available
                                <input
                                  id={`mt-ticket-qty-${ticket.id}`}
                                  type="number"
                                  min="0"
                                  value={ticket.quantity}
                                  onChange={(e) => updateTicket(ticket.id, "quantity", e.target.value)}
                                  className={inp}
                                  placeholder="e.g. 500"
                                />
                              </label>
                            </div>

                            {/* Sales Window */}
                            <div className="space-y-2.5">
                              <div className="mf-grid">
                                <label>Sales Start <span className="font-normal opacity-65">(optional)</span>
                                  <input
                                    id={`mt-ticket-start-${ticket.id}`}
                                    type="datetime-local"
                                    value={ticket.salesStart}
                                    onChange={(e) => updateTicket(ticket.id, "salesStart", e.target.value)}
                                    className={inp}
                                  />
                                </label>
                                <label>Sales End <span className="font-normal opacity-65">(optional)</span>
                                  <input
                                    id={`mt-ticket-end-${ticket.id}`}
                                    type="datetime-local"
                                    value={ticket.salesEnd}
                                    onChange={(e) => updateTicket(ticket.id, "salesEnd", e.target.value)}
                                    className={inp}
                                  />
                                </label>
                              </div>
                              <p className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${winToneClass}`}>
                                {winHint.tone === "invalid" ? <AlertTriangle size={12} /> : <Check size={12} />}
                                {winHint.text}
                              </p>
                            </div>

                            {/* Toggles */}
                            <div className="divide-y divide-slate-200/60 dark:divide-slate-800/70 rounded-xl border border-slate-200/70 dark:border-slate-800/70 px-4">
                              <div className="flex items-center justify-between gap-4 py-3.5">
                                <div>
                                  <p className="text-xs font-bold">Show remaining tickets publicly</p>
                                  <p className="mf-hint !text-[11px]">Displays available count on your ticket page.</p>
                                </div>
                                <Toggle
                                  label="Show remaining tickets publicly"
                                  on={ticket.showRemaining}
                                  onToggle={() => updateTicket(ticket.id, "showRemaining", !ticket.showRemaining)}
                                />
                              </div>
                              {ticket.type !== "free" && (
                                <div className="flex items-center justify-between gap-4 py-3.5">
                                  <div>
                                    <p className="text-xs font-bold">Absorb the BoxOfficeZone fee</p>
                                    <p className="mf-hint !text-[11px]">
                                      {ticketFeePct
                                        ? ticket.absorbFees
                                          ? `BoxOfficeZone ${ticketFeePct}% — you cover it, buyer pays face value.`
                                          : `BoxOfficeZone ${ticketFeePct}% — added to buyer's total at checkout.`
                                        : ticket.absorbFees
                                          ? "You cover the fee — buyer pays face value."
                                          : "The fee is added to the buyer's total at checkout."}
                                    </p>
                                  </div>
                                  <Toggle
                                    label="Absorb the BoxOfficeZone fee"
                                    on={ticket.absorbFees}
                                    onToggle={() => updateTicket(ticket.id, "absorbFees", !ticket.absorbFees)}
                                  />
                                </div>
                              )}
                            </div>

                            {/* Attendee Info (honest local-only note) */}
                            <div>
                              <label htmlFor={`mt-ticket-note-${ticket.id}`} className={lbl}>For Attendees — Additional Notes</label>
                              <textarea
                                id={`mt-ticket-note-${ticket.id}`}
                                rows={2}
                                value={ticket.attendeeInfo}
                                onChange={(e) => updateTicket(ticket.id, "attendeeInfo", e.target.value)}
                                className={`${inp} resize-y`}
                                placeholder="Draft instructions, what to bring, dress code, etc."
                              />
                              <p className="mf-hint !text-[11px] mt-1">
                                Put buyer-facing details in <strong>Ticket Description</strong> or <strong>Ticket Features</strong> above — this scratchpad note is not yet stored on the server.
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    onClick={addTicket}
                    className="mf-secondary w-full !border-dashed !py-3"
                  >
                    <Plus size={15} /> Add Another Ticket Option
                  </button>
                </div>
              )}

              {/* ── STEP 3: Custom Form ── */}
              {tab === "custom-form" && (
                <div className="space-y-6">
                  <div>
                    <span className={lbl}>Collect data from</span>
                    <div className="mf-choice-grid-3">
                      {([
                        { id: "buyer" as const, label: "Only Buyer", desc: "Ticket purchaser only" },
                        { id: "creator" as const, label: "Creator", desc: "Creator / submitter" },
                        { id: "both" as const, label: "Both", desc: "Both buyer & creator" },
                      ]).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={collectFrom === opt.id}
                          onClick={() => setCollectFrom(opt.id)}
                          className="mf-choice-card"
                        >
                          <div className="w-full flex items-center justify-between gap-2">
                            <strong className="text-xs">{opt.label}</strong>
                            {collectFrom === opt.id && <Check size={14} />}
                          </div>
                          <span className="text-[11px] opacity-75">{opt.desc}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mf-session">
                    <div>
                      <p className="mf-label">Standard Fields</p>
                      <p className="mf-hint">Set each checkout field to Disabled, Optional, or Required.</p>
                    </div>
                    <div className="mf-grid">
                      {LOCKED_FORM_FIELDS.map((field) => (
                        <div key={field} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 dark:border-slate-700/70 bg-slate-50/40 dark:bg-slate-900/25 px-4 py-3">
                          <span className="text-xs font-bold">{field}</span>
                          <span className="text-[9px] font-black uppercase tracking-wide px-2 py-1 rounded-full bg-primary/10 text-accent">
                            Always Required
                          </span>
                        </div>
                      ))}
                      {TOGGLE_FORM_FIELDS.map((field) => (
                        <div key={field.key} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/70 dark:border-slate-700/70 bg-slate-50/40 dark:bg-slate-900/25 px-4 py-3">
                          <span className="text-xs font-bold">{field.label}</span>
                          <ThreeStateToggle
                            label={field.label}
                            state={enabledFields[field.key]}
                            onChange={(next) => setEnabledFields((p) => ({ ...p, [field.key]: next }))}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mf-session">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="mf-label">Custom Questions</p>
                        <p className="mf-hint">Add optional extra questions for attendees at checkout.</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Custom question type"
                          value={newFieldType}
                          onChange={(e) => setNewFieldType(e.target.value as CustomField["type"])}
                          className={`${inp} !w-auto !min-h-[38px] !py-1.5`}
                        >
                          {FIELD_TYPES.map((ft) => <option key={ft.id} value={ft.id}>{ft.label}</option>)}
                        </select>
                        <button type="button" onClick={addCustomField} className="mf-secondary !min-h-[38px]">
                          <Plus size={14} /> Add Question
                        </button>
                      </div>
                    </div>

                    {customFields.length === 0 ? (
                      <div className="text-center py-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                        <FileText size={26} className="text-slate-400 mx-auto mb-2" />
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          No custom questions yet. Choose a type above and click Add Question.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {customFields.map((cf, ci) => (
                          <div key={cf.id} className="rounded-xl border border-slate-200/80 dark:border-slate-700/70 bg-slate-50/40 dark:bg-slate-900/25 p-4 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="mf-badge uppercase !text-[10px]">
                                Q{ci + 1} · {FIELD_TYPES.find((f) => f.id === cf.type)?.label}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeCustomField(cf.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                                aria-label={`Remove question ${ci + 1}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                            <input
                              id={`mt-cf-label-${cf.id}`}
                              type="text"
                              value={cf.label}
                              onChange={(e) => updateCustomField(cf.id, "label", e.target.value)}
                              className={inp}
                              placeholder="Enter question label *"
                            />
                            {(cf.type === "dropdown" || cf.type === "checkbox") && (
                              <div className="space-y-2">
                                <span className={lbl}>Options</span>
                                {cf.options.map((opt, oi) => (
                                  <div key={oi} className="flex gap-2 items-center">
                                    <input
                                      type="text"
                                      value={opt}
                                      onChange={(e) => updateFieldOption(cf.id, oi, e.target.value)}
                                      className={inp}
                                      placeholder={`Option ${oi + 1}`}
                                    />
                                    {cf.options.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => removeFieldOption(cf.id, oi)}
                                        className="p-2 text-slate-400 hover:text-rose-500 rounded-lg"
                                        aria-label={`Remove option ${oi + 1}`}
                                      >
                                        <X size={14} />
                                      </button>
                                    )}
                                  </div>
                                ))}
                                <button type="button" onClick={() => addFieldOption(cf.id)} className="mf-secondary !min-h-[34px] !py-1 !px-3">
                                  <Plus size={13} /> Add Option
                                </button>
                              </div>
                            )}
                            <div className="flex items-center gap-2.5 pt-1">
                              <Toggle
                                label={`Require question ${ci + 1}`}
                                on={cf.required}
                                onToggle={() => updateCustomField(cf.id, "required", !cf.required)}
                              />
                              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Required at checkout</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── STEP 4: Publish & Review ── */}
              {tab === "publish" && (
                <div className="space-y-5">
                  {/* Ticket URL */}
                  <div className="mf-session">
                    <div>
                      <label htmlFor="mt-ticket-url" className="mf-label">Ticket URL</label>
                      <p className="mf-hint">
                        {ticketUrlChangedOnce
                          ? "You've used your one free URL change — further changes require admin approval."
                          : "Auto-filled from your festival name. You can change it once for free; further changes need admin approval."}
                      </p>
                    </div>
                    <div className="mf-url-bar">
                      <span className="bg-slate-100/80 dark:bg-slate-800/80 px-3 py-2.5 text-slate-500 dark:text-slate-400 text-xs flex items-center shrink-0">
                        boxofficezone.com/tickets/
                      </span>
                      <input
                        id="mt-ticket-url"
                        type="text"
                        disabled={!!pendingTicketUrlRequest}
                        value={tempTicketUrl}
                        onChange={(e) => setTempTicketUrl(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                        className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-800/50 px-3 py-2.5 text-xs text-slate-800 dark:text-white focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed !rounded-none"
                        placeholder="my-festival-2026"
                      />
                      <button
                        type="button"
                        disabled={!ticketUrl}
                        onClick={() => {
                          if (!ticketUrl) return;
                          void navigator.clipboard.writeText(`https://boxofficezone.com/tickets/${ticketUrl}`);
                          setCopiedUrl(true);
                          setTimeout(() => setCopiedUrl(false), 2000);
                        }}
                        className="px-4 py-2.5 bg-primary hover:bg-primary/90 text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {copiedUrl ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy</>}
                      </button>
                    </div>

                    {ticketUrlError && <p className="mf-error text-xs">{ticketUrlError}</p>}

                    {pendingTicketUrlRequest && (
                      <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 space-y-2">
                        <div className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                          <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                          <div>
                            <strong className="block">URL Change Request Pending</strong>
                            Waiting for admin approval to change to <code className="font-bold">{pendingTicketUrlRequest}</code>.
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void cancelTicketUrlChange()}
                          disabled={ticketUrlBusy}
                          className="text-[11px] font-bold text-rose-600 dark:text-rose-300 hover:underline disabled:opacity-50"
                        >
                          Cancel Change Request
                        </button>
                      </div>
                    )}

                    {!pendingTicketUrlRequest && tempTicketUrl.trim() && tempTicketUrl !== ticketUrl && (
                      <button
                        type="button"
                        onClick={() => void submitTicketUrlChange(tempTicketUrl.trim())}
                        disabled={ticketUrlBusy}
                        className="mf-primary"
                      >
                        {ticketUrlBusy ? "Submitting…" : ticketUrlChangedOnce ? "Request URL Change" : "Save URL"}
                      </button>
                    )}
                  </div>

                  {/* Synced Ticket Page Visibility */}
                  <div className="mf-session">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="mf-label">Ticket Page Visibility</p>
                        <p className="mf-hint">Synced automatically from your festival&apos;s listing visibility.</p>
                      </div>
                      <Link href="/organizer-dashboard?section=manage-festivals" className="mf-secondary !min-h-[36px] !py-1.5 !px-3">
                        Manage in Manage Festivals <ArrowUpRight size={13} />
                      </Link>
                    </div>
                    <div className="mf-choice-grid-3">
                      {([
                        { id: "public", label: "Public", desc: "Visible on your festival & tickets pages" },
                        { id: "private", label: "Private", desc: "Only people with a direct link can view" },
                        { id: "draft", label: "Draft", desc: "Hidden while you finish setup" },
                      ] as const).map((opt) => {
                        const active = festivalVisibility === opt.id;
                        return (
                          <div
                            key={opt.id}
                            className={`mf-choice-card ${active ? "mf-choice-card-active" : "opacity-65"}`}
                          >
                            <div className="w-full flex items-center justify-between gap-2">
                              <strong className="text-xs">{opt.label}</strong>
                              {active && <Check size={14} />}
                            </div>
                            <span className="text-[11px] opacity-75">{opt.desc}</span>
                          </div>
                        );
                      })}
                    </div>
                    {festivalVisibility && !["public", "private", "draft"].includes(festivalVisibility) && (
                      <p className="mf-hint">
                        Current festival visibility: <strong>{VISIBILITY_LABEL[festivalVisibility] ?? festivalVisibility}</strong>.
                      </p>
                    )}
                  </div>

                  {/* Review Summary (clickable rows matching Manage Festivals Step 8) */}
                  <div className="mf-preview">
                    <div className="mf-row justify-between">
                      <strong className="text-sm flex items-center gap-2">
                        <Ticket size={15} /> {eventName || "Your Event"}
                      </strong>
                      <Link href="/organizer-dashboard?section=discount-waiver" className="mf-link !min-h-0 !p-0 text-xs">
                        Discount codes <ArrowUpRight size={13} />
                      </Link>
                    </div>

                    <button type="button" className="mf-summary" onClick={() => goToStep(0)}>
                      <strong>Festival details ↗</strong>
                      <span>{eventName || "Not linked"} · {programCount} attachment{programCount === 1 ? "" : "s"}</span>
                    </button>
                    <button type="button" className="mf-summary" onClick={() => goToStep(1)}>
                      <strong>Ticket details ↗</strong>
                      <span>
                        {tickets.length} option{tickets.length === 1 ? "" : "s"} ({paidCount} paid, {freeCount} free) · {totalSeats} total seats
                      </span>
                    </button>
                    <button type="button" className="mf-summary" onClick={() => goToStep(2)}>
                      <strong>Custom form ↗</strong>
                      <span>Collect from {collectFrom} · {customFields.length} custom question{customFields.length === 1 ? "" : "s"}</span>
                    </button>
                    <Link href="/organizer-dashboard?section=discount-waiver" className="mf-summary">
                      <strong>Discount codes ↗</strong>
                      <span>
                        {activeTicketDiscounts === null
                          ? "Managed in Discount & Waiver Codes"
                          : `${activeTicketDiscounts} active ticket code${activeTicketDiscounts === 1 ? "" : "s"}`}
                      </span>
                    </Link>
                    <Link href="/organizer-dashboard?section=manage-festivals" className="mf-summary">
                      <strong>Page visibility ↗</strong>
                      <span>{festivalVisibility ? (VISIBILITY_LABEL[festivalVisibility] ?? festivalVisibility) : "Synced from Manage Festivals"}</span>
                    </Link>

                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSave()}
                      className={`mf-primary w-full mt-2 ${saved ? "mf-primary-saved" : ""}`}
                    >
                      {saved ? <><Check size={15} /> Tickets Saved &amp; Published</> : saving ? "Saving…" : "Save & Publish Tickets"}
                    </button>
                  </div>
                </div>
              )}
            </fieldset>

            {/* Bottom Actions Bar matching Manage Festivals */}
            <div className="mf-actions">
              <button
                type="button"
                className="mf-secondary"
                disabled={activeStepIndex === 0 || saving}
                onClick={() => goToStep(activeStepIndex - 1)}
              >
                <ChevronLeft size={15} /> Previous
              </button>
              {tab !== "publish" && (
                <>
                  <button
                    type="button"
                    className="mf-link"
                    disabled={saving}
                    onClick={() => goToStep(activeStepIndex + 1)}
                  >
                    Next <ChevronRight size={15} />
                  </button>
                  <button
                    type="button"
                    className="mf-primary"
                    disabled={saving}
                    onClick={async () => {
                      const stepIssue = issues.find((i) => i.step === tab);
                      if (stepIssue) {
                        showIssue(stepIssue);
                        return;
                      }
                      if (isDirty && issues.length === 0) {
                        const ok = await handleSave();
                        if (!ok) return;
                      }
                      goToStep(activeStepIndex + 1);
                    }}
                  >
                    {isDirty && issues.length === 0 ? "Save & continue" : "Continue"} <ChevronRight size={15} />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
