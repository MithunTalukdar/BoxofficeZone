import { escapeEmailText } from "@/lib/email-variables";
import { getCurrencySymbol, formatMoney } from "@/lib/currency";
import { getSiteUrl, getEmailAssetBase } from "@/lib/site-url";
import { EMAIL_POLICY_LINKS, EMAIL_REASON } from "@/lib/email-policy";

export { EMAIL_REASON };

const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";

type BannerTone = "emerald" | "blue" | "amber" | "rose" | "violet";

const TONE_PALETTE: Record<BannerTone, { bg: string; border: string; accent: string; title: string; sub: string; badgeBg: string }> = {
  emerald: { bg: "#ecfdf5", border: "#a7f3d0", accent: "#059669", title: "#065f46", sub: "#047857", badgeBg: "#d1fae5" },
  blue:    { bg: "#eff6ff", border: "#bfdbfe", accent: "#0177cf", title: "#1e3a8a", sub: "#1d4ed8", badgeBg: "#dbeafe" },
  amber:   { bg: "#fffbeb", border: "#fde68a", accent: "#d97706", title: "#92400e", sub: "#b45309", badgeBg: "#fef3c7" },
  rose:    { bg: "#fef2f2", border: "#fecaca", accent: "#dc2626", title: "#991b1b", sub: "#b91c1c", badgeBg: "#fee2e2" },
  violet:  { bg: "#f5f3ff", border: "#ddd6fe", accent: "#6d28d9", title: "#4c1d95", sub: "#5b21b6", badgeBg: "#ede9fe" },
};

// The BoxOfficeZone logo with its name — table layout and explicit image size
// because email clients ignore most modern CSS.
function brandHeader(opts: { size?: number; marginBottom?: number; eyebrow?: string } = {}): string {
  const size = opts.size ?? 16;
  const marginBottom = opts.marginBottom ?? 0;
  const icon = Math.round(size * 2.15);
  const site = getEmailAssetBase();
  const eyebrowHtml = opts.eyebrow
    ? `<td align="right" style="vertical-align: middle; font-family: ${SANS}; font-size: 9.5px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: #64748b; padding-left: 12px; white-space: nowrap;">${opts.eyebrow}</td>`
    : "";
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width: 100%; border-collapse: collapse; margin: 0 0 ${marginBottom}px;"><tr><td style="vertical-align: middle;"><a href="${site}" style="text-decoration: none; display: inline-block;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse;"><tr><td style="padding: 0 10px 0 0; vertical-align: middle;"><img src="${site}/Boxofficezoneicon.png" alt="" width="${icon}" height="${icon}" style="display: block; border: 0; width: ${icon}px; height: ${icon}px; border-radius: 8px;" /></td><td style="vertical-align: middle; font-weight: 800; font-size: ${size + 2}px; letter-spacing: -0.02em; color: #0f172a; font-family: ${SANS};">BoxOffice<span style="color: #0177cf;">Zone</span></td></tr></table></a></td>${eyebrowHtml}</tr></table>`;
}

// Unified 600px classic-modern executive card sitting on a seamless #f3f4f8 canvas
// (matching buildEmailFooterHtml in src/lib/email-footer.ts).
function emailCard(bodyHtml: string, opts: { eyebrow?: string; footerNote?: string } = {}): string {
  return `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width: 100%; border-collapse: collapse; background-color: #f3f4f8; margin: 0; padding: 0;">
  <tr>
    <td align="center" style="padding: 28px 14px 8px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width: 600px; width: 100%; border-collapse: separate; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 8px 28px rgba(15, 23, 42, 0.06); font-family: ${SANS}; color: #0f172a;">
        <tr>
          <td style="height: 4px; line-height: 4px; font-size: 0; background-color: #0177cf; background-image: linear-gradient(90deg, #0177cf 0%, #6d28d9 55%, #c026d3 100%);">&nbsp;</td>
        </tr>
        <tr>
          <td style="padding: 20px 28px 16px; border-bottom: 1px solid #f1f5f9;">
            ${brandHeader({ size: 15, eyebrow: opts.eyebrow })}
          </td>
        </tr>
        <tr>
          <td style="padding: 26px 28px 28px; color: #334155; font-size: 14px; line-height: 1.65;">
            ${bodyHtml}
            ${opts.footerNote ? `<p style="font-size: 12px; color: #94a3b8; margin: 26px 0 0; padding-top: 16px; border-top: 1px solid #f1f5f9; line-height: 1.6;">${opts.footerNote}</p>` : ""}
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`;
}

function wrapper(bodyHtml: string, eyebrow = "Official Notice"): string {
  return emailCard(bodyHtml, {
    eyebrow,
    footerNote: "If you didn't request this, you can safely ignore this email.",
  });
}

function statusHero(tone: BannerTone, eyebrow: string, title: string, subtitle: string): string {
  const p = TONE_PALETTE[tone];
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width: 100%; border-collapse: separate; background-color: ${p.bg}; border: 1px solid ${p.border}; border-left: 4px solid ${p.accent}; border-radius: 12px; margin: 0 0 22px;">
      <tr>
        <td style="padding: 18px 20px;">
          <span style="display: inline-block; font-size: 9.5px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: ${p.accent}; background-color: ${p.badgeBg}; padding: 3px 9px; border-radius: 999px; margin-bottom: 8px;">${eyebrow}</span>
          <p style="margin: 0 0 4px; font-family: ${SERIF}; font-size: 21px; font-weight: 700; line-height: 1.25; color: ${p.title};">${title}</p>
          <p style="margin: 0; font-size: 13px; line-height: 1.55; color: ${p.sub};">${subtitle}</p>
        </td>
      </tr>
    </table>
  `;
}

function membershipBanner(bg: string, border: string, titleColor: string, subColor: string, title: string, subtitle: string): string {
  let accent = "#0177cf";
  let badgeBg = "#dbeafe";
  let eyebrow = "Update";
  if (bg === "#ecfdf5" || bg === "#f0fdf4") { accent = "#059669"; badgeBg = "#d1fae5"; eyebrow = "Confirmed"; }
  else if (bg === "#fffbeb" || bg === "#fefce8") { accent = "#d97706"; badgeBg = "#fef3c7"; eyebrow = "Notice"; }
  else if (bg === "#fff7ed") { accent = "#ea580c"; badgeBg = "#ffedd5"; eyebrow = "Status Change"; }
  else if (bg === "#fef2f2") { accent = "#dc2626"; badgeBg = "#fee2e2"; eyebrow = "Action Needed"; }
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width: 100%; border-collapse: separate; background-color: ${bg}; border: 1px solid ${border}; border-left: 4px solid ${accent}; border-radius: 12px; margin: 0 0 22px;">
      <tr>
        <td style="padding: 18px 20px;">
          <span style="display: inline-block; font-size: 9.5px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: ${accent}; background-color: ${badgeBg}; padding: 3px 9px; border-radius: 999px; margin-bottom: 8px;">${eyebrow}</span>
          <p style="margin: 0 0 4px; font-family: ${SERIF}; font-size: 21px; font-weight: 700; line-height: 1.25; color: ${titleColor};">${title}</p>
          <p style="margin: 0; font-size: 13px; line-height: 1.55; color: ${subColor};">${subtitle}</p>
        </td>
      </tr>
    </table>
  `;
}

function membershipWrapper(bannerHtml: string, bodyHtml: string): string {
  return emailCard(`${bannerHtml}${bodyHtml}`, { eyebrow: "Official Receipt" });
}

function detailCard(innerHtml: string): string {
  return `
    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px 20px; margin: 0 0 22px;">
      ${innerHtml}
    </div>
  `;
}

