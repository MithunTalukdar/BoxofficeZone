import { getSiteUrl, getEmailAssetBase } from "@/lib/site-url";

// Footer appended to every email BoxOfficeZone sends (applied centrally in
// sendEmail, so no individual template needs to remember it): logo, postal
// address, support address and the social links the admin has configured
// under Admin → Social Media.

export const EMAIL_ADDRESS_LINES = ["Space Nex, 361, Purbachal Kalitala Road", "Kolkata – 700078"];
export const EMAIL_SUPPORT_ADDRESS = "support@boxofficezone.com";

const FOOTER_MARKER = "<!--bz-email-footer-->";

type SocialLink = { platform: string; url: string; color: string | null };

function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Only plain http(s) links make it into an email.
function safeUrl(u: string) {
  return /^https?:\/\//i.test(u.trim()) ? u.trim() : null;
}

// A short in-memory cache so a burst of emails doesn't hit the DB each time.
let cache: { at: number; links: SocialLink[] } | null = null;
const CACHE_MS = 5 * 60 * 1000;

async function loadSocialLinks(): Promise<SocialLink[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.links;
  try {
    // Imported lazily: auth.ts itself sends emails, so a top-level import
    // of it from here would be circular.
    const { prisma } = await import("@/lib/auth");
    const links = await prisma.socialMediaLink.findMany({
      where: { active: true },
      orderBy: { order: "asc" },
      select: { platform: true, url: true, color: true },
    });
    cache = { at: Date.now(), links };
    return links;
  } catch {
    return cache?.links ?? [];
  }
}

export async function buildEmailFooterHtml(): Promise<string> {
  const site = getSiteUrl();
  const year = new Date().getFullYear();
  const links = (await loadSocialLinks())
    .map((l) => ({ ...l, url: safeUrl(l.url) }))
    .filter((l): l is SocialLink & { url: string } => !!l.url);

  const social = links.length
    ? `<p style="margin: 14px 0 0; font-size: 11.5px; line-height: 2;">${links
        .map((l) => {
          const accent = /^#[0-9a-fA-F]{3,8}$/.test(l.color ?? "") ? l.color : "#0177cf";
          return `<a href="${escapeHtml(l.url)}" style="display: inline-block; color: ${accent}; text-decoration: none; font-weight: 700; margin: 2px 6px; padding: 3px 10px; border-radius: 999px; background-color: #ffffff; border: 1px solid #e2e8f0;">${escapeHtml(l.platform)}</a>`;
        })
        .join("")}</p>`
    : "";

  return `${FOOTER_MARKER}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width: 100%; border-collapse: collapse; background-color: #f3f4f8;">
  <tr>
    <td align="center" style="padding: 4px 14px 32px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width: 600px; width: 100%; border-collapse: collapse; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
        <tr>
          <td align="center" style="padding: 20px 24px 8px; text-align: center;">
            <a href="${site}" style="text-decoration: none; display: inline-block;">
              <img src="${getEmailAssetBase()}/Boxofficezoneicon.png" alt="BoxOfficeZone" width="36" height="36" style="display: inline-block; border: 0; width: 36px; height: 36px; border-radius: 8px;" />
              <div style="font-weight: 800; font-size: 14px; letter-spacing: -0.01em; color: #0f172a; margin-top: 6px;">BoxOffice<span style="color: #0177cf;">Zone</span></div>
            </a>
            <p style="margin: 10px 0 0; font-size: 11.5px; line-height: 1.65; color: #64748b;">
              ${EMAIL_ADDRESS_LINES.map(escapeHtml).join(" &middot; ")}<br />
              Need help? <a href="mailto:${EMAIL_SUPPORT_ADDRESS}" style="color: #0177cf; text-decoration: none; font-weight: 600;">${EMAIL_SUPPORT_ADDRESS}</a>
            </p>
            ${social}
            <p style="margin: 14px 0 0; font-size: 10.5px; color: #94a3b8; letter-spacing: 0.02em;">
              &copy; ${year} BoxOfficeZone. All rights reserved.
            </p>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`;
}

export function buildEmailFooterText(): string {
  return `\n\n--\nBoxOfficeZone\n${EMAIL_ADDRESS_LINES.join(", ")}\n${EMAIL_SUPPORT_ADDRESS}\n`;
}

// Adds the footer to a finished email body (idempotent).
export async function withEmailFooter(html: string): Promise<string> {
  if (html.includes(FOOTER_MARKER)) return html;
  const footer = await buildEmailFooterHtml();
  const bodyClose = html.search(/<\/body\s*>/i);
  return bodyClose >= 0 ? `${html.slice(0, bodyClose)}${footer}${html.slice(bodyClose)}` : `${html}${footer}`;
}
