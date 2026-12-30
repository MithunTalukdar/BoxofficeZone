export type WebhookEventDef = { id: string; label: string; description: string };
export type WebhookEventGroup = { group: string; events: WebhookEventDef[] };

export const CREATOR_EVENT_GROUPS: WebhookEventGroup[] = [
  {
    group: "Submissions",
    events: [
      { id: "submission.created", label: "Submission Created", description: "A new festival submission is created from one of your projects." },
      { id: "submission.status_changed", label: "Submission Status Changed", description: "A submission is accepted, rejected, or waitlisted." },
      { id: "submission.withdrawn", label: "Submission Withdrawn", description: "You withdraw a submission from a festival." },
      { id: "review.received", label: "Review Received", description: "A festival publishes jury feedback on your submission." },
      { id: "laurel.awarded", label: "Laurel Awarded", description: "Your project receives an official selection or award laurel." },
      { id: "results.published", label: "Results Published", description: "A festival you submitted to publishes its results." },
    ],
  },
  {
    group: "Tickets & Membership",
    events: [
      { id: "ticket.purchased", label: "Ticket Purchased", description: "You purchase a ticket to a festival screening." },
      { id: "membership.updated", label: "Membership Updated", description: "Your BoxOfficeZone membership plan changes." },
    ],
  },
  {
    group: "Account",
    events: [
      { id: "profile.updated", label: "Profile Updated", description: "Your creator profile details are updated." },
      { id: "design_service.completed", label: "Design Request Completed", description: "A design service you requested is delivered." },
    ],
  },
];

export const ORGANIZER_EVENT_GROUPS: WebhookEventGroup[] = [
  {
    group: "Submissions & Judging",
    events: [
      { id: "submission.created", label: "New Submission Received", description: "A creator or submitter submits a project to one of your festivals." },
      { id: "submission.status_changed", label: "Submission Status Changed", description: "A submission is accepted, rejected, or waitlisted." },
      { id: "judge.score_submitted", label: "Judge Score Submitted", description: "A judge submits a score for a submission." },
      { id: "results.published", label: "Results Published", description: "You publish official selection or award results." },
    ],
  },
  {
    group: "Tickets & Payments",
    events: [
      { id: "ticket.purchased", label: "Ticket Purchased", description: "An attendee purchases a ticket to your festival." },
      { id: "attendee.checked_in", label: "Attendee Checked In", description: "An attendee checks in at your box office." },
      { id: "payout.completed", label: "Payout Completed", description: "A payout for ticket or submission revenue is completed." },
      { id: "discount_code.redeemed", label: "Discount Code Redeemed", description: "A discount or waiver code is redeemed at checkout." },
    ],
  },
  {
    group: "Festival",
    events: [
      { id: "festival.verification_approved", label: "Festival Verification Approved", description: "Your festival's verification status is approved." },
    ],
  },
];

export const CREATOR_EVENT_IDS = CREATOR_EVENT_GROUPS.flatMap(g => g.events.map(e => e.id));
export const ORGANIZER_EVENT_IDS = ORGANIZER_EVENT_GROUPS.flatMap(g => g.events.map(e => e.id));
