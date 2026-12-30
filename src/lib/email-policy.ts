// Footer content shared by every custom (organizer-written) email and the Email Setup previews.
// There is no "unsubscribe" link on purpose — the platform has no subscription concept.
export const EMAIL_POLICY_LINKS: { label: string; tab: string }[] = [
  { label: "Privacy Policy", tab: "privacy-policy" },
  { label: "Terms & Conditions", tab: "terms-and-conditions" },
  { label: "Refund & Cancellation Policy", tab: "refund-and-cancellation-policy" },
  { label: "Data Policy", tab: "data-policy" },
];

// Why the recipient got the mail — shown above the policy links in the footer.
export const EMAIL_REASON = {
  ticket: "You received this because you purchased a ticket to this event.",
  submission: "You received this because you submitted a project to this festival.",
  team: "You received this because you're part of this festival's team.",
  generic: "You received this email from the festival you're connected with on BoxOfficeZone.",
} as const;
