import { formatDate, formatTimeRange } from "./ticket-mapper";

export function escapeEmailText(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

// Only the original template contains placeholders. A name containing
// another placeholder or a replacement sequence is always literal text.
export function substituteVariables(template: string, vars: Record<string, string>, mode: "subject" | "html" = "subject") {
  const rendered = template.replace(/\[[A-Za-z ]+\]/g, key => {
    if (!Object.prototype.hasOwnProperty.call(vars, key)) return key;
    return mode === "html" ? escapeEmailText(vars[key]) : vars[key];
  });
  return mode === "subject" ? rendered.replace(/[\r\n]+/g, " ").trim() : rendered;
}

export function ticketScheduleVariables(order: {
  eventDate: string | null;
  eventTime: string | null;
  eventTimeTo: string | null;
  venue: { name: string } | null;
  ticketType: { date: string | null; time: string | null };
}, location?: string | null) {
  const date = order.eventDate || order.ticketType.date;
  return {
    "[Event Date]": date ? formatDate(date) : "General admission",
    "[Event Time]": formatTimeRange(order.eventTime || order.ticketType.time, order.eventTimeTo) || "See ticket",
    "[Venue]": order.venue?.name || location || "See ticket",
  };
}