function detailKvRows(rows: [string, string, string?][]): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; font-size: 13.5px;">${rows
    .map(([label, value, style], idx) => {
      const border = idx === rows.length - 1 ? "" : "border-bottom: 1px solid #eef2f6;";
      return `<tr><td style="padding: 7px 12px 7px 0; ${border} color: #64748b; vertical-align: top;">${label}</td><td style="padding: 7px 0; ${border} text-align: right; font-weight: 700; color: #0f172a; vertical-align: top; ${style ?? ""}">${value}</td></tr>`;
    })
    .join("")}</table>`;
}

function otpCodeBox(otp: string, note: string): string {
  return `
    <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 14px; padding: 22px 18px; text-align: center; margin: 0 0 20px;">
      <p style="margin: 0 0 8px; font-size: 10px; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; color: #64748b;">One-Time Verification Code</p>
      <p style="margin: 0; font-family: 'Courier New', Courier, monospace; font-size: 34px; font-weight: 800; letter-spacing: 0.28em; color: #0f172a; padding-left: 0.28em;">${otp}</p>
      <p style="margin: 10px 0 0; font-size: 12px; color: #64748b;">${note}</p>
    </div>
  `;
}

function ctaButton(url: string, label: string, bgColor = "#0177cf", gradient?: string): string {
  const grad = gradient ?? (bgColor === "#0177cf" ? "linear-gradient(135deg, #0177cf 0%, #4f46e5 100%)" : "");
  return `
    <div style="margin: 0 0 18px;">
      <a href="${url}" style="display: inline-block; background-color: ${bgColor}; ${grad ? `background-image: ${grad};` : ""} color: #ffffff; font-weight: 700; font-size: 13.5px; letter-spacing: 0.01em; text-decoration: none; padding: 13px 26px; border-radius: 10px; box-shadow: 0 4px 12px rgba(1, 119, 207, 0.18);">
        ${label}
      </a>
    </div>
  `;
}

function centeredCta(url: string, label: string, bgColor = "#0177cf", gradient?: string): string {
  return `<div style="text-align: center; margin: 0 0 8px;">${ctaButton(url, label, bgColor, gradient)}</div>`;
}

function festivalBand(title: string, subtitle: string): string {
  return `
    <div style="background-color: #0f172a; background-image: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #312e81 100%); border-radius: 12px; padding: 18px 22px; margin: 0 0 20px;">
      <p style="margin: 0 0 4px; font-family: ${SERIF}; font-size: 19px; font-weight: 700; color: #ffffff; line-height: 1.25;">${title}</p>
      <p style="margin: 0; font-size: 12.5px; color: #cbd5e1;">${subtitle}</p>
    </div>
  `;
}

export function twoFactorOtpEmail(otp: string): string {
  return wrapper(`
    ${statusHero("violet", "Security Verification", "Two-factor authentication code", "Enter this code to complete your sign-in securely.")}
    ${otpCodeBox(otp, "Expires in 5 minutes. Never share this code with anyone.")}
  `, "Security");
}

export function checkoutOtpEmail(otp: string): string {
  return wrapper(`
    ${statusHero("blue", "Checkout Verification", "Verify your email address", "Use the code below to complete your ticket booking.")}
    ${otpCodeBox(otp, "Expires in 5 minutes.")}
  `, "Ticket Checkout");
}

export function projectSubmissionOtpEmail(otp: string): string {
  return wrapper(`
    ${statusHero("blue", "Submission Verification", "Confirm your email address", "Use the code below to continue submitting your project.")}
    ${otpCodeBox(otp, "Expires in 5 minutes.")}
  `, "Project Submission");
}

export function resetPasswordEmail(url: string): string {
  return wrapper(`
    ${statusHero("blue", "Password Setup", "Set or reset your password", "Click the button below to create a new password. This link expires in 1 hour.")}
    ${centeredCta(url, "Set Password")}
    <p style="font-size: 12px; color: #64748b; margin: 8px 0 0; line-height: 1.6;">
      Or copy and paste this link into your browser:<br />
      <a href="${url}" style="color: #0177cf; word-break: break-all;">${url}</a>
    </p>
  `, "Account Access");
}

export function creatorAccountReadyEmail(params: { name: string; resetUrl: string }): string {
  return wrapper(`
    ${statusHero("emerald", "Account Created", "Your creator account is ready", `Hi ${escapeEmailText(params.name)}, your project draft has been saved privately.`)}
    <p style="font-size: 14px; color: #334155; margin: 0 0 18px; line-height: 1.65;">
      Finish your profile from your dashboard whenever you&rsquo;re ready to publish. First, we recommend setting your own password below:
    </p>
    ${centeredCta(params.resetUrl, "Set Password")}
  `, "Creator Onboarding");
}

export function recoveryEmailChangedNotice(newRecoveryEmail: string): string {
  return wrapper(`
    ${statusHero("amber", "Security Update", "Recovery email updated", "Confirmed using your account password.")}
    ${detailCard(detailKvRows([["New Recovery Email", newRecoveryEmail]]))}
    <p style="font-size: 13px; color: #64748b; margin: 0; line-height: 1.6;">
      If you recognize this change, no further action is needed.
    </p>
  `, "Security Alert");
}

export function accountDeletionScheduledEmail(params: { name: string; recoverUrl: string; deleteOnLabel: string; graceDays: number }): string {
  const { name, recoverUrl, deleteOnLabel, graceDays } = params;
  return wrapper(`
    ${statusHero("rose", "Action Required", "Your account is scheduled for deletion", `Hi ${name || "there"}, you have ${graceDays} days to change your mind.`)}
    <p style="font-size: 14px; color: #334155; margin: 0 0 16px; line-height: 1.65;">
      Your account is locked for now, and your profile, festivals, and projects are hidden from the public. It will be <strong>permanently deleted on ${deleteOnLabel}</strong>, along with everything in it. To keep it, recover it before then and everything comes back:
    </p>
    ${centeredCta(recoverUrl, "Recover My Account", "#dc2626", "linear-gradient(135deg, #dc2626 0%, #be123c 100%)")}
    <p style="font-size: 12px; color: #64748b; margin: 12px 0 8px; line-height: 1.6;">
      If you don't recover it, nothing else is needed — it will be deleted automatically after ${deleteOnLabel}. If you didn't ask for this, use the button above now to secure your account, then change your password.
    </p>
    <p style="font-size: 11px; color: #94a3b8; margin: 0; word-break: break-all;">${recoverUrl}</p>
  `, "Account Security");
}

export function accountDeletedEmail(params: { name: string }): string {
  return wrapper(`
    ${statusHero("rose", "Account Closed", "Your account has been deleted", `Hi ${params.name || "there"}, the recovery period has ended.`)}
    <p style="font-size: 14px; color: #334155; margin: 0; line-height: 1.65;">
      Your BoxOfficeZone account and its data have been permanently deleted. You&rsquo;re always welcome to create a new account whenever you&rsquo;d like to return.
    </p>
  `, "Account Notice");
}

export function accountRecoveredEmail(params: { name: string }): string {
  return wrapper(`
    ${statusHero("emerald", "Restored", "Your account has been recovered", `Hi ${params.name || "there"}, welcome back to BoxOfficeZone.`)}
    <p style="font-size: 14px; color: #334155; margin: 0; line-height: 1.65;">
      Your account is active again and nothing was lost. Your profile, festivals, and projects are visible again — you can sign in as usual. If this wasn&rsquo;t you, please change your password right away.
    </p>
  `, "Account Security");
}

export function adminAlertEmail(params: { title: string; body: string; linkUrl?: string; linkLabel?: string }): string {
  const { title, body, linkUrl, linkLabel } = params;
  return wrapper(`
    ${statusHero("blue", "Official Notification", title, "Important update from BoxOfficeZone")}
    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px 20px; margin: 0 0 22px;">
      <p style="font-size: 14px; color: #334155; margin: 0; line-height: 1.65; white-space: pre-wrap;">${body}</p>
    </div>
    ${linkUrl ? centeredCta(linkUrl, linkLabel ?? "View Details") : ""}
  `, "Notification");
}

export function newsPublishedEmail(params: { title: string; excerpt: string; coverImage?: string; url: string }): string {
  const { title, excerpt, coverImage, url } = params;
  return wrapper(`
    ${coverImage ? `<img src="${coverImage}" alt="" style="display: block; width: 100%; max-height: 240px; object-fit: cover; border-radius: 12px; margin: 0 0 20px;" />` : ""}
    <p style="font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.14em; color: #6d28d9; margin: 0 0 8px;">
      New on BoxOfficeZone
    </p>
    <p style="font-family: ${SERIF}; font-size: 22px; font-weight: 700; color: #0f172a; margin: 0 0 12px; line-height: 1.25;">
      ${title}
    </p>
    <p style="font-size: 14px; color: #475569; margin: 0 0 22px; line-height: 1.65;">
      ${excerpt}
    </p>
    ${centeredCta(url, "Read the Full Story")}
  `, "Editorial");
}

export interface TicketBookingConfirmationLine {
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  manageUrl: string;
  venueName?: string | null;
  sessionTitle?: string | null;
  eventDate?: string | null;
  eventTime?: string | null;
}

export function ticketBookingConfirmationEmail(params: {
  buyerName: string;
  festivalName: string;
  festivalLocation: string;
  eventDateLabel: string;
  bookingRef: string;
  purchaseDateLabel: string;
  lines: TicketBookingConfirmationLine[];
  discount?: { code: string; amount: number };
  ticketProtectionFee?: number;
  totalPaid: number;
  voteUrl: string;
  termsUrl: string;
  currency?: string;
}): string {
  const {
    buyerName, festivalName, festivalLocation, eventDateLabel, bookingRef, purchaseDateLabel,
    lines, discount, ticketProtectionFee, totalPaid, voteUrl, termsUrl, currency,
  } = params;

  const symbol = getCurrencySymbol(currency);
  const money = (n: number) => `${symbol}${n.toFixed(2)}`;

  const ticketRows = lines
    .map((l) => {
      const schedule = [l.sessionTitle, l.venueName, l.eventDate, l.eventTime].filter(Boolean).join(" · ");
      return `
        <tr>
          <td style="padding: 10px 8px 10px 0; border-bottom: 1px solid #eef2f6; font-size: 13px; font-weight: 700; color: #0f172a;">
            ${l.name} <span style="font-weight: 500; color: #64748b;">&times;${l.quantity}</span>
            ${schedule ? `<div style="font-weight: 500; color: #64748b; font-size: 11.5px; margin-top: 2px;">${schedule}</div>` : ""}
          </td>
          <td style="padding: 10px 0; border-bottom: 1px solid #eef2f6; font-size: 13px; font-weight: 700; color: #0f172a; text-align: right; white-space: nowrap;">
            ${money(l.subtotal)}
          </td>
        </tr>`;
    })
    .join("");

  const manageLinks = lines
    .map(
      (l) => `
        <tr>
          <td style="padding: 6px 0; font-size: 13px; color: #334155;">${l.name}</td>
          <td style="padding: 6px 0; text-align: right;">
            <a href="${l.manageUrl}" style="font-size: 12px; font-weight: 700; color: #0177cf; text-decoration: none;">Manage / Cancel &rarr;</a>
          </td>
        </tr>`,
    )
    .join("");

  return emailCard(`
    ${statusHero("emerald", "Booking Confirmed", "Your tickets are secured", `Thanks, ${buyerName} — we look forward to welcoming you.`)}
    ${festivalBand(festivalName, `${festivalLocation} · ${eventDateLabel}`)}

    <div style="background-color: #f0f6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 14px 18px; margin: 0 0 22px; text-align: center;">
      <p style="margin: 0 0 4px; font-size: 10px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.14em;">Booking Reference</p>
      <p style="margin: 0; font-family: 'Courier New', Courier, monospace; font-size: 22px; font-weight: 800; color: #0177cf; letter-spacing: 0.18em; padding-left: 0.18em;">${bookingRef}</p>
    </div>

    <p style="font-size: 10.5px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.12em; margin: 0 0 8px;">Tickets Purchased</p>
    <table role="presentation" style="width: 100%; border-collapse: collapse; margin: 0 0 12px;">
      ${ticketRows}
    </table>

    <table role="presentation" style="width: 100%; border-collapse: collapse; margin: 0 0 22px;">
      <tr>
        <td style="padding: 5px 0; font-size: 12.5px; color: #64748b;">Subtotal</td>
        <td style="padding: 5px 0; font-size: 12.5px; color: #334155; text-align: right;">${money(lines.reduce((s, l) => s + l.subtotal, 0))}</td>
      </tr>
      ${discount ? `
      <tr>
        <td style="padding: 5px 0; font-size: 12.5px; color: #059669;">Coupon (${discount.code})</td>
        <td style="padding: 5px 0; font-size: 12.5px; color: #059669; text-align: right;">-${money(discount.amount)}</td>
      </tr>` : ""}
      ${ticketProtectionFee ? `
      <tr>
        <td style="padding: 5px 0; font-size: 12.5px; color: #64748b;">Ticket Protection</td>
        <td style="padding: 5px 0; font-size: 12.5px; color: #334155; text-align: right;">+${money(ticketProtectionFee)}</td>
      </tr>` : ""}
      <tr>
        <td style="padding-top: 12px; border-top: 2px solid #0f172a; font-size: 14px; font-weight: 800; color: #0f172a;">Total Paid</td>
        <td style="padding-top: 12px; border-top: 2px solid #0f172a; font-size: 18px; font-weight: 800; color: #0177cf; text-align: right;">${money(totalPaid)}</td>
      </tr>
    </table>

    <p style="font-size: 13px; color: #475569; margin: 0 0 20px;">
      Your official invoice is attached to this email as a PDF for your records.
    </p>

    ${centeredCta(voteUrl, "Cast Your Audience Vote")}

    <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; margin-top: 22px; margin-bottom: 18px;">
      <p style="font-size: 10.5px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.12em; margin: 0 0 8px;">Manage Your Booking</p>
      <table role="presentation" style="width: 100%; border-collapse: collapse;">
        ${manageLinks}
      </table>
    </div>

    <p style="font-size: 12px; color: #94a3b8; margin: 0 0 4px;">
      Purchased on ${purchaseDateLabel}. Please present your booking reference and a valid photo ID at the venue entrance.
    </p>
    <p style="font-size: 12px; color: #94a3b8; margin: 0;">
      By completing this purchase you agreed to our <a href="${termsUrl}" style="color: #0177cf;">Terms &amp; Conditions</a>.
    </p>
  `, {
    eyebrow: "Ticket Receipt",
    footerNote: "This is a digitally generated booking confirmation. If you didn't make this purchase, please contact our support team.",
  });
}

export function ticketRefundConfirmationEmail(params: {
  buyerName: string;
  festivalName: string;
  ticketTypeName: string;
  bookingRef: string;
  venue?: string | null;
  date?: string | null;
  time?: string | null;
  cancelledQty: number;
  remainingQty: number;
  originalQty: number;
  refundAmount: number;
  fullAmount: number;
  currency: string;
  isManualSource: boolean;
  paymentMethod: string | null;
  refundMethod: string | null;
  cancelledDateLabel: string;
  manageUrl?: string;
  ticketProtection?: boolean;
}): string {
  const {
    buyerName, festivalName, ticketTypeName, bookingRef, venue, date, time, cancelledQty, remainingQty, originalQty,
    refundAmount, fullAmount, currency, isManualSource, paymentMethod, refundMethod, cancelledDateLabel, manageUrl, ticketProtection,
  } = params;

  const money = (n: number) => `${getCurrencySymbol(currency)}${n.toFixed(2)}`;
  const isPartial = remainingQty > 0;

  const headline = isPartial
    ? `${cancelledQty} of your ${originalQty} "${ticketTypeName}" ticket${originalQty === 1 ? "" : "s"} for ${festivalName} have been cancelled — the remaining ${remainingQty} ticket${remainingQty === 1 ? "" : "s"} are still confirmed and valid under the same booking reference.`
    : `Your booking for ${festivalName} has been fully cancelled.`;

  const isFullRefund = fullAmount > 0 && Math.abs(refundAmount - fullAmount) <= 0.01;
  const refundPct = fullAmount > 0 ? Math.round((refundAmount / fullAmount) * 100) : 100;
  const cutoffNote = isFullRefund
    ? "This is a full refund."
    : `${ticketProtection === false ? "This booking was not covered by Ticket Protection, so the applicable cancellation fee and a 5% processing &amp; transaction fee apply" : "A cancellation fee applies since this booking had no Ticket Protection"} — you're receiving <strong>${refundPct}%</strong> of the ticket price (${money(refundAmount)} of ${money(fullAmount)}).`;

  let refundNote: string;
  if (refundAmount <= 0) {
    refundNote = `No payment was collected for ${cancelledQty === 1 ? "this ticket" : "these tickets"}, so there's nothing to refund — your cancellation is now confirmed.`;
  } else if (isManualSource) {
    const methodNote =
      paymentMethod === "Cash"
        ? "This was a direct Box Office purchase paid in cash."
        : paymentMethod === "Online"
          ? "This was a direct Box Office purchase paid online at the venue — that transaction was processed directly by the festival, not through BoxOfficeZone."
          : "This ticket was issued directly by the festival's Box Office.";
    refundNote = `${methodNote} BoxOfficeZone can't process this refund automatically — please collect your refund of <strong>${money(refundAmount)}</strong> directly from the festival organizer.`;
  } else if (refundMethod === "Wallet") {
    refundNote = `${cutoffNote} Your refund of <strong>${money(refundAmount)}</strong> has been credited to your BoxOfficeZone wallet instantly.`;
  } else {
    refundNote = `${cutoffNote} Your refund of <strong>${money(refundAmount)}</strong> will be credited to your original payment method within <strong>5–7 business days</strong>, depending on your bank and working days.`;
  }

  const rows: [string, string][] = [["Ticket Type", ticketTypeName]];
  if (venue) rows.push(["Venue", venue]);
  if (date) rows.push(["Date", date]);
  if (time) rows.push(["Time", time]);
  rows.push(["Cancelled", `${cancelledQty} of ${originalQty} ticket${originalQty === 1 ? "" : "s"}`]);

  return emailCard(`
    ${statusHero("amber", isPartial ? "Partial Refund" : "Cancelled", isPartial ? "Partial refund confirmed" : "Booking cancelled", `Hi ${buyerName}, here is a summary of your cancellation.`)}
    ${festivalBand(festivalName, `Booking Reference: ${bookingRef}`)}
    <p style="font-size: 14px; color: #334155; line-height: 1.65; margin: 0 0 18px;">${headline}</p>
    ${detailCard(detailKvRows(rows))}
    <p style="font-size: 13.5px; color: #334155; line-height: 1.65; margin: 0 0 22px;">${refundNote}</p>
    ${manageUrl ? centeredCta(manageUrl, "View Remaining Tickets") : ""}
  `, {
    eyebrow: "Refund Summary",
    footerNote: `Cancelled on ${cancelledDateLabel}. If you didn't request this, please contact our support team right away.`,
  });
}

