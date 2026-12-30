import type { Festival } from "@/lib/data";

/* ─────────────────────────────────────────────
   Types
───────────────────────────────────────────── */
export type TicketTypeDefinition = {
  id: string;
  name: string;        // "VIP", "Platinum", "Regular", "General Admission"
  description: string;
  perks: string[];
  color: "gold" | "blue" | "emerald" | "purple";
};

export type TicketDateOption = {
  date: string;       // "Jun 5, 2026"
  label: string;      // "Opening Night", "Day 3", "Closing Night"
  fromTime: string;   // "7 PM"
  toTime: string;     // "11 PM"
  timezone?: string;
  // price per ticketTypeId
  prices: Record<string, number>;
  // optional per-type availability override
  availability?: Record<string, "available" | "limited" | "sold-out">;
};

export type FestivalTicketConfig = {
  ticketTypes: TicketTypeDefinition[];
  dates: TicketDateOption[];
  schedulePdfUrl?: string;
};

/* ─────────────────────────────────────────────
   Per-festival configs  (keyed by fest.id)
───────────────────────────────────────────── */
const CONFIGS: Record<string, FestivalTicketConfig> = {

  /* ── Tribeca Film Festival ── */
  "1": {
    ticketTypes: [
      {
        id: "vip",
        name: "VIP Access",
        description: "The premier Tribeca experience with full backstage privileges",
        perks: [
          "Front-row & reserved priority seating",
          "VIP lounge access & open bar",
          "Filmmaker meet & greet sessions",
          "Exclusive festival merchandise bag",
          "Dedicated concierge service",
        ],
        color: "gold",
      },
      {
        id: "premium",
        name: "Premium Pass",
        description: "Enhanced access for the dedicated film enthusiast",
        perks: [
          "Reserved priority seating",
          "All screening access",
          "Opening & closing ceremonies",
          "Festival program booklet",
        ],
        color: "blue",
      },
      {
        id: "general",
        name: "General Admission",
        description: "Full festival access at an accessible price",
        perks: [
          "Access to all public screenings",
          "Festival program booklet",
          "Standard seating — first come, first served",
        ],
        color: "emerald",
      },
    ],
    dates: [
      {
        date: "Jun 5, 2026",
        label: "Opening Night",
        fromTime: "7 PM",
        toTime: "11 PM",
        timezone: "EST",
        prices: { vip: 300, premium: 150, general: 75 },
        availability: { vip: "limited" },
      },
      {
        date: "Jun 8, 2026",
        label: "Weekend Screenings",
        fromTime: "10 AM",
        toTime: "8 PM",
        timezone: "EST",
        prices: { vip: 250, premium: 120, general: 55 },
      },
      {
        date: "Jun 12, 2026",
        label: "Midweek Screenings",
        fromTime: "10 AM",
        toTime: "7 PM",
        timezone: "EST",
        prices: { vip: 250, premium: 120, general: 50 },
      },
      {
        date: "Jun 16, 2026",
        label: "Closing Night",
        fromTime: "6 PM",
        toTime: "11 PM",
        timezone: "EST",
        prices: { vip: 280, premium: 140, general: 65 },
        availability: { general: "limited" },
      },
    ],
    schedulePdfUrl: "/schedules/tribeca-schedule.pdf",
  },

  /* ── Cannes Short Film Corner ── */
  "2": {
    ticketTypes: [
      {
        id: "vip",
        name: "VIP Pass",
        description: "All-access pass including evening galas and industry events",
        perks: [
          "Front-row seating at all screenings",
          "Access to Palais des Festivals VIP lounge",
          "Invitation to exclusive industry dinners",
          "Official festival delegate badge",
          "Festival catalogue & press kit",
        ],
        color: "gold",
      },
      {
        id: "industry",
        name: "Industry Pass",
        description: "Full professional access for film industry delegates",
        perks: [
          "Priority seating at all screenings",
          "Industry networking sessions",
          "Festival catalogue",
          "Delegate badge",
        ],
        color: "blue",
      },
      {
        id: "general",
        name: "General Admission",
        description: "Standard public access to screenings",
        perks: [
          "All public screening access",
          "Standard festival seating",
          "Festival program",
        ],
        color: "emerald",
      },
    ],
    dates: [
      {
        date: "May 14, 2026",
        label: "Opening Ceremony",
        fromTime: "6 PM",
        toTime: "11 PM",
        timezone: "CET",
        prices: { vip: 350, industry: 160, general: 80 },
        availability: { vip: "limited", general: "limited" },
      },
      {
        date: "May 18, 2026",
        label: "Main Screenings",
        fromTime: "9 AM",
        toTime: "8 PM",
        timezone: "CET",
        prices: { vip: 280, industry: 130, general: 60 },
      },
      {
        date: "May 25, 2026",
        label: "Closing Gala",
        fromTime: "5 PM",
        toTime: "11 PM",
        timezone: "CET",
        prices: { vip: 320, industry: 150, general: 75 },
        availability: { vip: "sold-out" },
      },
    ],
    schedulePdfUrl: "/schedules/cannes-schedule.pdf",
  },

  /* ── SXSW Film Festival ── */
  "3": {
    ticketTypes: [
      {
        id: "platinum",
        name: "Platinum Badge",
        description: "Maximum access — the ultimate SXSW experience",
        perks: [
          "Priority access to all SXSW events",
          "Exclusive platinum lounges",
          "VIP parking & shuttle access",
          "Early access to all screenings",
          "Complimentary official merch",
        ],
        color: "gold",
      },
      {
        id: "film",
        name: "Film Badge",
        description: "Dedicated badge for film enthusiasts & professionals",
        perks: [
          "Priority access to all film events",
          "SXSW Film Festival screenings",
          "Featured sessions & panels",
          "Official SXSW Film badge",
        ],
        color: "blue",
      },
      {
        id: "daypass",
        name: "Day Pass",
        description: "Single-day access to selected screenings",
        perks: [
          "One full day of film screenings",
          "Standard venue access",
          "Day-of program guide",
        ],
        color: "emerald",
      },
    ],
    dates: [
      {
        date: "Mar 13, 2026",
        label: "Opening Day",
        fromTime: "10 AM",
        toTime: "9 PM",
        timezone: "CT",
        prices: { platinum: 1250, film: 495, daypass: 65 },
        availability: { platinum: "limited" },
      },
      {
        date: "Mar 15, 2026",
        label: "Weekend",
        fromTime: "9 AM",
        toTime: "10 PM",
        timezone: "CT",
        prices: { platinum: 1250, film: 495, daypass: 75 },
      },
      {
        date: "Mar 18, 2026",
        label: "Midweek",
        fromTime: "10 AM",
        toTime: "8 PM",
        timezone: "CT",
        prices: { platinum: 1250, film: 495, daypass: 65 },
      },
      {
        date: "Mar 21, 2026",
        label: "Closing Day",
        fromTime: "10 AM",
        toTime: "7 PM",
        timezone: "CT",
        prices: { platinum: 1250, film: 495, daypass: 55 },
      },
    ],
    schedulePdfUrl: "/schedules/sxsw-schedule.pdf",
  },

  /* ── BFI London Film Festival ── */
  "5": {
    ticketTypes: [
      {
        id: "vip",
        name: "BFI Patron",
        description: "Exclusive patron access with luxury hospitality",
        perks: [
          "Priority booking for all screenings",
          "BFI Southbank patron lounge",
          "Invitation to gala premieres",
          "Dedicated patron support line",
          "Annual BFI membership included",
        ],
        color: "gold",
      },
      {
        id: "premium",
        name: "BFI Member",
        description: "Enhanced access with BFI membership benefits",
        perks: [
          "Early booking access",
          "Priority seating at selected events",
          "Festival programme booklet",
          "BFI membership for one year",
        ],
        color: "blue",
      },
      {
        id: "general",
        name: "General Ticket",
        description: "Standard public access to screenings",
        perks: [
          "Access to booked screenings",
          "Standard seating",
          "Festival programme",
        ],
        color: "emerald",
      },
    ],
    dates: [
      {
        date: "Oct 7, 2026",
        label: "Gala Opening",
        fromTime: "6 PM",
        toTime: "11 PM",
        timezone: "GMT",
        prices: { vip: 250, premium: 95, general: 45 },
        availability: { vip: "limited" },
      },
      {
        date: "Oct 12, 2026",
        label: "Main Programme",
        fromTime: "10 AM",
        toTime: "8 PM",
        timezone: "GMT",
        prices: { vip: 200, premium: 75, general: 35 },
      },
      {
        date: "Oct 18, 2026",
        label: "Closing Gala",
        fromTime: "5 PM",
        toTime: "11 PM",
        timezone: "GMT",
        prices: { vip: 230, premium: 90, general: 42 },
        availability: { vip: "limited", premium: "limited" },
      },
    ],
    schedulePdfUrl: "/schedules/bfi-schedule.pdf",
  },

  /* ── Sundance Film Festival ── */
  "9": {
    ticketTypes: [
      {
        id: "vip",
        name: "Sundance VIP",
        description: "The pinnacle of the Sundance experience",
        perks: [
          "All-access priority seating",
          "Sundance House VIP access",
          "Private filmmaker receptions",
          "Exclusive panel Q&A access",
          "Official Sundance merchandise",
        ],
        color: "gold",
      },
      {
        id: "premier",
        name: "Premier Pass",
        description: "Top-tier access for serious film industry professionals",
        perks: [
          "Priority access to all screenings",
          "Industry networking events",
          "First access to tickets",
          "Sundance programme book",
        ],
        color: "blue",
      },
      {
        id: "general",
        name: "General Festival",
        description: "Standard festival access for film lovers",
        perks: [
          "Access to all public screenings",
          "Standard seating",
          "Standby line access",
        ],
        color: "emerald",
      },
    ],
    dates: [
      {
        date: "Jan 22, 2026",
        label: "Opening Night",
        fromTime: "6 PM",
        toTime: "11 PM",
        timezone: "MT",
        prices: { vip: 400, premier: 195, general: 85 },
        availability: { vip: "limited", premier: "limited" },
      },
      {
        date: "Jan 25, 2026",
        label: "Weekend Programme",
        fromTime: "9 AM",
        toTime: "9 PM",
        timezone: "MT",
        prices: { vip: 350, premier: 165, general: 70 },
      },
      {
        date: "Feb 1, 2026",
        label: "Closing Night",
        fromTime: "5 PM",
        toTime: "11 PM",
        timezone: "MT",
        prices: { vip: 380, premier: 185, general: 80 },
        availability: { vip: "sold-out", premier: "limited" },
      },
    ],
    schedulePdfUrl: "/schedules/sundance-schedule.pdf",
  },

  /* ── Toronto International Film Festival ── */
  "8": {
    ticketTypes: [
      {
        id: "platinum",
        name: "Platinum Package",
        description: "Exclusive TIFF experience with red-carpet access",
        perks: [
          "Red-carpet gala premiere access",
          "TIFF Bell Lightbox VIP lounge",
          "Priority booking for all screenings",
          "Official delegate badge",
          "Complimentary shuttle service",
        ],
        color: "gold",
      },
      {
        id: "standard",
        name: "Festival Package",
        description: "Core festival access for film enthusiasts",
        perks: [
          "Priority access to public screenings",
          "Industry events access",
          "TIFF programme guide",
          "Festival badge",
        ],
        color: "blue",
      },
      {
        id: "economy",
        name: "Economy Pass",
        description: "Budget-friendly access to selected screenings",
        perks: [
          "Selected public screenings",
          "Standby access to galas",
          "Festival programme",
        ],
        color: "emerald",
      },
    ],
    dates: [
      {
        date: "Sep 10, 2026",
        label: "Opening Gala",
        fromTime: "7 PM",
        toTime: "11 PM",
        timezone: "ET",
        prices: { platinum: 500, standard: 175, economy: 60 },
        availability: { platinum: "limited" },
      },
      {
        date: "Sep 14, 2026",
        label: "Main Programme",
        fromTime: "9 AM",
        toTime: "9 PM",
        timezone: "ET",
        prices: { platinum: 450, standard: 150, economy: 50 },
      },
      {
        date: "Sep 20, 2026",
        label: "Closing Night",
        fromTime: "6 PM",
        toTime: "11 PM",
        timezone: "ET",
        prices: { platinum: 480, standard: 165, economy: 55 },
        availability: { economy: "limited" },
      },
    ],
    schedulePdfUrl: "/schedules/tiff-schedule.pdf",
  },

  /* ── Berlinale ── */
  "12": {
    ticketTypes: [
      {
        id: "vip",
        name: "VIP Delegate",
        description: "Full delegate access including all industry events",
        perks: [
          "Priority access to all screenings",
          "European Film Market access",
          "Industry networking receptions",
          "Official delegate badge & bag",
          "Berlinale Palast VIP access",
        ],
        color: "gold",
      },
      {
        id: "standard",
        name: "Standard Delegate",
        description: "Festival access for professionals and enthusiasts",
        perks: [
          "All public competition screenings",
          "Berlinale Talent events",
          "Official programme guide",
          "Delegate accreditation",
        ],
        color: "blue",
      },
      {
        id: "student",
        name: "Student Pass",
        description: "Discounted access for students with valid ID",
        perks: [
          "Selected public screenings",
          "Berlinale Talent workshops",
          "Student programme booklet",
        ],
        color: "purple",
      },
    ],
    dates: [
      {
        date: "Feb 11, 2026",
        label: "Opening Night",
        fromTime: "7 PM",
        toTime: "11 PM",
        timezone: "CET",
        prices: { vip: 380, standard: 130, student: 45 },
        availability: { vip: "limited" },
      },
      {
        date: "Feb 15, 2026",
        label: "Competition Days",
        fromTime: "9 AM",
        toTime: "8 PM",
        timezone: "CET",
        prices: { vip: 320, standard: 110, student: 38 },
      },
      {
        date: "Feb 21, 2026",
        label: "Awards Night",
        fromTime: "6 PM",
        toTime: "11 PM",
        timezone: "CET",
        prices: { vip: 360, standard: 125, student: 42 },
        availability: { student: "limited" },
      },
    ],
    schedulePdfUrl: "/schedules/berlinale-schedule.pdf",
  },
};

