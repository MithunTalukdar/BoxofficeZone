import { sendEmail } from "@/lib/email";
import { welcomeCreatorEmail, welcomeOrganizerEmail, newLoginAlertEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";

/** Best-effort "Chrome on Windows" style label from a User-Agent string. */
function describeDevice(ua?: string | null): string {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : "Browser";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Mac OS X|Macintosh/.test(ua)
      ? "macOS"
      : /Android/.test(ua)
        ? "Android"
        : /iPhone|iPad|iPod/.test(ua)
          ? "iOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return os ? `${browser} on ${os}` : browser;
}

function firstName(name?: string | null): string {
  return name?.trim().split(/\s+/)[0] || "there";
}

/**
 * Welcome mail sent once when an account is created (creator) or when a user
 * switches into organizer mode for the first time (organizer).
 */
export async function sendWelcomeEmail(params: {
  email: string;
  name?: string | null;
  kind: "creator" | "organizer";
}): Promise<void> {
  const name = firstName(params.name);
  if (params.kind === "organizer") {
    await sendEmail({
      to: params.email,
      subject: "Your BoxOfficeZone organizer account is ready",
      html: welcomeOrganizerEmail({ name, dashboardUrl: `${getSiteUrl()}/organizer-dashboard` }),
    });
    return;
  }
  await sendEmail({
    to: params.email,
    subject: "Welcome to BoxOfficeZone",
    html: welcomeCreatorEmail({ name, dashboardUrl: `${getSiteUrl()}/creator-dashboard` }),
  });
}

/** Security notice sent on a fresh sign-in (new session). */
export async function sendNewLoginEmail(params: {
  email: string;
  name?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  at?: Date;
}): Promise<void> {
  const when = params.at ?? new Date();
  await sendEmail({
    to: params.email,
    subject: "New sign-in to your BoxOfficeZone account",
    html: newLoginAlertEmail({
      name: firstName(params.name),
      whenLabel:
        when.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC",
      device: describeDevice(params.userAgent),
      ipAddress: params.ipAddress ?? undefined,
    }),
  });
}