export function submissionRefundConfirmationEmail(params: {
  creatorName: string;
  festivalName: string;
  projectTitle: string;
  trackingLabel: string;
  refundAmount: number;
  fullAmount: number;
  currency: string;
  refundMethod: string | null;
  refundedDateLabel: string;
}): string {
  const { creatorName, festivalName, projectTitle, trackingLabel, refundAmount, fullAmount, currency, refundMethod, refundedDateLabel } = params;

  const money = (n: number) => `${getCurrencySymbol(currency)}${n.toFixed(2)}`;
  const isFullRefund = fullAmount > 0 && Math.abs(refundAmount - fullAmount) <= 0.01;
  const refundPct = fullAmount > 0 ? Math.round((refundAmount / fullAmount) * 100) : 100;
  const cutoffNote = isFullRefund
    ? "This is a full refund."
    : `You're receiving <strong>${refundPct}%</strong> of the amount paid (${money(refundAmount)} of ${money(fullAmount)}).`;

  const refundNote =
    refundAmount <= 0
      ? "No refund is due for this submission."
      : refundMethod === "wallet"
        ? `${cutoffNote} Your refund of <strong>${money(refundAmount)}</strong> has been credited to your BoxOfficeZone wallet instantly.`
        : `${cutoffNote} Your refund of <strong>${money(refundAmount)}</strong> will be credited to your original payment method within <strong>5–7 business days</strong>, depending on your bank and working days.`;

  return emailCard(`
    ${statusHero("amber", "Submission Refund", "Withdrawn & refunded", `Hi ${creatorName}, here is a summary of your refund.`)}
    ${festivalBand(festivalName, `Tracking: ${trackingLabel}`)}
    ${detailCard(detailKvRows([["Project", projectTitle]]))}
    <p style="font-size: 13.5px; color: #334155; line-height: 1.65; margin: 0;">${refundNote}</p>
  `, {
    eyebrow: "Refund Summary",
    footerNote: `Refunded on ${refundedDateLabel}. If you didn't request this, please contact our support team right away.`,
  });
}

export function ticketCancellationRequestedEmail(params: {
  organizerName: string;
  buyerName: string;
  festivalName: string;
  ticketTypeName: string;
  quantity: number;
  totalQuantity: number;
  bookingRef: string;
  ticketProtection: boolean;
  reviewUrl: string;
}): string {
  const { organizerName, buyerName, festivalName, ticketTypeName, quantity, totalQuantity, bookingRef, ticketProtection, reviewUrl } = params;

  return emailCard(`
    ${statusHero("blue", "Action Required", "New cancellation request", `Hi ${organizerName}, a buyer has requested to cancel part of a booking.`)}
    ${festivalBand(festivalName, `Booking Reference: ${bookingRef}`)}
    ${detailCard(detailKvRows([
      ["Buyer", buyerName],
      ["Requested to Cancel", `${quantity} of ${totalQuantity} "${ticketTypeName}" ticket${totalQuantity === 1 ? "" : "s"}`],
      ["Ticket Protection", ticketProtection ? "Covered (Full Refund Eligible)" : "Not Covered (Fee Applies)"],
    ]))}
    <p style="font-size: 13.5px; color: #334155; line-height: 1.65; margin: 0 0 22px;">
      Nothing has been charged or refunded yet — BoxOfficeZone admin makes the final call on the refund amount once you approve forwarding this request.
    </p>
    ${centeredCta(reviewUrl, "Review Request")}
  `, { eyebrow: "Organizer Action" });
}

// ── Membership subscription lifecycle emails ──────────────────────────────

function walletBalancePhrase(newBalance: number): string {
  if (newBalance > 0) return `, which still leaves <strong>$${newBalance.toFixed(2)}</strong> owing on your wallet balance`;
  if (newBalance < 0) return `, bringing your wallet balance to a <strong>$${Math.abs(newBalance).toFixed(2)} credit</strong> you can use toward a future plan`;
  return ", fully settling your wallet balance";
}

function walletDebtNotice(amount: number, dueDateLabel: string): string {
  return `
    <div style="background-color: #fef2f2; border: 1px solid #fecaca; border-left: 4px solid #dc2626; border-radius: 10px; padding: 14px 18px; margin: 0 0 20px;">
      <p style="margin: 0 0 4px; font-size: 10px; font-weight: 800; color: #b91c1c; text-transform: uppercase; letter-spacing: 0.12em;">Outstanding Wallet Balance</p>
      <p style="margin: 0; font-size: 15px; font-weight: 800; color: #991b1b;">$${amount.toFixed(2)} due</p>
      <p style="margin: 6px 0 0; font-size: 12.5px; color: #7f1d1d; line-height: 1.55;">
        This was charged to your wallet as a Pay-Later balance instead of an upfront payment. You must clear it — via a real payment method — before ${dueDateLabel} or your plan won't renew.
      </p>
    </div>
  `;
}

function discountRowsHtml(discountLines?: { label: string; amount: number }[], symbol = "$"): string {
  if (!discountLines || discountLines.length === 0) return "";
  return discountLines
    .map(
      (d) =>
        `<tr><td style="padding: 7px 12px 7px 0; border-bottom: 1px solid #eef2f6; color: #059669;">${d.label}</td><td style="padding: 7px 0; border-bottom: 1px solid #eef2f6; text-align: right; font-weight: 700; color: #059669;">-${symbol}${d.amount.toFixed(2)}</td></tr>`,
    )
    .join("");
}

export function membershipPurchaseEmail(params: {
  name: string;
  role: "Creator" | "Organizer";
  planName: string;
  billing: "monthly" | "annual";
  amount: number;
  subtotal?: number;
  discountLines?: { label: string; amount: number }[];
  paidVia: "wallet" | "razorpay" | "paypal";
  purchasedDateLabel: string;
  expiresDateLabel: string;
  manageUrl: string;
  planBadgeHtml?: string;
}): string {
  const { name, role, planName, billing, amount, subtotal, discountLines, paidVia, purchasedDateLabel, expiresDateLabel, manageUrl, planBadgeHtml } = params;
  const paymentLabel = paidVia === "wallet" ? "Wallet (Pay Later)" : paidVia === "razorpay" ? "Razorpay" : "PayPal";
  const hasDiscount = !!discountLines?.length && subtotal !== undefined && subtotal > amount;

  return membershipWrapper(
    membershipBanner("#ecfdf5", "#a7f3d0", "#065f46", "#047857", `Welcome to ${planName}!`, `Hi ${name}, your ${role.toLowerCase()} account has been upgraded.`),
    `
      ${detailCard(`
        <table role="presentation" style="width: 100%; border-collapse: collapse; font-size: 13.5px;">
          <tr><td style="padding: 7px 12px 7px 0; border-bottom: 1px solid #eef2f6; color: #64748b;">Plan</td><td style="padding: 7px 0; border-bottom: 1px solid #eef2f6; text-align: right; font-weight: 700; color: #0f172a;">${planName}${planBadgeHtml ? ` ${planBadgeHtml}` : ""} (${billing === "annual" ? "Annual" : "Monthly"})</td></tr>
          ${hasDiscount ? `<tr><td style="padding: 7px 12px 7px 0; border-bottom: 1px solid #eef2f6; color: #64748b;">Subtotal</td><td style="padding: 7px 0; border-bottom: 1px solid #eef2f6; text-align: right; font-weight: 700; color: #0f172a;">$${subtotal!.toFixed(2)}</td></tr>` : ""}
          ${discountRowsHtml(discountLines)}
          <tr><td style="padding: 7px 12px 7px 0; border-bottom: 1px solid #eef2f6; color: #64748b;">Amount Charged</td><td style="padding: 7px 0; border-bottom: 1px solid #eef2f6; text-align: right; font-weight: 700; color: #0f172a;">$${amount.toFixed(2)}</td></tr>
          <tr><td style="padding: 7px 12px 7px 0; border-bottom: 1px solid #eef2f6; color: #64748b;">Payment Method</td><td style="padding: 7px 0; border-bottom: 1px solid #eef2f6; text-align: right; font-weight: 700; color: #0f172a;">${paymentLabel}</td></tr>
          <tr><td style="padding: 7px 12px 7px 0; border-bottom: 1px solid #eef2f6; color: #64748b;">Purchased On</td><td style="padding: 7px 0; border-bottom: 1px solid #eef2f6; text-align: right; font-weight: 700; color: #0f172a;">${purchasedDateLabel}</td></tr>
          <tr><td style="padding: 7px 12px 7px 0; color: #64748b;">Renews / Expires</td><td style="padding: 7px 0; text-align: right; font-weight: 700; color: #0f172a;">${expiresDateLabel}</td></tr>
        </table>
      `)}
      ${paidVia === "wallet" ? walletDebtNotice(amount, expiresDateLabel) : ""}
      <p style="font-size: 13px; color: #475569; margin: 0 0 20px;">
        Your official invoice is attached to this email as a PDF for your records.
      </p>
      ${centeredCta(manageUrl, "Manage Membership")}
    `,
  );
}

