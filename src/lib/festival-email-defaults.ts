export type SelectionStatus =
  | "Selected" | "Nominee" | "Not Selected" | "Under Review"
  | "Award/Prize Winner" | "Finalist" | "Semi-Finalist" | "Quarter-Finalist"
  | "Group Stage" | "Honourable Mention";

export type SubmissionStatus = "In Consideration" | "Disqualified" | "Withdrawn";

export const SELECTION_STATUSES: SelectionStatus[] = [
  "Selected", "Nominee", "Not Selected", "Under Review",
  "Award/Prize Winner", "Finalist", "Semi-Finalist", "Quarter-Finalist",
  "Group Stage", "Honourable Mention",
];

export const SUBMISSION_STATUSES: SubmissionStatus[] = ["In Consideration", "Disqualified", "Withdrawn"];

export const FESTIVAL_EMAIL_VARIABLES = ["[Filmmaker Name]", "[Project Title]", "[Category Name]", "[Festival Name]", "[Festival Year]"];

function toHtml(text: string) {
  return text.split("\n\n").map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");
}

export type DefaultFestivalTemplate = { status: string; subject: string; bodyHtml: string; autoSend: boolean };

// Seeds the panel before an organizer has saved anything, and is the
// fallback the submissions PATCH route / result-email sweep use when no row
// exists yet in FestivalEmailTemplate for a given category+status.
export const DEFAULT_SELECTION_TEMPLATES: DefaultFestivalTemplate[] = [
  { status: "Selected", subject: "Congratulations! Your project is Officially Selected", bodyHtml: toHtml("Dear [Filmmaker Name],\n\nWe are pleased to inform you that your project '[Project Title]' has been officially selected for the [Festival Name] [Festival Year].\n\nOur team will contact you soon with screening details and materials requests.\n\nBest regards,\nThe Festival Committee"), autoSend: false },
  { status: "Nominee", subject: "Official Nomination Announcement!", bodyHtml: toHtml("Dear [Filmmaker Name],\n\nWe are thrilled to announce that '[Project Title]' is nominated for '[Category Name]' at the [Festival Name].\n\nCongratulations on this achievement!\n\nBest regards,\nThe Festival Committee"), autoSend: false },
  { status: "Not Selected", subject: "Submission Update: [Project Title]", bodyHtml: toHtml("Dear [Filmmaker Name],\n\nThank you for submitting '[Project Title]' to the [Festival Name].\n\nUnfortunately, we were unable to include your project in our lineup this season. We wish you the best of luck with your circuit run.\n\nSincerely,\nThe Festival Committee"), autoSend: false },
  { status: "Under Review", subject: "Your Project is Currently Under Review", bodyHtml: toHtml("Dear [Filmmaker Name],\n\nWe wanted to let you know that '[Project Title]' is currently under review by our selection committee at the [Festival Name] [Festival Year].\n\nYou will be notified as soon as a decision has been made.\n\nBest regards,\nThe Festival Committee"), autoSend: false },
  { status: "Award/Prize Winner", subject: "You've Won an Award at [Festival Name]!", bodyHtml: toHtml("Dear [Filmmaker Name],\n\nIt is our great honour to announce that '[Project Title]' has been selected as an Award/Prize Winner at the [Festival Name] [Festival Year].\n\nPlease contact us to arrange your award details.\n\nCongratulations!\n\nBest regards,\nThe Festival Committee"), autoSend: false },
  { status: "Finalist", subject: "[Project Title] is a Finalist at [Festival Name]", bodyHtml: toHtml("Dear [Filmmaker Name],\n\nCongratulations! '[Project Title]' has been selected as a Finalist at the [Festival Name] [Festival Year].\n\nBest regards,\nThe Festival Committee"), autoSend: false },
  { status: "Semi-Finalist", subject: "[Project Title] Advances as a Semi-Finalist", bodyHtml: toHtml("Dear [Filmmaker Name],\n\n'[Project Title]' has advanced to the Semi-Finalist round at the [Festival Name] [Festival Year].\n\nBest regards,\nThe Festival Committee"), autoSend: false },
  { status: "Quarter-Finalist", subject: "[Project Title] is a Quarter-Finalist at [Festival Name]", bodyHtml: toHtml("Dear [Filmmaker Name],\n\n'[Project Title]' has been selected as a Quarter-Finalist at the [Festival Name] [Festival Year].\n\nBest regards,\nThe Festival Committee"), autoSend: false },
  { status: "Group Stage", subject: "[Project Title] Has Entered the Group Stage", bodyHtml: toHtml("Dear [Filmmaker Name],\n\n'[Project Title]' has successfully entered the Group Stage of the [Festival Name] [Festival Year] selection process.\n\nBest regards,\nThe Festival Committee"), autoSend: false },
  { status: "Honourable Mention", subject: "Honourable Mention — [Project Title]", bodyHtml: toHtml("Dear [Filmmaker Name],\n\nWe are delighted to present '[Project Title]' with an Honourable Mention at the [Festival Name] [Festival Year].\n\nCongratulations!\n\nBest regards,\nThe Festival Committee"), autoSend: false },
];

export const DEFAULT_SUBMISSION_TEMPLATES: DefaultFestivalTemplate[] = [
  { status: "In Consideration", subject: "Your Project is Being Considered — [Project Title]", bodyHtml: toHtml("Dear [Filmmaker Name],\n\nWe are pleased to let you know that '[Project Title]' is currently in consideration for the [Festival Name] [Festival Year].\n\nOur programming team is actively reviewing your submission and we will be in touch with a final decision soon.\n\nThank you for your patience.\n\nBest regards,\nThe Festival Committee"), autoSend: false },
  { status: "Disqualified", subject: "Important Notice Regarding Your Submission — [Project Title]", bodyHtml: toHtml("Dear [Filmmaker Name],\n\nWe regret to inform you that '[Project Title]' has been disqualified from the [Festival Name] [Festival Year].\n\nThis decision was made based on our submission guidelines and eligibility criteria.\n\nSincerely,\nThe Festival Committee"), autoSend: false },
  { status: "Withdrawn", subject: "Submission Withdrawal Confirmed — [Project Title]", bodyHtml: toHtml("Dear [Filmmaker Name],\n\nThis email confirms that your submission '[Project Title]' has been successfully withdrawn from the [Festival Name] [Festival Year].\n\nIf this was done in error, please contact us as soon as possible.\n\nBest regards,\nThe Festival Committee"), autoSend: false },
];
