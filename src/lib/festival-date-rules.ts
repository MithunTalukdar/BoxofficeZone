// The order a festival's dates must follow (organizer Manage Festival, admin edits, results publishing):
//
//   Submission Open  <=  every Deadline  <=  Last / Final Deadline  <=  Notification Date
//     <=  every Event Date and Voting Date  <=  Result Date
//
// "Not greater than" means the same day is fine. Results can only be published once the event dates and
// the voting window have ended. Dependency-free so the client form and the servers share the exact rule.

type DateLike = string | Date | null | undefined;

export type FestivalDateRuleInput = {
  openDate?: DateLike;
  /** Deadline rounds in order — the LAST one is the Last / Final Deadline. */
  deadlines?: { title?: string | null; date?: DateLike }[];
  notificationDate?: DateLike;
  eventDates?: DateLike[];
  votingStart?: DateLike;
  votingEnd?: DateLike;
  resultDate?: DateLike;
};

/** The calendar day ("YYYY-MM-DD") of a date input value or stored Date, or null. */
export function dayOf(value: DateLike): string | null {
  if (!value) return null;
  if (typeof value === "string") {
    const day = value.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(value) || !Number.isFinite(Date.parse(value))) return null;
    return new Date(day + "T00:00:00Z").toISOString().slice(0, 10) === day ? day : null;
  }
  return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, 10);
}

function pretty(day: string) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

type Item = { day: string; label: string };
type Group = { items: Item[] };

/** The first broken rule as a plain sentence, or null when every date is in the right order. */
export function checkFestivalDateOrder(input: FestivalDateRuleInput): string | null {
  const item = (value: DateLike, label: string): Item[] => {
    const day = dayOf(value);
    return day ? [{ day, label }] : [];
  };

  const values = [input.openDate, input.notificationDate, input.votingStart, input.votingEnd, input.resultDate,
    ...(input.eventDates ?? []), ...(input.deadlines ?? []).map((entry) => entry.date)];
  if (values.some((value) => value && !dayOf(value))) return "Enter a valid calendar date.";
  if (input.votingStart && input.votingEnd && new Date(input.votingStart) > new Date(input.votingEnd)) {
    return "Voting cannot end before it starts.";
  }

  const rounds = (input.deadlines ?? []).filter((d) => dayOf(d.date));
  const finalRound = rounds.length > 0 ? rounds[rounds.length - 1] : null;
  const earlierRounds = rounds.slice(0, -1);

  const groups: Group[] = [
    { items: item(input.openDate, "Submission Open Date") },
    ...earlierRounds.map((d) => ({ items: item(d.date, d.title?.trim() ? `the "${d.title.trim()}" deadline` : "a deadline") })),
    { items: finalRound ? item(finalRound.date, "the Last / Final Deadline") : [] },
    { items: item(input.notificationDate, "the Notification Date") },
    {
      items: [
        ...(input.eventDates ?? []).flatMap((d) => item(d, "an Event Date")),
        ...item(input.votingStart, "the Voting start date"),
        ...item(input.votingEnd, "the Voting end date"),
      ],
    },
    { items: item(input.resultDate, "the Result Date") },
  ].filter((g) => g.items.length > 0);

  for (let i = 1; i < groups.length; i++) {
    const latestBefore = groups[i - 1].items.reduce((a, b) => (b.day > a.day ? b : a));
    const earliestHere = groups[i].items.reduce((a, b) => (b.day < a.day ? b : a));
    if (latestBefore.day > earliestHere.day) {
      return `${cap(latestBefore.label)} (${pretty(latestBefore.day)}) can't be later than ${earliestHere.label} (${pretty(earliestHere.day)}). Dates must run in this order: Submission Open → Deadlines → Last / Final Deadline → Notification → Event & Voting dates → Result.`;
    }
  }
  return null;
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * When results may first be published: once the last event date (that whole day) and the voting window
 * have ended. null = nothing to wait for (no event dates / voting window on record).
 */
export function resultsPublishableFrom(input: { eventEndDate?: DateLike; votingEndAt?: Date | null }): Date | null {
  const times: number[] = [];
  const eventEnd = dayOf(input.eventEndDate);
  if (eventEnd) times.push(new Date(`${eventEnd}T00:00:00Z`).getTime() + 24 * 60 * 60 * 1000);
  if (input.votingEndAt && !Number.isNaN(input.votingEndAt.getTime())) times.push(input.votingEndAt.getTime());
  return times.length > 0 ? new Date(Math.max(...times)) : null;
}