export function inviteCreditPurchaseEmail(params: {
  name: string;
  credits: number;
  amount: number;
  chargedAmount?: number;
  currency?: string;
  paidVia: "wallet" | "razorpay" | "paypal";
  purchasedDateLabel: string;
  expiresDateLabel: string;
  manageUrl: string;
}): string {
  const { name, credits, amount, chargedAmount, currency, paidVia, purchasedDateLabel, expiresDateLabel, manageUrl } = params;
  const chargedLabel = paidVia !== "wallet" && chargedAmount != null ? formatMoney(chargedAmount, currency) : `$${amount.toFixed(2)}`;
  const paymentLabel = paidVia === "wallet" ? "Wallet (Pay Later)" : paidVia === "razorpay" ? "Razorpay" : "PayPal";

  return membershipWrapper(
    membershipBanner("#ecfdf5", "#a7f3d0", "#065f46", "#047857", "Credits Added!", `Hi ${name}, your Submitter Invite Credits are ready to use.`),
    `
      ${detailCard(detailKvRows([
        ["Credits Purchased", `${credits} credits`],
        ["Amount Charged", chargedLabel],
        ["Payment Method", paymentLabel],
        ["Purchased On", purchasedDateLabel],
        ["Valid Until", expiresDateLabel],
      ]))}
      ${paidVia === "wallet" ? walletDebtNotice(amount, expiresDateLabel) : ""}
      <p style="font-size: 13px; color: #475569; margin: 0 0 20px;">
        1 credit invites 1 project to submit — use them any time before they expire.
      </p>
      ${centeredCta(manageUrl, "View Plans & Credits")}
    `,
  );
}

export function membershipCancellationRequestedEmail(params: {
  name: string;
  role: "Creator" | "Organizer";
  planName: string;
  manageUrl: string;
}): string {
  const { name, role, planName, manageUrl } = params;
  return membershipWrapper(
    membershipBanner("#eff6ff", "#bfdbfe", "#1e3a8a", "#1d4ed8", "Cancellation Request Received", `Hi ${name}, we've received your request to cancel your ${planName} plan.`),
    `
      <p style="font-size: 14px; color: #334155; line-height: 1.65; margin: 0 0 22px;">
        Your ${role.toLowerCase()} account and plan are unchanged for now — nothing has been cancelled yet. Our team will review your request shortly and email you the outcome.
      </p>
      ${centeredCta(manageUrl, "View Membership")}
    `,
  );
}

export function membershipCancelledEmail(params: {
  name: string;
  role: "Creator" | "Organizer";
  planName: string;
  billing: "monthly" | "annual";
  accessUntilLabel: string;
  refundAmount: number;
  walletCredit: number;
  newWalletBalance?: number | null;
  customMessage?: string;
  manageUrl: string;
}): string {
  const { name, role, planName, billing, accessUntilLabel, refundAmount, walletCredit, newWalletBalance, customMessage, manageUrl } = params;

  let note: string;
  if (customMessage) {
    note = customMessage;
  } else if (refundAmount > 0) {
    note = `Since this was an annual plan paid upfront, the unused portion has been refunded — <strong>$${refundAmount.toFixed(2)}</strong> is on its way back to your bank account, and your ${role.toLowerCase()} account has already been moved to the Standard plan.`;
  } else if (walletCredit > 0) {
    note = `Since this plan was paid for with your wallet balance, the unused portion has been credited back to your wallet — <strong>$${walletCredit.toFixed(2)}</strong>${newWalletBalance != null ? walletBalancePhrase(newWalletBalance) : ""}. Your ${role.toLowerCase()} account has already been moved to the Standard plan.`;
  } else if (billing === "monthly") {
    note = `Per our monthly no-refund policy, the current billing month still counts as used — your plan stays active through <strong>${accessUntilLabel}</strong>, after which your ${role.toLowerCase()} account moves to the Standard plan.`;
  } else {
    note = `Your ${role.toLowerCase()} account has been moved to the Standard plan.`;
  }

  return membershipWrapper(
    membershipBanner("#fff7ed", "#fed7aa", "#9a3412", "#c2410c", "Membership Cancelled", `Hi ${name}, your ${planName} plan has been cancelled.`),
    `
      <p style="font-size: 14px; color: #334155; line-height: 1.65; margin: 0 0 22px;">${note}</p>
      ${centeredCta(manageUrl, "View Plans")}
    `,
  );
}

export function membershipCancellationRejectedEmail(params: {
  name: string;
  role: "Creator" | "Organizer";
  planName: string;
  reason: string;
  customMessage?: string;
  manageUrl: string;
}): string {
  const { name, role, planName, reason, customMessage, manageUrl } = params;
  return membershipWrapper(
    membershipBanner("#fff7ed", "#fed7aa", "#9a3412", "#c2410c", "Cancellation Request Declined", `Hi ${name}, your request to cancel your ${planName} plan was declined.`),
    `
      ${customMessage ? `<p style="font-size: 14px; color: #334155; line-height: 1.65; margin: 0 0 16px;">${customMessage}</p>` : ""}
      ${detailCard(`<p style="margin: 0 0 4px; font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.12em;">Reason</p><p style="margin: 0; font-size: 13.5px; color: #0f172a;">${reason}</p>`)}
      <p style="font-size: 13.5px; color: #334155; line-height: 1.65; margin: 0 0 22px;">
        Your ${role.toLowerCase()} account and ${planName} plan continue completely unchanged — nothing was affected by this request.
      </p>
      ${centeredCta(manageUrl, "View Membership")}
    `,
  );
}

export function membershipDowngradedEmail(params: {
  name: string;
  role: "Creator" | "Organizer";
  oldPlanName: string;
  newPlanName: string;
  effectiveDateLabel: string;
  refundAmount: number;
  walletCredit: number;
  manageUrl: string;
}): string {
  const { name, role, oldPlanName, newPlanName, effectiveDateLabel, refundAmount, walletCredit, manageUrl } = params;

  let note: string;
  if (refundAmount > 0) {
    note = `The unused portion of your prepaid ${oldPlanName} plan has been refunded — <strong>$${refundAmount.toFixed(2)}</strong> is on its way back to your bank account.`;
  } else if (walletCredit > 0) {
    note = `The unused portion of your ${oldPlanName} plan has been credited back to your wallet — <strong>$${walletCredit.toFixed(2)}</strong>.`;
  } else {
    note = `Your new ${newPlanName} plan is active immediately.`;
  }

  return membershipWrapper(
    membershipBanner("#eff6ff", "#bfdbfe", "#1e3a8a", "#1d4ed8", "Membership Downgraded", `Hi ${name}, your ${role.toLowerCase()} account moved from ${oldPlanName} to ${newPlanName}.`),
    `
      <p style="font-size: 14px; color: #334155; line-height: 1.65; margin: 0 0 16px;">${note}</p>
      <p style="font-size: 12.5px; color: #64748b; margin: 0 0 22px;">Effective ${effectiveDateLabel}.</p>
      ${centeredCta(manageUrl, "Manage Membership")}
    `,
  );
}

export function membershipRenewalReminderEmail(params: {
  name: string;
  role: "Creator" | "Organizer";
  planName: string;
  daysLeft: number;
  expiresDateLabel: string;
  renewUrl: string;
  planBadgeHtml?: string;
}): string {
  const { name, role, planName, daysLeft, expiresDateLabel, renewUrl, planBadgeHtml } = params;
  const urgency = daysLeft <= 1 ? "tomorrow" : `in ${daysLeft} days`;

  return membershipWrapper(
    membershipBanner("#fffbeb", "#fde68a", "#92400e", "#b45309", `Your ${planName} plan expires ${urgency}`, `Hi ${name}, renew now to keep your ${role.toLowerCase()} benefits.`),
    `
      ${planBadgeHtml ? `<div style="text-align: center; margin: 0 0 16px;">${planBadgeHtml}</div>` : ""}
      <p style="font-size: 14px; color: #334155; line-height: 1.65; margin: 0 0 22px;">
        Your ${planName} plan is set to expire on <strong>${expiresDateLabel}</strong>. Renew now to avoid losing access to your current benefits.
      </p>
      ${centeredCta(renewUrl, "Renew Now", "#d97706", "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)")}
    `,
  );
}

export function membershipExpiredEmail(params: {
  name: string;
  role: "Creator" | "Organizer";
  planName: string;
  expiredDateLabel: string;
  renewUrl: string;
  planBadgeHtml?: string;
}): string {
  const { name, role, planName, expiredDateLabel, renewUrl, planBadgeHtml } = params;

  return membershipWrapper(
    membershipBanner("#fff7ed", "#fed7aa", "#9a3412", "#c2410c", `Your ${planName} plan has expired`, `Hi ${name}, your ${role.toLowerCase()} account moved to the Standard plan.`),
    `
      ${planBadgeHtml ? `<div style="text-align: center; margin: 0 0 16px;">${planBadgeHtml}</div>` : ""}
      <p style="font-size: 14px; color: #334155; line-height: 1.65; margin: 0 0 22px;">
        Your ${planName} plan expired on <strong>${expiredDateLabel}</strong> and wasn't renewed, so your account has moved to the Standard plan. You can resubscribe any time.
      </p>
      ${centeredCta(renewUrl, "Resubscribe")}
    `,
  );
}

function textToParagraphsHtml(text: string): string {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return escaped
    .split(/\n{2,}/)
    .map((para) => `<p style="font-size: 14px; color: #334155; line-height: 1.65; margin: 0 0 16px;">${para.replace(/\n/g, "<br />")}</p>`)
    .join("");
}

export function membershipGiftEmail(params: {
  bodyText: string;
  planName: string;
  expiresDateLabel: string;
  manageUrl: string;
  planBadgeHtml?: string;
}): string {
  const { bodyText, planName, expiresDateLabel, manageUrl, planBadgeHtml } = params;
  return membershipWrapper(
    membershipBanner("#fffbeb", "#fde68a", "#92400e", "#b45309", "A complimentary gift for you", `Enjoy ${planName} membership, on us`),
    `
      ${textToParagraphsHtml(bodyText)}
      ${detailCard(`
        <table role="presentation" style="width: 100%; border-collapse: collapse; font-size: 13.5px;">
          <tr><td style="padding: 7px 12px 7px 0; border-bottom: 1px solid #eef2f6; color: #64748b;">Plan</td><td style="padding: 7px 0; border-bottom: 1px solid #eef2f6; text-align: right; font-weight: 700; color: #0f172a;">${planName}${planBadgeHtml ? ` ${planBadgeHtml}` : ""}</td></tr>
          <tr><td style="padding: 7px 12px 7px 0; color: #64748b;">Active Until</td><td style="padding: 7px 0; text-align: right; font-weight: 700; color: #0f172a;">${expiresDateLabel}</td></tr>
        </table>
      `)}
      ${centeredCta(manageUrl, "Manage Membership")}
    `,
  );
}

