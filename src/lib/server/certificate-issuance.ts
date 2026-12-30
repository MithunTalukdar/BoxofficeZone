import sharp from "sharp";
import { prisma } from "@/lib/auth";
import { certificateIssuedEmail } from "@/lib/email-templates";
import { sendEmail } from "@/lib/email";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { getSiteUrl } from "@/lib/site-url";
import type { CanvasScene, CanvasElement, CanvasBackground, CanvasFrame } from "@/components/canvas/CanvasEditor";

// Turns the Certificate Creator's free-form canvas design into a real,
// rasterized certificate at issuance time and emails it out — this is the
// piece that was entirely missing before: OrgCertificateCreatorPanel's
// "Auto-Issuance Rules" toggles flipped local React state and touched
// nothing else. See CertificateRule / CertificateIssuance in schema.prisma.
//
// Rendering approach: the editor itself uses Fabric.js against a real
// browser <canvas>, which isn't available here. Rather than pull in a
// native canvas dependency for the server, this rebuilds the scene as SVG
// (background, frame, text, images) and rasterizes it with sharp — already
// a project dependency. Text wrapping is a rough width/fontSize heuristic
// rather than Fabric's real glyph metrics, and decorative fonts fall back to
// their generic family (serif/sans-serif/monospace) since the actual font
// files aren't installed server-side — close to, but not pixel-identical
// with, what the organizer sees in the editor.

// Merge tags an organizer can type directly into any text element; replaced
// with real submission data at issuance time. Documented in the panel's UI.
export type CertificateMergeVars = {
  creatorName: string;
  projectTitle: string;
  festivalName: string;
  status: string;
  category: string;
  date: string;
};

