import type { TicketFormConfig } from "@/lib/ticket-form-config";

export type TicketColor = "gold" | "blue" | "emerald" | "purple";
export type TicketAvailability = "available" | "limited" | "sold-out";

export type TicketOption = {
  id: string;
  name: string;
  description: string;
  perks: string[];
  color: TicketColor;
  price: number;
  quantity: number;
  remaining: number;
  availability?: TicketAvailability;
  formConfig: TicketFormConfig | null;
  // BoxOfficeZone ticket fee for this option (0 for free tickets / Standard
  // tier). `absorbFees` true = organizer covers it; false = added on top of
  // the buyer's total at checkout.
  absorbFees: boolean;
  feePct: number;
};

export type TicketDateGroup = {
  key: string;
  venueId: string | null;
  title: string | null;
  rawDate: string | null;
  date: string;
  time: string;
  rawTime: string | null;
  rawTimeTo: string | null;
  options: TicketOption[];
};

export type TicketConfig = {
  dateGroups: TicketDateGroup[];
};

export type VenueOption = {
  id: string;
  name: string;
  address: string | null;
  assignedDates: string[];
};

export type ProgramFile = {
  id: string;
  name: string;
  fileName: string;
  fileUrl: string;
};

export type RawTicketVenueDate = {
  // Null for an online event's session — picked directly from the
  // festival's Event Date & Timing list rather than a venue's assigned
  // dates (see OrgCreateTicketPanel.tsx).
  venueId: string | null;
  title: string | null;
  date: string;
  time: string | null;
  timeTo: string | null;
};

export type RawTicketType = {
  id: string;
  name: string;
  type?: string;
  absorbFees?: boolean;
  description: string | null;
  perks: string[];
  price: number | string;
  quantity: number;
  date: string | null;
  time: string | null;
  salesStart: Date | null;
  salesEnd: Date | null;
  sortOrder: number;
  venueDates: RawTicketVenueDate[];
  checkoutFormConfig: unknown;
};

const COLOR_ORDER: TicketColor[] = ["gold", "blue", "emerald", "purple"];