/* ─────────────────────────────────────────────
   Default ticket types (universal fallback)
───────────────────────────────────────────── */
const DEFAULT_TICKET_TYPES: TicketTypeDefinition[] = [
  {
    id: "vip",
    name: "VIP Access",
    description: "Premium festival experience with exclusive benefits",
    perks: [
      "Front-row priority seating",
      "VIP lounge access",
      "Filmmaker meet & greet",
      "Exclusive festival merchandise",
    ],
    color: "gold",
  },
  {
    id: "premium",
    name: "Premium Pass",
    description: "Enhanced experience for dedicated festival-goers",
    perks: [
      "Reserved priority seating",
      "Full screening access",
      "Opening & closing ceremonies",
      "Festival programme booklet",
    ],
    color: "blue",
  },
  {
    id: "general",
    name: "General Admission",
    description: "Full access to the festival at an accessible price",
    perks: [
      "All public screenings",
      "Festival programme booklet",
      "Standard seating — first come, first served",
    ],
    color: "emerald",
  },
];

/* ─────────────────────────────────────────────
   Parse event date string into date options
   e.g. "Jun 5-16, 2026" → 3 key dates
───────────────────────────────────────────── */
function buildDefaultDates(fest: Festival): TicketDateOption[] {
  const prices = { vip: 150, premium: 75, general: 35 };
  const fromTime = fest.fromTime || "10 AM";
  const toTime   = fest.toTime   || "7 PM";
  const tz       = fest.timezone;

  // Try to parse "Mon DD-DD, YYYY" or "Mon DD – DD, YYYY"
  const rangeRx = /([A-Za-z]+)\s+(\d+)[–\-–](\d+),\s*(\d{4})/;
  const m = fest.eventDate.match(rangeRx);

  if (m) {
    const [, mon, s, e, yr] = m;
    const start = parseInt(s);
    const end   = parseInt(e);
    const mid   = Math.floor((start + end) / 2);

    return [
      {
        date: `${mon} ${start}, ${yr}`,
        label: "Opening Day",
        fromTime, toTime, timezone: tz,
        prices: { vip: prices.vip * 1.2 | 0, premium: prices.premium * 1.2 | 0, general: prices.general * 1.2 | 0 },
        availability: { vip: "limited" },
      },
      {
        date: `${mon} ${mid}, ${yr}`,
        label: `Day ${mid - start + 1}`,
        fromTime, toTime, timezone: tz,
        prices,
      },
      {
        date: `${mon} ${end}, ${yr}`,
        label: "Closing Day",
        fromTime, toTime, timezone: tz,
        prices: { vip: prices.vip * 1.1 | 0, premium: prices.premium * 1.1 | 0, general: prices.general * 1.1 | 0 },
      },
    ];
  }

  // Single date fallback
  return [
    {
      date: fest.eventDate,
      label: "Event Day",
      fromTime, toTime, timezone: tz,
      prices,
    },
  ];
}

/* ─────────────────────────────────────────────
   Public API
───────────────────────────────────────────── */
export function getTicketConfig(fest: Festival): FestivalTicketConfig {
  const specific = CONFIGS[String(fest.id)];
  if (specific) return specific;

  return {
    ticketTypes: DEFAULT_TICKET_TYPES,
    dates: buildDefaultDates(fest),
    schedulePdfUrl: "/schedules/festival-schedule.pdf",
  };
}