function substituteMergeTags(text: string, vars: CertificateMergeVars): string {
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, key: string) => {
    const value = (vars as Record<string, string>)[key];
    return value !== undefined ? value : match;
  });
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// No real text-measurement available outside a browser — this is a rough
// average-character-width heuristic, generous enough to avoid the common
// case (a long merge-tag substitution) overflowing its box, without
// pretending to match Fabric.Textbox's actual wrap points.
function wrapLine(line: string, fontSize: number, maxWidth: number): string[] {
  const avgCharWidth = fontSize * 0.56;
  const maxChars = Math.max(1, Math.floor(maxWidth / avgCharWidth));
  if (line.length <= maxChars) return [line];
  const words = line.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function resolveImageHref(src: string): Promise<string | null> {
  if (src.startsWith("data:")) return src;
  try {
    const absolute = src.startsWith("http") ? src : `${getSiteUrl()}${src.startsWith("/") ? "" : "/"}${src}`;
    const res = await fetch(absolute);
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "image/png";
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${contentType};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

function backgroundToSvg(bg: CanvasBackground, w: number, h: number, bgImageHref: string | null): string {
  if (bg.mode === "gradient") {
    return `<defs><linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg.gradientFrom}" />
      <stop offset="100%" stop-color="${bg.gradientTo}" />
    </linearGradient></defs><rect width="${w}" height="${h}" fill="url(#bgGrad)" />`;
  }
  if (bg.mode === "image" && bgImageHref) {
    return `<rect width="${w}" height="${h}" fill="${bg.color || "#ffffff"}" /><image href="${bgImageHref}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" />`;
  }
  return `<rect width="${w}" height="${h}" fill="${bg.color || "#ffffff"}" />`;
}

function frameToSvg(frame: CanvasFrame | undefined, w: number, h: number): string {
  if (!frame || !frame.width) return "";
  const dash = frame.style === "dashed" ? `stroke-dasharray="${frame.width * 3} ${frame.width * 2}"` : frame.style === "dotted" ? `stroke-dasharray="${frame.width} ${frame.width * 1.6}" stroke-linecap="round"` : "";
  const inset = frame.width / 2;
  return `<rect x="${inset}" y="${inset}" width="${w - frame.width}" height="${h - frame.width}" fill="none" stroke="${frame.color}" stroke-width="${frame.width}" ${dash} />`;
}

async function elementToSvg(el: CanvasElement, vars: CertificateMergeVars): Promise<string> {
  const transform = el.rotation ? ` transform="rotate(${el.rotation} ${el.x} ${el.y})"` : "";
  if (el.type === "image") {
    const href = await resolveImageHref(el.src);
    if (!href) return "";
    return `<image href="${href}" x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}"${transform} />`;
  }

  const resolvedText = substituteMergeTags(el.text, vars);
  const lineHeight = el.fontSize * 1.25;
  const rawLines = resolvedText.split("\n");
  const lines = rawLines.flatMap((line) => wrapLine(line, el.fontSize, el.width));

  const anchor = el.align === "center" ? "middle" : el.align === "right" ? "end" : "start";
  const textX = el.align === "center" ? el.x + el.width / 2 : el.align === "right" ? el.x + el.width : el.x;
  const weight = el.bold ? "bold" : "normal";
  const style = el.italic ? "italic" : "normal";
  const decoration = el.underline ? "underline" : "none";

  const tspans = lines
    .map((line, i) => `<tspan x="${textX}" y="${el.y + i * lineHeight}" dominant-baseline="hanging">${escapeXml(line)}</tspan>`)
    .join("");

  return `<text font-family="${escapeXml(el.fontFamily)}" font-size="${el.fontSize}" font-weight="${weight}" font-style="${style}" text-decoration="${decoration}" text-anchor="${anchor}" fill="${el.fill}" letter-spacing="${el.letterSpacing}"${transform}>${tspans}</text>`;
}

export async function renderCertificatePng(scene: CanvasScene, vars: CertificateMergeVars): Promise<Buffer> {
  const { width, height, background, frame, elements } = scene;
  const bgImageHref = background.mode === "image" && background.image ? await resolveImageHref(background.image) : null;
  const elementSvgs = await Promise.all(elements.map((el) => elementToSvg(el, vars)));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    ${backgroundToSvg(background, width, height, bgImageHref)}
    ${elementSvgs.join("\n")}
    ${frameToSvg(frame, width, height)}
  </svg>`;

  return sharp(Buffer.from(svg)).png().toBuffer();
}

function certificateIssuedEmailHtml(vars: CertificateMergeVars): string {
  return certificateIssuedEmail({
    projectTitle: vars.projectTitle,
    status: vars.status,
    festivalName: vars.festivalName,
    creatorName: vars.creatorName,
  });
}

// Called right after any place that actually changes Submission.selectionStatus
// (organizer submissions PATCH route, judge selection-status route, and
// awardSubmissionPrize). Best-effort: errors are caught and logged by every
// caller, matching how the existing status-change emails are dispatched —
// a certificate failing to render/send should never block the status update
// that triggered it.
export async function checkCertificateAutoIssuance(params: {
  submissionId: string;
  festivalId: string;
  selectionStatus: string;
}) {
  const { submissionId, festivalId, selectionStatus } = params;

  const rule = await prisma.certificateRule.findUnique({
    where: { festivalId_triggerStatus: { festivalId, triggerStatus: selectionStatus } },
  });
  if (!rule || !rule.active) return;

  // Idempotent: a submission is only ever issued once per rule, even if the
  // same status gets set again later (e.g. corrected back and forth).
  const existing = await prisma.certificateIssuance.findUnique({
    where: { ruleId_submissionId: { ruleId: rule.id, submissionId } },
  });
  if (existing) return;

  const festival = await prisma.festival.findUnique({ where: { id: festivalId }, select: { name: true, certificateConfig: true } });
  const scene = festival?.certificateConfig as unknown as CanvasScene | null;
  if (!scene) return;

  const submission = await prisma.submission.findUnique({
    where: { id: submissionId },
    include: { creator: { select: { name: true, email: true } }, project: { select: { title: true } }, category: { select: { name: true } } },
  });
  if (!submission?.creator.email) return;

  const vars: CertificateMergeVars = {
    creatorName: submission.creator.name,
    projectTitle: submission.project.title,
    festivalName: festival?.name ?? "",
    status: selectionStatus,
    category: submission.category.name,
    date: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
  };

  const png = await renderCertificatePng(scene, vars);

  // The certificate itself is always issued; only the email respects the creator's
  // "Results & Certificates" preference and their notification-address override.
  if (await isNotificationCategoryEnabled(prisma, submission.creatorId, "creator", "results")) {
    await sendEmail({
      to: (await getNotificationEmail(prisma, submission.creatorId, "creator")) ?? submission.creator.email,
      subject: `Your certificate for "${vars.projectTitle}"`,
      html: certificateIssuedEmailHtml(vars),
      attachments: [{ filename: `certificate-${submission.trackingCode ?? submission.id}.png`, content: png }],
    });
  }

  await prisma.$transaction([
    prisma.certificateIssuance.create({ data: { ruleId: rule.id, submissionId, emailedTo: submission.creator.email } }),
    prisma.submission.update({ where: { id: submissionId }, data: { hasCertificate: true } }),
  ]);
}