export function submissionConfirmationEmail(params: {
  name: string;
  projectTitle: string;
  festivalName: string;
  categoryName: string;
  tier: string;
  submissionRef: string;
  amountPaid: number;
  currencySymbol?: string;
  discountLines?: { label: string; amount: number }[];
  submittedDateLabel: string;
  manageUrl: string;
}): string {
  const { name, projectTitle, festivalName, categoryName, tier, submissionRef, amountPaid, currencySymbol = "$", discountLines, submittedDateLabel, manageUrl } = params;

  return membershipWrapper(
    membershipBanner("#ecfdf5", "#a7f3d0", "#065f46", "#047857", "Submission Confirmed!", `Hi ${name}, "${projectTitle}" was successfully submitted to ${festivalName}.`),
    `
      ${detailCard(`
        <table role="presentation" style="width: 100%; border-collapse: collapse; font-size: 13.5px;">
          <tr><td style="padding: 7px 12px 7px 0; border-bottom: 1px solid #eef2f6; color: #64748b;">Project</td><td style="padding: 7px 0; border-bottom: 1px solid #eef2f6; text-align: right; font-weight: 700; color: #0f172a;">${projectTitle}</td></tr>
          <tr><td style="padding: 7px 12px 7px 0; border-bottom: 1px solid #eef2f6; color: #64748b;">Festival</td><td style="padding: 7px 0; border-bottom: 1px solid #eef2f6; text-align: right; font-weight: 700; color: #0f172a;">${festivalName}</td></tr>
          <tr><td style="padding: 7px 12px 7px 0; border-bottom: 1px solid #eef2f6; color: #64748b;">Category</td><td style="padding: 7px 0; border-bottom: 1px solid #eef2f6; text-align: right; font-weight: 700; color: #0f172a;">${categoryName} (${tier})</td></tr>
          <tr><td style="padding: 7px 12px 7px 0; border-bottom: 1px solid #eef2f6; color: #64748b;">Submission ID</td><td style="padding: 7px 0; border-bottom: 1px solid #eef2f6; text-align: right; font-weight: 700; color: #0177cf; font-family: 'Courier New', monospace;">${submissionRef}</td></tr>
          ${discountRowsHtml(discountLines, currencySymbol)}
          <tr><td style="padding: 7px 12px 7px 0; border-bottom: 1px solid #eef2f6; color: #64748b;">Amount Paid</td><td style="padding: 7px 0; border-bottom: 1px solid #eef2f6; text-align: right; font-weight: 700; color: #0f172a;">${currencySymbol}${amountPaid.toFixed(2)}</td></tr>
          <tr><td style="padding: 7px 12px 7px 0; color: #64748b;">Submitted On</td><td style="padding: 7px 0; text-align: right; font-weight: 700; color: #0f172a;">${submittedDateLabel}</td></tr>
        </table>
      `)}
      <p style="font-size: 13px; color: #475569; margin: 0 0 20px;">
        Your official invoice is attached to this email as a PDF for your records. You can track this submission&rsquo;s status any time from your dashboard.
      </p>
      ${centeredCta(manageUrl, "View Submission")}
    `,
  );
}

export function newSubmissionReceivedEmail(params: {
  name: string;
  projectTitle: string;
  festivalName: string;
  categoryName: string;
  tier: string;
  submissionRef: string;
  creatorName: string;
  currencySymbol?: string;
  discountLines?: { label: string; amount: number }[];
  submittedDateLabel: string;
  manageUrl: string;
}): string {
  const { name, projectTitle, festivalName, categoryName, tier, submissionRef, creatorName, currencySymbol = "$", discountLines, submittedDateLabel, manageUrl } = params;

  return membershipWrapper(
    membershipBanner("#eff6ff", "#bfdbfe", "#1e3a8a", "#1d4ed8", "New Submission Received", `Hi ${name}, "${projectTitle}" was just submitted to ${festivalName}.`),
    `
      ${detailCard(`
        <table role="presentation" style="width: 100%; border-collapse: collapse; font-size: 13.5px;">
          <tr><td style="padding: 7px 12px 7px 0; border-bottom: 1px solid #eef2f6; color: #64748b;">Project</td><td style="padding: 7px 0; border-bottom: 1px solid #eef2f6; text-align: right; font-weight: 700; color: #0f172a;">${projectTitle}</td></tr>
          <tr><td style="padding: 7px 12px 7px 0; border-bottom: 1px solid #eef2f6; color: #64748b;">Creator</td><td style="padding: 7px 0; border-bottom: 1px solid #eef2f6; text-align: right; font-weight: 700; color: #0f172a;">${creatorName}</td></tr>
          <tr><td style="padding: 7px 12px 7px 0; border-bottom: 1px solid #eef2f6; color: #64748b;">Category</td><td style="padding: 7px 0; border-bottom: 1px solid #eef2f6; text-align: right; font-weight: 700; color: #0f172a;">${categoryName} (${tier})</td></tr>
          <tr><td style="padding: 7px 12px 7px 0; border-bottom: 1px solid #eef2f6; color: #64748b;">Submission ID</td><td style="padding: 7px 0; border-bottom: 1px solid #eef2f6; text-align: right; font-weight: 700; color: #0177cf; font-family: 'Courier New', monospace;">${submissionRef}</td></tr>
          ${discountRowsHtml(discountLines, currencySymbol)}
          <tr><td style="padding: 7px 12px 7px 0; color: #64748b;">Submitted On</td><td style="padding: 7px 0; text-align: right; font-weight: 700; color: #0f172a;">${submittedDateLabel}</td></tr>
        </table>
      `)}
      <p style="font-size: 13px; color: #475569; margin: 0 0 20px;">
        The invoice for this submission is attached as a PDF. Look up submission <strong>${submissionRef}</strong> on your organizer dashboard to review it.
      </p>
      ${centeredCta(manageUrl, "Review Submission")}
    `,
  );
}

export function newDonationReceivedEmail(params: {
  name: string;
  festivalName: string;
  donorName: string;
  donorEmail: string | null;
  amount: number;
  currency: string;
  gatewayLabel: string;
  bookingRef: string;
  message?: string | null;
  receivedDateLabel: string;
  manageUrl: string;
}): string {
  const { name, festivalName, donorName, donorEmail, amount, currency, gatewayLabel, bookingRef, message, receivedDateLabel, manageUrl } = params;
  const amountLabel = `${getCurrencySymbol(currency)}${amount.toFixed(2)}`;
  const rows: [string, string, string?][] = [["Donor", donorName]];
  if (donorEmail) rows.push(["Donor Email", donorEmail]);
  rows.push(["Amount", amountLabel, "color: #059669;"]);
  rows.push(["Payment Method", gatewayLabel]);
  rows.push(["Reference", bookingRef, "font-family: 'Courier New', monospace;"]);
  rows.push(["Received On", receivedDateLabel]);

  return membershipWrapper(
    membershipBanner("#fffbeb", "#fde68a", "#92400e", "#b45309", "New Donation Received", `Hi ${name}, ${donorName} just donated ${amountLabel} to ${festivalName}.`),
    `
      ${detailCard(`${detailKvRows(rows)}${message ? `<p style="margin: 14px 0 0; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #334155; font-style: italic;">&ldquo;${message}&rdquo;</p>` : ""}`)}
      <p style="font-size: 13px; color: #475569; margin: 0 0 20px;">
        This donation is added to your festival&rsquo;s payout balance, alongside your submission fee and ticket sale revenue.
      </p>
      ${centeredCta(manageUrl, "View Donations")}
    `,
  );
}

export function donationThankYouEmail(params: {
  donorName: string;
  festivalName: string;
  amount: number;
  currency: string;
  bookingRef: string;
  refundUrl: string;
}): string {
  const { donorName, festivalName, amount, currency, bookingRef, refundUrl } = params;
  const amountLabel = `${getCurrencySymbol(currency)}${amount.toFixed(2)}`;

  return membershipWrapper(
    membershipBanner("#ecfdf5", "#a7f3d0", "#065f46", "#047857", "Thank You for Your Donation", `Hi ${donorName}, your ${amountLabel} donation to ${festivalName} has been received.`),
    `
      ${detailCard(detailKvRows([
        ["Festival", festivalName],
        ["Amount", amountLabel, "color: #059669;"],
        ["Reference", bookingRef, "font-family: 'Courier New', monospace;"],
      ]))}
      <p style="text-align: center; font-size: 12px; color: #64748b; margin: 0;">
        Changed your mind? You can <a href="${refundUrl}" style="color: #0177cf; text-decoration: underline;">request a refund</a> within 24 hours of donating.
      </p>
    `,
  );
}

export function judgeInvitationEmail(params: {
  name: string;
  festivalName: string;
  specialization: string;
  festivalUrl: string;
}): string {
  const { name, festivalName, specialization, festivalUrl } = params;

  return membershipWrapper(
    membershipBanner("#eff6ff", "#bfdbfe", "#1e3a8a", "#1d4ed8", "You've Been Invited to Judge!", `Hi ${name}, you've been invited to join the judging panel for ${festivalName}.`),
    `
      ${detailCard(detailKvRows([
        ["Festival", festivalName],
        ["Category", specialization],
      ]))}
      <p style="font-size: 14px; color: #334155; margin: 0 0 22px; line-height: 1.65;">
        The organizing team would be honoured to have you review submissions as a judge. You'll be notified as entries are assigned to you for scoring.
      </p>
      ${centeredCta(festivalUrl, "View Festival")}
    `,
  );
}

export function invitationToSubmitEmail(params: {
  name: string;
  projectTitle: string;
  festivalName: string;
  discountPercent: number;
  submitUrl: string;
}): string {
  const { name, projectTitle, festivalName, discountPercent, submitUrl } = params;

  return membershipWrapper(
    membershipBanner("#fefce8", "#fde68a", "#854d0e", "#a16207", "You're Invited to Submit!", `Hi ${name}, ${festivalName} would like to see "${projectTitle}" at their festival.`),
    `
      ${detailCard(detailKvRows([
        ["Project", projectTitle],
        ["Festival", festivalName],
        ["Your Discount", `${discountPercent}% off`, "color: #b45309;"],
      ]))}
      <p style="font-size: 13.5px; color: #334155; margin: 0 0 10px; line-height: 1.65;">
        This discount is reserved for <strong>"${projectTitle}"</strong> specifically, and applies automatically across every category at checkout — no code to enter.
      </p>
      <p style="font-size: 13.5px; color: #334155; margin: 0 0 22px; line-height: 1.65;">
        To claim it: click <strong>Submit Now</strong> below, select <strong>"${projectTitle}"</strong> from your projects, and choose your categories — the ${discountPercent}% discount will already be applied on the checkout page.
      </p>
      ${centeredCta(submitUrl, "Submit Now")}
    `,
  );
}

export function testimonialSubmittedEmail(params: {
  organizerName: string;
  creatorName: string;
  festivalName: string;
  projectTitle: string;
  overall: number;
  text: string;
  manageUrl: string;
}): string {
  const { organizerName, creatorName, festivalName, projectTitle, overall, text, manageUrl } = params;
  const stars = "★".repeat(Math.max(0, Math.min(5, overall))) + "☆".repeat(5 - Math.max(0, Math.min(5, overall)));
  const excerpt = text.length > 240 ? `${text.slice(0, 240)}…` : text;

  return membershipWrapper(
    membershipBanner("#f0fdf4", "#bbf7d0", "#065f46", "#047857", "New Review Received", `Hi ${organizerName}, ${creatorName} just left a review for ${festivalName}.`),
    `
      ${detailCard(detailKvRows([
        ["Project", projectTitle],
        ["Rating", stars, "color: #ca8a04; letter-spacing: 2px;"],
      ]))}
      <p style="font-size: 13.5px; color: #334155; font-style: italic; margin: 0 0 22px; padding: 14px 18px; background-color: #f8fafc; border-left: 3px solid #6d28d9; border-radius: 0 8px 8px 0; line-height: 1.65;">
        &ldquo;${excerpt}&rdquo;
      </p>
      ${centeredCta(manageUrl, "View & Respond")}
    `,
  );
}

