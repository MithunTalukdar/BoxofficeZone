import { Resend } from "resend";
import { withEmailFooter, buildEmailFooterText } from "@/lib/email-footer";

export interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  text?: string;
  idempotencyKey?: string;
  attachments?: { filename: string; content: Buffer }[];
}

export type EmailProvider = (params: SendEmailParams) => Promise<void>;

let resendClient: Resend | null = null;

function getResendClient(): Resend {
  if (!process.env.RESEND_API_KEY?.trim()) {
    throw new Error("RESEND_API_KEY is not configured.");
  }
  if (!process.env.RESEND_FROM_EMAIL?.trim()) {
    throw new Error("RESEND_FROM_EMAIL is not configured.");
  }
  return (resendClient ??= new Resend(process.env.RESEND_API_KEY));
}

const resendProvider: EmailProvider = async ({ to, subject, html, text, attachments, idempotencyKey }) => {
  const { error } = await getResendClient().emails.send({
    from: process.env.RESEND_FROM_EMAIL as string,
    to,
    subject,
    html,
    text,
    attachments,
  }, idempotencyKey ? { idempotencyKey } : undefined);
  if (error) throw new Error(error.message);
};

// The single line to change when swapping the underlying transport
// (e.g. to an SMTP-backed provider) — everything else in the app calls
// `sendEmail` and never touches the provider directly.
const activeProvider: EmailProvider = resendProvider;

// Every email BoxOfficeZone sends passes through here, so the standard footer
// (logo, address, support email, social links) is added once, centrally.
export async function sendEmail(params: SendEmailParams): Promise<void> {
  const html = await withEmailFooter(params.html);
  const text = params.text ? `${params.text}${buildEmailFooterText()}` : params.text;
  return activeProvider({ ...params, html, text });
}
