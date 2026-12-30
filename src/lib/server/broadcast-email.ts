import { sendEmail } from "@/lib/email";
import { organizerBroadcastEmail } from "@/lib/email-templates";
import { getFestivalEmailBranding } from "@/lib/server/festival-email-branding";

export { substituteVariables } from "@/lib/email-variables";

export async function sendBroadcastEmail(params: {
  to: string;
  subject: string;
  bodyHtml: string;
  festivalName: string;
  festivalId?: string;
  footerReason?: string;
}) {
  const { to, subject, bodyHtml, festivalName, festivalId, footerReason } = params;
  const { coverUrl, logoUrl } = await getFestivalEmailBranding(festivalId);
  await sendEmail({
    to,
    subject,
    html: organizerBroadcastEmail({ festivalName, bodyHtml, coverUrl, logoUrl, footerReason }),
  });
}