export function downloadRequestApprovedEmail(params: {
  organizerName: string;
  creatorName: string;
  festivalName: string;
  projectTitle: string;
  manageUrl: string;
}): string {
  const { organizerName, creatorName, festivalName, projectTitle, manageUrl } = params;

  return membershipWrapper(
    membershipBanner("#f0fdf4", "#bbf7d0", "#065f46", "#047857", "Download Request Approved", `Hi ${organizerName}, ${creatorName} approved your request to download "${projectTitle}".`),
    `
      ${detailCard(detailKvRows([
        ["Project", projectTitle],
        ["Festival", festivalName],
      ]))}
      <p style="font-size: 13.5px; color: #334155; margin: 0 0 22px;">
        You can now download the project file from your Download Approvals panel.
      </p>
      ${centeredCta(manageUrl, "Go to Download Approvals")}
    `,
  );
}

export function filePasswordRequestedEmail(params: {
  creatorName: string;
  organizerName: string;
  organizerEmail: string;
  projectTitle: string;
}): string {
  const { creatorName, organizerName, organizerEmail, projectTitle } = params;

  return membershipWrapper(
    membershipBanner("#eff6ff", "#bfdbfe", "#1e3a8a", "#1d4ed8", "Password Requested", `Hi ${creatorName}, a festival organizer is requesting the file password for "${projectTitle}".`),
    `
      ${detailCard(detailKvRows([
        ["Project", projectTitle],
        ["Organizer", organizerName],
        ["Organizer Email", organizerEmail],
      ]))}
      <p style="font-size: 13.5px; color: #334155; margin: 0; line-height: 1.65;">
        If you'd like to share access, reply directly to this organizer at the address above with the password.
      </p>
    `,
  );
}

export function discountCodeRedeemedEmail(params: {
  organizerName: string;
  code: string;
  isWaiver: boolean;
  discountLabel: string;
  redeemerName: string;
  context: string;
  festivalName: string;
  manageUrl: string;
}): string {
  const { organizerName, code, isWaiver, discountLabel, redeemerName, context, festivalName, manageUrl } = params;

  return membershipWrapper(
    membershipBanner("#eff6ff", "#bfdbfe", "#1e3a8a", "#1d4ed8", isWaiver ? "Waiver Code Redeemed" : "Discount Code Redeemed", `Hi ${organizerName}, ${redeemerName} just used ${isWaiver ? "your waiver code" : "a discount code"} at ${festivalName}.`),
    `
      ${detailCard(detailKvRows([
        ["Code", code, "font-family: 'Courier New', monospace;"],
        [isWaiver ? "Waiver" : "Discount", discountLabel, "color: #0177cf;"],
        ["Applied To", context],
      ]))}
      ${centeredCta(manageUrl, "View Discount Codes")}
    `,
  );
}

export function cartAbandonmentReminderEmail(params: {
  name: string;
  items: { festivalName: string; projectTitle: string }[];
  cartUrl: string;
}): string {
  const { name, items, cartUrl } = params;
  const itemRows = items
    .map(
      (i) => `
      <tr>
        <td style="padding: 9px 10px 9px 0; border-bottom: 1px solid #eef2f6; font-size: 13.5px; font-weight: 700; color: #0f172a;">${i.projectTitle}</td>
        <td style="padding: 9px 0; border-bottom: 1px solid #eef2f6; font-size: 13px; color: #64748b; text-align: right;">${i.festivalName}</td>
      </tr>`,
    )
    .join("");

  return membershipWrapper(
    membershipBanner("#fefce8", "#fde68a", "#854d0e", "#a16207", "Still deciding?", `Hi ${name}, you still have ${items.length} project${items.length === 1 ? "" : "s"} sitting in your submission cart.`),
    `
      ${detailCard(`
        <table role="presentation" style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr>
              <th style="text-align: left; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.12em; color: #64748b; padding-bottom: 8px; border-bottom: 1px solid #e2e8f0;">Project</th>
              <th style="text-align: right; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.12em; color: #64748b; padding-bottom: 8px; border-bottom: 1px solid #e2e8f0;">Festival</th>
            </tr>
          </thead>
          <tbody>${itemRows}</tbody>
        </table>
      `)}
      <p style="font-size: 13.5px; color: #334155; margin: 0 0 22px;">
        Nothing's been charged yet — your cart is saved, and deadlines don't wait. Finish checkout whenever you're ready.
      </p>
      ${centeredCta(cartUrl, "Review Your Cart")}
    `,
  );
}

export function ticketEventReminderEmail(params: {
  buyerName: string;
  festivalName: string;
  festivalLocation: string;
  eventDateLabel: string;
  bookingRef: string;
  ticketNames: string[];
  daysLeft: 7 | 1;
  manageUrl: string;
}): string {
  const { buyerName, festivalName, festivalLocation, eventDateLabel, bookingRef, ticketNames, daysLeft, manageUrl } = params;
  const timeframe = daysLeft === 7 ? "one week" : "tomorrow";

  return wrapper(`
    ${statusHero("blue", "Event Reminder", `${festivalName} is ${timeframe} away`, `Hi ${buyerName}, just a quick reminder to get ready.`)}
    ${detailCard(detailKvRows([
      ["Event", eventDateLabel],
      ["Location", festivalLocation],
      ["Tickets", ticketNames.join(", ")],
      ["Booking Ref", bookingRef, "color: #0177cf; font-family: 'Courier New', monospace;"],
    ]))}
    <p style="font-size: 13.5px; color: #334155; margin: 0 0 22px;">
      Please bring your booking reference and a valid photo ID to the venue entrance.
    </p>
    ${centeredCta(manageUrl, "View My Booking")}
  `, "Event Reminder");
}

export function ticketPostEventThankYouEmail(params: {
  buyerName: string;
  festivalName: string;
}): string {
  const { buyerName, festivalName } = params;

  return wrapper(`
    ${statusHero("emerald", "Thank You", "Thanks for being there!", `Hi ${buyerName}, we hope you enjoyed ${festivalName}.`)}
    <p style="font-size: 14px; color: #334155; margin: 0; line-height: 1.65;">
      Thank you for attending — we hope to see you again at a future event on BoxOfficeZone.
    </p>
  `, "Post-Event");
}