export function formatSingleDate(raw: string): string | null {
  const parsed = new Date(raw);
  if (isNaN(parsed.getTime()) || !/^\d{4}-\d{2}-\d{2}/.test(raw)) return null;
  return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export function formatDate(raw: string | null): string {
  if (!raw) return "General Admission";

  const rangeMatch = raw.match(/^(\d{4}-\d{2}-\d{2})\s+to\s+(\d{4}-\d{2}-\d{2})$/);
  if (rangeMatch) {
    const start = formatSingleDate(rangeMatch[1]);
    const end = formatSingleDate(rangeMatch[2]);
    if (start && end) return `${start} – ${end}`;
  }

  return formatSingleDate(raw) ?? raw;
}

export function formatTime(raw: string | null): string {
  if (!raw) return "";
  const m = raw.match(/^(\d{2}):(\d{2})/);
  if (!m) return raw;
  let hour = parseInt(m[1], 10);
  const minute = m[2];
  const period = hour >= 12 ? "PM" : "AM";
  hour = hour % 12 || 12;
  return `${hour}:${minute} ${period}`;
}

// "7:00 PM – 9:00 PM" when both ends are known, otherwise just the start
// time (or "" if neither is set) — so buyers/organizers can tell exactly
// when a showtime runs instead of only its start.
export function formatTimeRange(from: string | null, to: string | null): string {
  const fromLabel = formatTime(from);
  const toLabel = formatTime(to);
  if (fromLabel && toLabel) return `${fromLabel} – ${toLabel}`;
  return fromLabel;
}

type Slot = { venueId: string | null; title: string | null; date: string | null; time: string | null; timeTo: string | null; ticket: RawTicketType };

export function mapTicketTypesToConfig(
  ticketTypes: RawTicketType[],
  orderedQtyByType: Record<string, number>,
  // Public buyers only see a category inside its sales window (unset
  // start = on sale now, unset end = no close date). The organizer Box
  // Office passes `true` so door sales still work after online close.
  ignoreSalesWindow = false,
  // Effective BoxOfficeZone ticket fee % for this festival (see
  // src/lib/server/ticket-fee.ts). 0 for Standard-tier organizers.
  feePct = 0,
): TicketConfig {
  const now = new Date();

  const visible = ticketTypes.filter((t) => {
    if (ignoreSalesWindow) return true;
    if (t.salesStart && now < t.salesStart) return false;
    if (t.salesEnd && now > t.salesEnd) return false;
    return true;
  });

  // A slot needs both a date and a time to be sellable — an organizer who
  // hasn't finished setting up a ticket type (or a venue/date row) yet
  // shouldn't have it shown to buyers as a confusing "General Admission" /
  // "TBD" placeholder.
  const slots: Slot[] = [];
  for (const t of visible) {
    if (t.venueDates.length > 0) {
      for (const vd of t.venueDates) {
        if (!vd.date || !vd.time) continue;
        slots.push({ venueId: vd.venueId, title: vd.title, date: vd.date, time: vd.time, timeTo: vd.timeTo, ticket: t });
      }
    } else if (t.date && t.time) {
      slots.push({ venueId: null, title: null, date: t.date, time: t.time, timeTo: null, ticket: t });
    }
  }

  // Keyed by venue + date + time, so two different showtimes on the same
  // venue/date (e.g. a matinee and an evening screening) stay distinct
  // instead of silently merging into one slot.
  const groups = new Map<string, Slot[]>();
  for (const s of slots) {
    const key = `${s.venueId ?? "none"}::${s.date ?? "__general__"}::${s.time ?? "__none__"}`;
    const list = groups.get(key) ?? [];
    list.push(s);
    groups.set(key, list);
  }

  const dateGroups: TicketDateGroup[] = Array.from(groups.entries()).map(([key, slotList]) => {
    const types = slotList.map((s) => s.ticket);
    const sorted = [...types].sort((a, b) => a.sortOrder - b.sortOrder);
    const byPriceDesc = [...sorted].sort((a, b) => Number(b.price) - Number(a.price));
    const colorByTypeId = new Map<string, TicketColor>();
    byPriceDesc.forEach((t, i) => colorByTypeId.set(t.id, COLOR_ORDER[i % COLOR_ORDER.length]));

    const options: TicketOption[] = sorted.map((t) => {
      const ordered = orderedQtyByType[t.id] ?? 0;
      const remaining = t.quantity - ordered;
      let availability: TicketAvailability | undefined;
      if (remaining <= 0) availability = "sold-out";
      else if (remaining <= Math.max(5, Math.round(t.quantity * 0.1))) availability = "limited";

      return {
        id: t.id,
        name: t.name,
        description: t.description ?? "",
        perks: t.perks ?? [],
        color: colorByTypeId.get(t.id) ?? "blue",
        price: Number(t.price),
        quantity: t.quantity,
        remaining: Math.max(0, remaining),
        availability,
        formConfig: (t.checkoutFormConfig as TicketFormConfig | null) ?? null,
        absorbFees: t.absorbFees ?? true,
        feePct: t.type === "free" || Number(t.price) <= 0 ? 0 : feePct,
      };
    });

    return {
      key,
      venueId: slotList[0].venueId,
      title: slotList[0].title,
      rawDate: slotList[0].date,
      date: formatDate(slotList[0].date),
      time: formatTimeRange(slotList[0].time, slotList[0].timeTo),
      rawTime: slotList[0].time,
      rawTimeTo: slotList[0].timeTo,
      options,
    };
  });

  dateGroups.sort((a, b) => {
    const da = new Date(a.rawDate ?? "").getTime();
    const db = new Date(b.rawDate ?? "").getTime();
    if (!isNaN(da) && !isNaN(db) && da !== db) return da - db;
    return (a.rawTime ?? "").localeCompare(b.rawTime ?? "");
  });

  return { dateGroups };
}

export type TicketTimeSlot = { key: string; title: string | null; rawTime: string | null; rawTimeTo: string | null; time: string };
export type TicketDateOption = { rawDate: string | null; title: string | null; date: string; times: TicketTimeSlot[] };

// Collapses a list of (already venue-filtered) date groups into one entry
// per distinct date, each carrying the list of times available on that
// date — lets the UI do a Venue -> Date -> Time -> Ticket type cascade.
// `title` (e.g. "Opening Ceremony") is carried up from the first time slot —
// in practice a date maps to a single named session, so this is almost
// always the date's only title anyway.
export function groupDateGroupsByDate(groups: TicketDateGroup[]): TicketDateOption[] {
  const byDate = new Map<string, TicketDateOption>();
  for (const dg of groups) {
    const dateKey = dg.rawDate ?? dg.date;
    if (!byDate.has(dateKey)) byDate.set(dateKey, { rawDate: dg.rawDate, title: dg.title, date: dg.date, times: [] });
    byDate.get(dateKey)!.times.push({ key: dg.key, title: dg.title, rawTime: dg.rawTime, rawTimeTo: dg.rawTimeTo, time: dg.time });
  }
  return Array.from(byDate.values());
}
