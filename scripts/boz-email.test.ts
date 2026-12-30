import test from "node:test";
import assert from "node:assert/strict";
import { substituteVariables, ticketScheduleVariables } from "../src/lib/email-variables";
import { DEFAULT_TICKET_TEMPLATES, TICKET_EMAIL_VARIABLES } from "../src/lib/ticket-email-defaults";
import { organizerBroadcastEmail } from "../src/lib/email-templates";

test("substitution preserves literal names and unknown fields in a single pass", () => {
  const vars = { "[Recipient Name]": "A $& [Role]", "[Role]": "Guest" };
  assert.equal(substituteVariables("Hi [Recipient Name] / [Role] / [Other]", vars), "Hi A $& [Role] / Guest / [Other]");
  assert.equal(substituteVariables("[Role]", { "[Role]": "Team\r\nMember" }), "Team Member");
});

test("HTML variables and festival names remain text in the original template", () => {
  const bodyHtml = substituteVariables("<p>[Name]</p>", { "[Name]": 'A & B <demo> "Q"' }, "html");
  assert.equal(bodyHtml, "<p>A &amp; B &lt;demo&gt; &quot;Q&quot;</p>");
  const html = organizerBroadcastEmail({ festivalName: "Demo <Festival>", bodyHtml });
  assert.ok(html.includes("Demo &lt;Festival&gt;"));
  assert.ok(html.includes(bodyHtml));
});

test("ticket emails use the booked slot and fall back to the ticket type", () => {
  const ticketType = { date: "2026-01-03", time: "10:00" };
  const slot = ticketScheduleVariables({
    eventDate: "2026-01-15", eventTime: "18:30", eventTimeTo: "20:00", venue: { name: "Hall" }, ticketType,
  }, "Fallback");
  assert.equal(slot["[Venue]"], "Hall");
  assert.match(slot["[Event Date]"], /15/);
  assert.equal(slot["[Event Time]"], "6:30 PM – 8:00 PM");
  const fallback = ticketScheduleVariables({
    eventDate: null, eventTime: null, eventTimeTo: null, venue: null, ticketType,
  }, "Fallback");
  assert.equal(fallback["[Venue]"], "Fallback");
  assert.equal(fallback["[Event Time]"], "10:00 AM");
  assert.notEqual(slot["[Event Date]"], fallback["[Event Date]"]);
});

test("all four ticket status templates render the schedule and every variable", () => {
  const vars = Object.fromEntries(TICKET_EMAIL_VARIABLES.map(field => [field, field.slice(1, -1)]));
  assert.equal(DEFAULT_TICKET_TEMPLATES.length, 4);
  for (const t of DEFAULT_TICKET_TEMPLATES) {
    const rendered = substituteVariables(t.bodyHtml, vars, "html");
    assert.doesNotMatch(rendered, /\[[A-Za-z ]+\]/);
    for (const field of ["Venue", "Event Time", "Event Date", "Attendee Name", "Order ID"]) assert.ok(rendered.includes(field));
  }
});