export function virtualScreeningLinkEmail(params: {
  buyerName: string;
  festivalName: string;
  eventDateLabel: string;
  bookingRef: string;
  ticketNames: string[];
  streamUrl: string;
}): string {
  const { buyerName, festivalName, eventDateLabel, bookingRef, ticketNames, streamUrl } = params;

  return wrapper(`
    ${statusHero("violet", "Virtual Screening", `${festivalName} is starting now`, `Hi ${buyerName}, here's your access link for this screening.`)}
    ${detailCard(detailKvRows([
      ["Screening", eventDateLabel],
      ["Tickets", ticketNames.join(", ")],
      ["Booking Ref", bookingRef, "color: #0177cf; font-family: 'Courier New', monospace;"],
    ]))}
    <div style="background-color: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #d97706; border-radius: 10px; padding: 12px 16px; margin: 0 0 22px;">
      <p style="margin: 0; font-size: 12.5px; color: #92400e; line-height: 1.55;">
        <strong>This is an external link.</strong> The organizer hosts this screening on their own streaming platform, outside BoxOfficeZone — the link below will take you off-site to watch.
      </p>
    </div>
    ${centeredCta(streamUrl, "Watch Now (External Link)")}
  `, "Online Access");
}

export function marketingBookingReceivedEmail(params: {
  buyerName: string;
  serviceTitle: string;
  tierLabel: string;
  unit: string;
  dateRangeLabel: string;
  price: number;
  currency: string;
  upgrade?: { fromTier: string; toTier: string; addOn: number };
  bookingsUrl: string;
  cancelUrl: string;
}): string {
  const { buyerName, serviceTitle, tierLabel, unit, dateRangeLabel, price, currency, upgrade, bookingsUrl, cancelUrl } = params;
  const cur = getCurrencySymbol(currency);
  const total = price + (upgrade?.addOn ?? 0);
  const rows: [string, string, string?][] = [
    ["Service", serviceTitle],
    ["Tier", tierLabel],
    ["Billing Unit", `${unit[0].toUpperCase()}${unit.slice(1)}`],
    ["Window", dateRangeLabel],
    ["Service Price", `${cur}${price.toFixed(2)}`],
  ];
  if (upgrade) {
    rows.push([`Membership Upgrade (${upgrade.fromTier[0].toUpperCase()}${upgrade.fromTier.slice(1)} → ${upgrade.toTier[0].toUpperCase()}${upgrade.toTier.slice(1)})`, `+${cur}${upgrade.addOn.toFixed(2)}`]);
  }
  rows.push(["Total", `${cur}${total.toFixed(2)}`, "color: #0177cf; font-size: 15px;"]);

  return wrapper(`
    ${statusHero("blue", "Booking Received", "Marketing booking received", `Hi ${buyerName}, we've received your marketing service booking.`)}
    ${detailCard(detailKvRows(rows))}
    <p style="font-size: 13.5px; color: #334155; margin: 0 0 22px;">
      Our team reviews every booking before it goes live — you'll get a separate email the moment it's approved or if we need to follow up. The invoice for this booking is attached.
    </p>
    ${centeredCta(bookingsUrl, "View My Bookings")}
    <p style="text-align: center; font-size: 12px; color: #64748b; margin: 14px 0 0;">
      Need to cancel? You can <a href="${cancelUrl}" style="color: #0177cf; text-decoration: underline;">request a cancellation</a> any time until 24 hours before the booking starts.
    </p>
  `, "Marketing Services");
}

export function marketingBookingApprovedEmail(params: {
  buyerName: string;
  serviceTitle: string;
  dateRangeLabel: string;
  bookingsUrl: string;
}): string {
  const { buyerName, serviceTitle, dateRangeLabel, bookingsUrl } = params;

  return wrapper(`
    ${statusHero("emerald", "Approved", "Booking approved", `Hi ${buyerName}, your booking for "${serviceTitle}" is confirmed.`)}
    <p style="font-size: 14px; color: #334155; margin: 0 0 22px; line-height: 1.65;">
      Your placement runs <strong>${dateRangeLabel}</strong>. Our team will be in touch if we need any creative assets from you before it goes live.
    </p>
    ${centeredCta(bookingsUrl, "View My Bookings")}
  `, "Marketing Services");
}

export function marketingBookingRejectedEmail(params: {
  buyerName: string;
  serviceTitle: string;
  reviewNote?: string;
  bookingsUrl: string;
}): string {
  const { buyerName, serviceTitle, reviewNote, bookingsUrl } = params;

  return wrapper(`
    ${statusHero("rose", "Not Approved", "Booking not approved", `Hi ${buyerName}, your booking for "${serviceTitle}" wasn't approved.`)}
    ${reviewNote ? detailCard(`<p style="margin: 0 0 4px; font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.12em;">Reason</p><p style="margin: 0; font-size: 13.5px; color: #0f172a;">${reviewNote}</p>`) : ""}
    <p style="font-size: 14px; color: #334155; margin: 0 0 22px; line-height: 1.65;">
      No charge was made for this booking. You're welcome to book a different date or service any time.
    </p>
    ${centeredCta(bookingsUrl, "Browse Marketing Services")}
  `, "Marketing Services");
}

export function teamMemberInvitationEmail(params: {
  name: string;
  roleName: string;
  festivalName: string;
}): string {
  const { name, roleName, festivalName } = params;

  return wrapper(`
    ${statusHero("violet", "Team Invitation", "You've joined the team", `Hi ${name}, welcome to ${festivalName} on BoxOfficeZone.`)}
    <p style="font-size: 14px; color: #334155; margin: 0 0 14px; line-height: 1.65;">
      You've been added as <strong>${roleName}</strong> for ${festivalName} on BoxOfficeZone.
    </p>
    <p style="font-size: 13px; color: #64748b; margin: 0;">
      The organizing team will be in touch with anything you need to get started.
    </p>
  `, "Team Access");
}

export function emailPolicyFooterHtml(reason: string = EMAIL_REASON.generic): string {
  const base = getSiteUrl();
  const links = EMAIL_POLICY_LINKS.map(
    (l) => `<a href="${base}/terms?tab=${l.tab}" style="color: #0177cf; text-decoration: none; font-weight: 600;">${l.label.replace(/&/g, "&amp;")}</a>`,
  ).join(" &nbsp;&middot;&nbsp; ");
  return `
    <p style="font-size: 11px; color: #64748b; text-align: center; margin: 18px 0 6px; line-height: 1.55;">${reason}</p>
    <p style="font-size: 11px; text-align: center; margin: 0 0 6px; line-height: 1.85;">${links}</p>
    <p style="font-size: 11px; color: #94a3b8; text-align: center; margin: 0;">Sent via BoxOffice<span style="color: #0177cf;">Zone</span> &middot; Festival Management Platform</p>
  `;
}

export function organizerBroadcastEmail(params: {
  festivalName: string;
  bodyHtml: string;
  coverUrl?: string | null;
  logoUrl?: string | null;
  footerReason?: string;
}): string {
  const { bodyHtml, footerReason } = params;
  const festivalName = escapeEmailText(params.festivalName);
  const logoUrl = params.logoUrl && escapeEmailText(params.logoUrl);
  const coverUrl = params.coverUrl && escapeEmailText(params.coverUrl.replaceAll("'", "%27"));

  const banner = coverUrl
    ? `<div style="height: 168px; background: #0f172a url('${coverUrl}') center / cover no-repeat;"></div>`
    : `<div style="padding: 30px 24px ${logoUrl ? "46px" : "28px"}; text-align: center; background-color: #0f172a; background-image: linear-gradient(135deg, #1e1b4b 0%, #312e81 48%, #0f172a 100%);">
         <p style="margin: 0; font-family: ${SERIF}; font-size: 20px; font-weight: 700; letter-spacing: 0.04em; color: #ffffff;">${festivalName}</p>
       </div>`;

  const logo = logoUrl
    ? `<div style="text-align: center; margin-top: -36px; line-height: 0; position: relative;">
         <img src="${logoUrl}" alt="${festivalName}" width="72" height="72" style="width: 72px; height: 72px; border-radius: 50%; border: 4px solid #ffffff; background: #ffffff; object-fit: contain; box-shadow: 0 6px 18px rgba(15, 23, 42, 0.16);" />
       </div>`
    : "";

  return `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width: 100%; border-collapse: collapse; background-color: #f3f4f8; margin: 0; padding: 0;">
  <tr>
    <td align="center" style="padding: 28px 14px 8px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width: 600px; width: 100%; border-collapse: separate; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 8px 28px rgba(15, 23, 42, 0.06); font-family: ${SANS};">
        <tr>
          <td style="padding: 0;">
            ${banner}
            ${logo}
          </td>
        </tr>
        <tr>
          <td style="padding: ${logoUrl ? "14px" : "24px"} 32px 30px;">
            ${coverUrl || logoUrl ? `<p style="font-size: 10.5px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.14em; margin: 0 0 18px; padding-bottom: 14px; border-bottom: 1px solid #f1f5f9; text-align: center;">${festivalName}</p>` : `<p style="font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.14em; margin: 0 0 18px; padding-bottom: 12px; border-bottom: 1px solid #f1f5f9; text-align: center;">Official Communication</p>`}
            <div style="font-size: 14.5px; color: #334155; line-height: 1.7;">
              ${bodyHtml}
            </div>
          </td>
        </tr>
      </table>
      <div style="max-width: 600px; margin: 0 auto; padding: 0 12px; font-family: ${SANS};">
        ${emailPolicyFooterHtml(footerReason)}
      </div>
    </td>
  </tr>
</table>`;
}

export function certificateIssuedEmail(params: {
  projectTitle: string;
  status: string;
  festivalName: string;
  creatorName?: string;
}): string {
  const projectTitle = escapeEmailText(params.projectTitle);
  const status = escapeEmailText(params.status);
  const festivalName = escapeEmailText(params.festivalName);
  const greeting = params.creatorName ? `Congratulations, ${escapeEmailText(params.creatorName)}!` : "Congratulations!";

  return emailCard(`
    ${statusHero("violet", "Official Certificate", "Your certificate is ready", greeting)}
    ${detailCard(detailKvRows([
      ["Project", projectTitle],
      ["Recognition", status, "color: #6d28d9;"],
      ["Festival", festivalName],
    ]))}
    <p style="font-size: 14px; color: #334155; line-height: 1.65; margin: 0;">
      Your official certificate is attached to this email in high resolution. We celebrate your achievement and thank you for sharing your work with <strong>${festivalName}</strong>.
    </p>
  `, { eyebrow: "Official Award" });
}

export function judgeLoginReadyEmail(params: {
  name: string;
  email: string;
  festivalName: string;
  resetUrl: string;
  judgeDashboardUrl: string;
}): string {
  const { name, email, festivalName, resetUrl, judgeDashboardUrl } = params;

  return wrapper(`
    ${statusHero("violet", "Jury Access Ready", "Your judge login is ready", `Hi ${name}, sign in to review submissions for ${festivalName}.`)}
    ${detailCard(detailKvRows([["Email", email]]))}
    <p style="font-size: 13.5px; color: #475569; margin: 0 0 18px;">Click below to set your password and sign in:</p>
    ${centeredCta(resetUrl, "Set Password")}
    <p style="font-size: 12.5px; color: #64748b; margin: 16px 0 4px;">Once you're signed in, review your assigned submissions here:</p>
    <p style="margin: 0;"><a href="${judgeDashboardUrl}" style="color: #0177cf; font-weight: 700; font-size: 13.5px; text-decoration: none; word-break: break-all;">${judgeDashboardUrl}</a></p>
  `, "Judge Onboarding");
}

export function adminLoginReadyEmail(params: {
  name: string;
  email: string;
  roleName: string | null;
  resetUrl: string;
  adminUrl: string;
}): string {
  const { name, email, roleName, resetUrl, adminUrl } = params;

  return wrapper(`
    ${statusHero("blue", "Admin Access", "Your admin login is ready", `Hi ${name}, you've been given admin access${roleName ? ` as ${roleName}` : ""}.`)}
    ${detailCard(detailKvRows([["Email", email], ...(roleName ? [["Role", roleName] as [string, string]] : [])]))}
    <p style="font-size: 13.5px; color: #475569; margin: 0 0 18px;">Click below to set your password and sign in:</p>
    ${centeredCta(resetUrl, "Set Password")}
    <p style="font-size: 12.5px; color: #64748b; margin: 16px 0 4px;">Once you're signed in, the admin console is here:</p>
    <p style="margin: 0;"><a href="${adminUrl}" style="color: #0177cf; font-weight: 700; font-size: 13.5px; text-decoration: none; word-break: break-all;">${adminUrl}</a></p>
  `, "Admin Console");
}

export function adminAccessGrantedEmail(params: { name: string; roleName: string | null }): string {
  const { name, roleName } = params;
  return wrapper(`
    ${statusHero("emerald", "Access Granted", "Admin access added", `Hi ${name}, your existing BoxOfficeZone account now has admin access.`)}
    <p style="font-size: 14px; color: #334155; margin: 0; line-height: 1.65;">
      ${roleName ? `Assigned role: <strong>${roleName}</strong>. ` : ""}Sign in with your usual email and password to access the admin console.
    </p>
  `, "Admin Console");
}

export function adminRoleChangedEmail(params: { name: string; roleName: string | null }): string {
  const { name, roleName } = params;
  return wrapper(`
    ${statusHero("blue", "Role Updated", "Admin role updated", `Hi ${name}, your permissions have been updated.`)}
    <p style="font-size: 14px; color: #334155; margin: 0; line-height: 1.65;">
      Your BoxOfficeZone admin role has been updated${roleName ? ` to <strong>${roleName}</strong>` : " — you now have full admin access"}. Sign in to see what's changed in the admin console.
    </p>
  `, "Admin Console");
}

export function adminAccessRevokedEmail(params: { name: string }): string {
  const { name } = params;
  return wrapper(`
    ${statusHero("rose", "Access Revoked", "Admin access removed", `Hi ${name}, your admin access has been revoked.`)}
    <p style="font-size: 14px; color: #334155; margin: 0; line-height: 1.65;">
      Your regular BoxOfficeZone account is unaffected — this only removes access to the admin console.
    </p>
  `, "Admin Console");
}

export function judgeAccessGrantedEmail(params: { name: string; festivalName: string }): string {
  const { name, festivalName } = params;
  return wrapper(`
    ${statusHero("emerald", "Jury Access", "Judge access added", `Hi ${name}, you can now judge submissions for ${festivalName}.`)}
    <p style="font-size: 14px; color: #334155; margin: 0; line-height: 1.65;">
      Sign in with your usual email and password to review your assigned submissions and submit scores.
    </p>
  `, "Judge Access");
}

export function teamMemberLoginReadyEmail(params: {
  name: string;
  email: string;
  roleName: string;
  festivalName: string | null;
  resetUrl: string;
  teamDashboardUrl: string;
}): string {
  const { name, email, roleName, festivalName, resetUrl, teamDashboardUrl } = params;

  return wrapper(`
    ${statusHero("violet", "Team Access Ready", "Your team login is ready", `Hi ${name}, sign in as ${roleName}${festivalName ? ` for ${festivalName}` : ""}.`)}
    ${detailCard(detailKvRows([["Email", email], ["Role", roleName]]))}
    <p style="font-size: 13.5px; color: #475569; margin: 0 0 18px;">Click below to set your password and sign in:</p>
    ${centeredCta(resetUrl, "Set Password")}
    <p style="font-size: 12.5px; color: #64748b; margin: 16px 0 4px;">Once you're signed in, your dashboard is here:</p>
    <p style="margin: 0;"><a href="${teamDashboardUrl}" style="color: #0177cf; font-weight: 700; font-size: 13.5px; text-decoration: none; word-break: break-all;">${teamDashboardUrl}</a></p>
  `, "Team Access");
}

export function teamMemberAccessGrantedEmail(params: {
  name: string;
  roleName: string;
  festivalName: string | null;
}): string {
  const { name, roleName, festivalName } = params;
  return wrapper(`
    ${statusHero("emerald", "Team Access", "Team access added", `Hi ${name}, you now have access${festivalName ? ` to ${festivalName}` : ""}.`)}
    <p style="font-size: 14px; color: #334155; margin: 0; line-height: 1.65;">
      You've been added as <strong>${roleName}</strong>. Sign in with your usual email and password to get started.
    </p>
  `, "Team Access");
}

export function creatorTeamMemberInvitationEmail(params: {
  name: string;
  roleName: string;
  creatorName: string;
}): string {
  const name = escapeEmailText(params.name);
  const roleName = escapeEmailText(params.roleName);
  const creatorName = escapeEmailText(params.creatorName);

  return wrapper(`
    ${statusHero("violet", "Workspace Invite", "You've been invited", `Hi ${name}, you've joined ${creatorName}'s creator workspace.`)}
    <p style="font-size: 14px; color: #334155; margin: 0 0 12px; line-height: 1.65;">
      Role assigned: <strong>${roleName}</strong>.
    </p>
    <p style="font-size: 13px; color: #64748b; margin: 0;">You'll receive a separate email with your login details.</p>
  `, "Team Access");
}

export function creatorTeamMemberLoginReadyEmail(params: {
  name: string;
  email: string;
  roleName: string;
  creatorName: string;
  resetUrl: string;
  teamDashboardUrl: string;
}): string {
  const { resetUrl, teamDashboardUrl } = params;
  const name = escapeEmailText(params.name);
  const email = escapeEmailText(params.email);
  const roleName = escapeEmailText(params.roleName);
  const creatorName = escapeEmailText(params.creatorName);

  return wrapper(`
    ${statusHero("violet", "Team Access Ready", "Your workspace login is ready", `Hi ${name}, sign in as ${roleName} for ${creatorName}'s workspace.`)}
    ${detailCard(detailKvRows([["Email", email], ["Role", roleName]]))}
    <p style="font-size: 13.5px; color: #475569; margin: 0 0 18px;">Click below to set your password and sign in:</p>
    ${centeredCta(resetUrl, "Set Password")}
    <p style="font-size: 12.5px; color: #64748b; margin: 16px 0 4px;">Your team login page:</p>
    <p style="margin: 0;"><a href="${teamDashboardUrl}" style="color: #0177cf; font-weight: 700; font-size: 13.5px; text-decoration: none; word-break: break-all;">${teamDashboardUrl}</a></p>
  `, "Team Access");
}

export function creatorTeamMemberAccessGrantedEmail(params: {
  name: string;
  roleName: string;
  creatorName: string;
  teamDashboardUrl: string;
}): string {
  const name = escapeEmailText(params.name);
  const roleName = escapeEmailText(params.roleName);
  const creatorName = escapeEmailText(params.creatorName);

  return wrapper(`
    ${statusHero("emerald", "Team Access", "Workspace access added", `Hi ${name}, you've been added to ${creatorName}'s workspace as ${roleName}.`)}
    <p style="font-size: 14px; color: #334155; margin: 0 0 16px; line-height: 1.65;">
      Sign in with your usual email and password to get started:
    </p>
    <p style="margin: 0;">
      <a href="${params.teamDashboardUrl}" style="color: #0177cf; font-weight: 700; font-size: 13.5px; text-decoration: none; word-break: break-all;">${params.teamDashboardUrl}</a>
    </p>
  `, "Team Access");
}

export function welcomeCreatorEmail(params: { name: string; dashboardUrl: string }): string {
  const { name, dashboardUrl } = params;
  return wrapper(`
    ${statusHero("emerald", "Welcome Aboard", `Welcome to BoxOfficeZone, ${name}.`, "Your creative journey starts here.")}
    <p style="font-size: 14px; color: #334155; margin: 0 0 22px; line-height: 1.65;">
      Your creator account is ready. You can build your project profile, browse festivals by deadline and category, and submit your work — all from your dashboard.
    </p>
    ${centeredCta(dashboardUrl, "Go to Your Dashboard")}
    <p style="font-size: 13px; color: #64748b; margin: 12px 0 0; text-align: center;">Need a hand getting started? Just reply to this email.</p>
  `, "Welcome");
}

export function welcomeOrganizerEmail(params: { name: string; dashboardUrl: string }): string {
  const { name, dashboardUrl } = params;
  return wrapper(`
    ${statusHero("violet", "Organizer Unlocked", `Welcome, ${name}.`, "Your festival command center is ready.")}
    <p style="font-size: 14px; color: #334155; margin: 0 0 22px; line-height: 1.65;">
      You can now set up your festival, open categories for submissions, sell tickets, and manage judging and results from your organizer dashboard.
    </p>
    ${centeredCta(dashboardUrl, "Open Organizer Dashboard")}
    <p style="font-size: 13px; color: #64748b; margin: 12px 0 0; text-align: center;">Your creator account stays exactly as it was — switch between the two any time.</p>
  `, "Welcome");
}

export function newLoginAlertEmail(params: {
  name: string;
  whenLabel: string;
  device: string;
  ipAddress?: string;
}): string {
  const { name, whenLabel, device, ipAddress } = params;
  const rows: [string, string][] = [["When", whenLabel], ["Device", device]];
  if (ipAddress) rows.push(["IP Address", ipAddress]);
  return wrapper(`
    ${statusHero("amber", "Security Alert", "New sign-in detected", `Hi ${name}, your account was signed in to on a new device or browser.`)}
    ${detailCard(detailKvRows(rows))}
    <p style="font-size: 13.5px; color: #475569; margin: 0; line-height: 1.65;">
      If this was you, no action is needed. If you don't recognise it, change your password right away and turn on two-factor authentication in your account settings.
    </p>
  `, "Security");
}

export function verificationApprovedEmail(params: {
  name: string;
  accountLabel: "creator" | "organizer";
  reviewNote?: string;
  dashboardUrl: string;
}): string {
  const { name, accountLabel, reviewNote, dashboardUrl } = params;
  return wrapper(`
    ${statusHero("emerald", "Verified", "Verification approved", `Hi ${name}, your ${accountLabel} account has been verified.`)}
    ${reviewNote ? detailCard(`<p style="margin: 0 0 4px; font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.12em;">Note from Our Team</p><p style="margin: 0; font-size: 13.5px; color: #0f172a;">${reviewNote}</p>`) : ""}
    <p style="font-size: 14px; color: #334155; margin: 0 0 22px;">
      Your account now shows the verified badge, and any features that required verification are unlocked.
    </p>
    ${centeredCta(dashboardUrl, "Go to Dashboard")}
  `, "Verification");
}

export function verificationRejectedEmail(params: {
  name: string;
  accountLabel: "creator" | "organizer";
  reviewNote?: string;
  dashboardUrl: string;
}): string {
  const { name, accountLabel, reviewNote, dashboardUrl } = params;
  return wrapper(`
    ${statusHero("rose", "Verification Update", "Verification not approved", `Hi ${name}, your ${accountLabel} verification request wasn't approved.`)}
    ${reviewNote ? detailCard(`<p style="margin: 0 0 4px; font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.12em;">Reason</p><p style="margin: 0; font-size: 13.5px; color: #0f172a;">${reviewNote}</p>`) : ""}
    <p style="font-size: 14px; color: #334155; margin: 0 0 22px;">
      You're welcome to update your documents and submit a new verification request at any time.
    </p>
    ${centeredCta(dashboardUrl, "Go to Dashboard")}
  `, "Verification");
}

export function accountSuspendedEmail(params: {
  name: string;
  accountLabel: "creator" | "organizer" | "account";
  reason?: string;
}): string {
  const { name, accountLabel, reason } = params;
  return wrapper(`
    ${statusHero("rose", "Account Notice", "Account suspended", `Hi ${name}, your ${accountLabel} on BoxOfficeZone has been suspended.`)}
    ${reason ? detailCard(`<p style="margin: 0 0 4px; font-size: 10px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.12em;">Reason</p><p style="margin: 0; font-size: 13.5px; color: #0f172a;">${reason}</p>`) : ""}
    <p style="font-size: 14px; color: #334155; margin: 0; line-height: 1.65;">
      If you believe this is a mistake, please contact our support team to appeal this decision.
    </p>
  `, "Account Status");
}

export function accountUnsuspendedEmail(params: {
  name: string;
  accountLabel: "creator" | "organizer" | "account";
  dashboardUrl: string;
}): string {
  const { name, accountLabel, dashboardUrl } = params;
  return wrapper(`
    ${statusHero("emerald", "Reinstated", "Account reinstated", `Hi ${name}, your ${accountLabel} on BoxOfficeZone has been reinstated.`)}
    <p style="font-size: 14px; color: #334155; margin: 0 0 22px;">
      You can now sign in and use your account as normal.
    </p>
    ${centeredCta(dashboardUrl, "Go to Dashboard")}
  `, "Account Status");
}

export function workshopBookingConfirmedEmail(params: {
  attendeeName: string;
  workshopTitle: string;
  providerName: string;
  ticketCode: string;
  dateLabel: string;
  mode: string;
  venueOrNote: string;
  seats: number;
  totalLabel: string;
  workshopUrl: string;
  qrCodes: string[];
}): string {
  const safeName = escapeEmailText(params.attendeeName);
  const safeTitle = escapeEmailText(params.workshopTitle);
  const safeProvider = escapeEmailText(params.providerName);
  const safeCode = escapeEmailText(params.ticketCode);
  const safeDate = escapeEmailText(params.dateLabel);
  const safeMode = escapeEmailText(params.mode);
  const safeVenue = escapeEmailText(params.venueOrNote);
  const safeTotal = escapeEmailText(params.totalLabel);
  const safeQrs = params.qrCodes.map((c) => escapeEmailText(c)).join(", ");
  return wrapper(`
    ${statusHero("emerald", "Workshop Booking Confirmed", safeTitle, `Hi ${safeName}, your seat is confirmed for this workshop.`)}
    ${detailCard(`
      <p style="margin: 0 0 6px; font-size: 13px;"><strong>Ticket ID:</strong> <span style="font-family: monospace;">${safeCode}</span></p>
      <p style="margin: 0 0 6px; font-size: 13px;"><strong>Hosted by:</strong> ${safeProvider}</p>
      <p style="margin: 0 0 6px; font-size: 13px;"><strong>Date &amp; Time:</strong> ${safeDate}</p>
      <p style="margin: 0 0 6px; font-size: 13px;"><strong>Mode:</strong> ${safeMode}</p>
      <p style="margin: 0 0 6px; font-size: 13px;"><strong>Venue / Access:</strong> ${safeVenue}</p>
      <p style="margin: 0 0 6px; font-size: 13px;"><strong>Seats:</strong> ${params.seats} · <strong>Total:</strong> ${safeTotal}</p>
      ${safeQrs ? `<p style="margin: 0; font-size: 12px; color: #475569;"><strong>Check-in QR ID(s):</strong> <span style="font-family: monospace;">${safeQrs}</span></p>` : ""}
    `)}
    <p style="font-size: 13.5px; color: #334155; margin: 0 0 22px;">
      Keep your Ticket ID and QR ID ready at check-in. You can download your e-Ticket PDF anytime from your workshop confirmation page.
    </p>
    ${centeredCta(params.workshopUrl, "View Workshop Details")}
  `, "Workshop Admission");
}

export function workshopReminderEmail(params: {
  attendeeName: string;
  workshopTitle: string;
  ticketCode: string;
  dateLabel: string;
  mode: string;
  venueOrNote: string;
  workshopUrl: string;
}): string {
  const safeName = escapeEmailText(params.attendeeName);
  const safeTitle = escapeEmailText(params.workshopTitle);
  const safeCode = escapeEmailText(params.ticketCode);
  const safeDate = escapeEmailText(params.dateLabel);
  const safeMode = escapeEmailText(params.mode);
  const safeVenue = escapeEmailText(params.venueOrNote);
  return wrapper(`
    ${statusHero("violet", "Starting Soon", safeTitle, `Hi ${safeName}, a friendly reminder that your workshop begins within 24 hours.`)}
    ${detailCard(`
      <p style="margin: 0 0 6px; font-size: 13px;"><strong>Ticket ID:</strong> <span style="font-family: monospace;">${safeCode}</span></p>
      <p style="margin: 0 0 6px; font-size: 13px;"><strong>Starts:</strong> ${safeDate}</p>
      <p style="margin: 0 0 6px; font-size: 13px;"><strong>Mode:</strong> ${safeMode}</p>
      <p style="margin: 0; font-size: 13px;"><strong>Venue / Access:</strong> ${safeVenue}</p>
    `)}
    ${centeredCta(params.workshopUrl, "Open Workshop Page")}
  `, "Workshop Reminder");
}
