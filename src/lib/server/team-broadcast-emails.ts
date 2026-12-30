import { substituteVariables } from "@/lib/email-variables";
import { sendEmail } from "@/lib/email";
import { organizerBroadcastEmail, EMAIL_REASON } from "@/lib/email-templates";
import { getFestivalEmailBranding } from "@/lib/server/festival-email-branding";

// The Variables chips in the Team & Roles > User Email Setup composer just
// insert literal placeholder text (e.g. "[Recipient Name]") into the rich
// editor — this is what turns those placeholders into real per-recipient
// values at send time.
export function substituteBroadcastVariables(
  text: string,
  vars: { recipientName: string; festivalName: string; festivalYear: string; role: string },
  mode: "subject" | "html" = "subject",
): string {
  return substituteVariables(text, {
    "[Recipient Name]": vars.recipientName,
    "[Festival Name]": vars.festivalName,
    "[Festival Year]": vars.festivalYear,
    "[Role]": vars.role,
  }, mode);
}

export async function sendTeamBroadcastEmail(params: { to: string; subject: string; bodyHtml: string; festivalName: string; festivalId?: string }) {
  const { to, subject, bodyHtml, festivalName, festivalId } = params;
  const { coverUrl, logoUrl } = await getFestivalEmailBranding(festivalId);
  await sendEmail({
    to,
    subject,
    html: organizerBroadcastEmail({ festivalName, bodyHtml, coverUrl, logoUrl, footerReason: EMAIL_REASON.team }),
  });
}
