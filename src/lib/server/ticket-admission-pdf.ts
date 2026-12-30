import { jsPDF } from "jspdf";
import fs from "fs";
import path from "path";
import { parseCurrencyCode, CURRENCY_SYMBOLS } from "@/lib/currency";

// A printable event ticket — landscape, movie/event-ticket proportions
// (210 x 85 mm) with a tear-off stub on the right. Deliberately no barcode or
// QR: the ticket ID is printed as plain text.

const W = 210;
const H = 85;
const STUB_W = 52;

const BLUE: [number, number, number] = [1, 119, 207];
const BLUE_DARK: [number, number, number] = [1, 74, 128];
const INK: [number, number, number] = [26, 39, 68];
const SLATE: [number, number, number] = [112, 126, 148];
const LINE: [number, number, number] = [220, 228, 240];
const WASH: [number, number, number] = [246, 249, 254];

export type AdmissionTicketParams = {
  festivalName: string;
  festivalLogo?: string | null;
  festivalDateLabel?: string | null;
  ticketId: string;
  attendeeName: string;
  attendeeEmail: string;
  ticketType: string;
  quantity: number;
  priceLabel: string;
  venue?: string | null;
  date?: string | null;
  time?: string | null;
  orderedOnLabel: string;
};

let cachedBrandLogo: string | null | undefined;
function brandLogo(): string | null {
  if (cachedBrandLogo !== undefined) return cachedBrandLogo;
  try {
    const buf = fs.readFileSync(path.join(process.cwd(), "public", "Boxofficezoneicon.png"));
    cachedBrandLogo = `data:image/png;base64,${buf.toString("base64")}`;
  } catch {
    cachedBrandLogo = null;
  }
  return cachedBrandLogo;
}

// Festival logos are a URL, a site-relative path, or a base64 data: URI.
// jsPDF only embeds PNG/JPEG, so anything else (or a failed fetch) is skipped
// and the ticket falls back to the festival name alone.
async function loadFestivalLogo(src: string | null | undefined): Promise<{ data: string; format: "PNG" | "JPEG" } | null> {
  if (!src) return null;
  try {
    let bytes: Buffer | null = null;
    let mime = "";
    if (src.startsWith("data:")) {
      const m = src.match(/^data:([^;,]+);base64,([\s\S]*)$/);
      if (!m) return null;
      mime = m[1];
      bytes = Buffer.from(m[2], "base64");
    } else if (/^https?:\/\//i.test(src)) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 5000);
      try {
        const res = await fetch(src, { signal: ctrl.signal });
        if (!res.ok) return null;
        mime = res.headers.get("content-type") ?? "";
        bytes = Buffer.from(await res.arrayBuffer());
      } finally {
        clearTimeout(timer);
      }
    } else if (src.startsWith("/")) {
      const file = path.join(process.cwd(), "public", src.replace(/^\/+/, ""));
      if (!file.startsWith(path.join(process.cwd(), "public"))) return null;
      bytes = fs.readFileSync(file);
      mime = /\.png$/i.test(file) ? "image/png" : /\.jpe?g$/i.test(file) ? "image/jpeg" : "";
    }
    if (!bytes || bytes.length === 0) return null;
    const isPng = mime.includes("png") || bytes.subarray(0, 4).toString("hex") === "89504e47";
    const isJpeg = mime.includes("jpeg") || mime.includes("jpg") || bytes.subarray(0, 2).toString("hex") === "ffd8";
    if (!isPng && !isJpeg) return null;
    return { data: `data:image/${isPng ? "png" : "jpeg"};base64,${bytes.toString("base64")}`, format: isPng ? "PNG" : "JPEG" };
  } catch {
    return null;
  }
}

// The built-in PDF font can't draw symbols like ₹ or د.إ, so any currency whose
// symbol isn't plain Latin is written as its ISO code instead.
export function ticketPriceLabel(amount: number, currency: string): string {
  const code = parseCurrencyCode(currency);
  const symbol = CURRENCY_SYMBOLS[code];
  const decimals = code === "JPY" || code === "KRW" ? 0 : 2;
  const num = Math.abs(amount).toFixed(decimals);
  return symbol && /^[\x20-\x7E¥€£]+$/.test(symbol) ? `${symbol}${num}` : `${code} ${num}`;
}

// Shrinks the font until `text` fits `maxWidth` on one line; returns the size used.
function fitOneLine(doc: jsPDF, text: string, maxWidth: number, startSize: number, minSize: number): number {
  let size = startSize;
  doc.setFontSize(size);
  while (size > minSize && doc.getTextWidth(text) > maxWidth) {
    size -= 0.25;
    doc.setFontSize(size);
  }
  return size;
}

// A label (small, grey, caps) over a value. The value always stays on ONE line —
// it shrinks to fit, and only truncates with an ellipsis as a last resort.
function detail(doc: jsPDF, x: number, y: number, w: number, label: string, value: string, size = 11.5, minSize = 7.5) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.3);
  doc.setTextColor(...SLATE);
  doc.text(label.toUpperCase(), x, y);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...INK);
  fitOneLine(doc, value, w, size, minSize);
  let text = value;
  if (doc.getTextWidth(text) > w) {
    while (text.length > 1 && doc.getTextWidth(`${text}…`) > w) text = text.slice(0, -1);
    text = `${text.trimEnd()}…`;
  }
  doc.text(text, x, y + 5.6);
}

export async function buildAdmissionTicketPdf(p: AdmissionTicketParams): Promise<Buffer> {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: [W, H] });
  const logo = await loadFestivalLogo(p.festivalLogo);
  const brand = brandLogo();

  const perfX = W - STUB_W; // perforation
  const left = 16; // content starts here (after the accent bar)
  const right = perfX - 8; // main content ends here
  const contentW = right - left;

  // Paper + outline
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, W, H, "F");
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.4);
  doc.roundedRect(3, 3, W - 6, H - 6, 3, 3, "S");

  // Slim brand accent along the left edge
  doc.setFillColor(...BLUE);
  doc.roundedRect(3, 3, 5, H - 6, 2.5, 2.5, "F");
  doc.rect(5.5, 3, 2.5, H - 6, "F");

  // ── Header: BoxOfficeZone mark (left) · "E-Ticket" label (right) ──
  if (brand) doc.addImage(brand, "PNG", left, 8.5, 7.4, 7.4 * (129 / 150));
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...BLUE_DARK);
  doc.text("BoxOfficeZone", left + (brand ? 9.2 : 0), 13.6);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(...SLATE);
  doc.text("EVENT TICKET", right, 13.4, { align: "right" });

  // ── Festival band: logo · name · dates ──
  const bandY = 19.5;
  const bandH = 17;
  doc.setFillColor(...WASH);
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.3);
  doc.roundedRect(left, bandY, contentW, bandH, 1.8, 1.8, "FD");

  let textX = left + 5;
  if (logo) {
    const box = 12;
    try {
      const props = doc.getImageProperties(logo.data);
      const ratio = props.width / props.height;
      const lw = ratio >= 1 ? box : box * ratio;
      const lh = ratio >= 1 ? box / ratio : box;
      doc.addImage(logo.data, logo.format, left + 3.5 + (box - lw) / 2, bandY + (bandH - lh) / 2, lw, lh);
      textX = left + box + 8;
    } catch {
      /* unreadable image — ticket just shows the name */
    }
  }
  const nameW = right - 4 - textX;
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...INK);
  doc.setFontSize(11);
  let nameLines = doc.splitTextToSize(p.festivalName, nameW) as string[];
  if (nameLines.length > 2) {
    doc.setFontSize(9);
    nameLines = (doc.splitTextToSize(p.festivalName, nameW) as string[]).slice(0, 2);
  }
  const hasDates = !!p.festivalDateLabel;
  const nameBaseY = nameLines.length === 1 ? bandY + (hasDates ? 7.2 : 9.6) : bandY + (hasDates ? 6 : 7.4);
  doc.text(nameLines, textX, nameBaseY);
  if (hasDates) {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...SLATE);
    fitOneLine(doc, p.festivalDateLabel as string, nameW, 7.5, 6);
    doc.text(p.festivalDateLabel as string, textX, bandY + bandH - 3.2);
  }

  // ── Details ──
  const rowGap = 3;
  const col = (frac: number[]) => {
    const total = contentW - rowGap * (frac.length - 1);
    let x = left;
    return frac.map((f) => {
      const w = total * f;
      const out = { x, w };
      x += w + rowGap;
      return out;
    });
  };

  const r1 = 43.5;
  const c1 = col([0.36, 0.22, 0.2, 0.22]);
  detail(doc, c1[0].x, r1, c1[0].w, "Attendee", p.attendeeName, 12.5, 8);
  detail(doc, c1[1].x, r1, c1[1].w, "Ticket Type", p.ticketType, 12.5, 8);
  detail(doc, c1[2].x, r1, c1[2].w, "Entry", `${p.quantity} ${p.quantity === 1 ? "Person" : "Persons"}`, 12.5, 8);
  detail(doc, c1[3].x, r1, c1[3].w, "Price", p.priceLabel, 12.5, 8);

  const r2 = 59.5;
  const c2 = col([0.28, 0.32, 0.4]);
  detail(doc, c2[0].x, r2, c2[0].w, "Date", p.date || "—");
  detail(doc, c2[1].x, r2, c2[1].w, "Time", p.time || "—");
  detail(doc, c2[2].x, r2, c2[2].w, "Venue", p.venue || "—");

  // hairlines between the rows of details
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.25);
  doc.line(left, 54.2, right, 54.2);

  // ── Footer ──
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.6);
  doc.setTextColor(...SLATE);
  const footer = `Ordered by ${p.attendeeEmail} on ${p.orderedOnLabel}`;
  fitOneLine(doc, footer, contentW, 6.6, 5.5);
  doc.text(footer, left, H - 8);

  // ── Perforation ──
  doc.setDrawColor(...SLATE);
  doc.setLineWidth(0.3);
  doc.setLineDashPattern([1.2, 1.2], 0);
  doc.line(perfX, 6, perfX, H - 6);
  doc.setLineDashPattern([], 0);
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...LINE);
  doc.circle(perfX, 3, 2.2, "FD");
  doc.circle(perfX, H - 3, 2.2, "FD");

  // ── Stub ──
  const sx = perfX + 6;
  const sw = STUB_W - 12;
  const cx = sx + sw / 2;

  if (brand) doc.addImage(brand, "PNG", cx - 3.4, 8.5, 6.8, 6.8 * (129 / 150));
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...BLUE_DARK);
  doc.text("BoxOfficeZone", cx, 21, { align: "center" });

  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.25);
  doc.line(sx, 25, sx + sw, 25);

  // attendee + ticket + entry
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...INK);
  fitOneLine(doc, p.attendeeName, sw, 10.5, 6.5);
  let stubName = p.attendeeName;
  if (doc.getTextWidth(stubName) > sw) {
    while (stubName.length > 1 && doc.getTextWidth(`${stubName}…`) > sw) stubName = stubName.slice(0, -1);
    stubName = `${stubName.trimEnd()}…`;
  }
  doc.text(stubName, cx, 33, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setTextColor(...SLATE);
  fitOneLine(doc, p.ticketType, sw, 8, 6);
  doc.text(p.ticketType, cx, 38.5, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...INK);
  doc.text(`${p.quantity} ${p.quantity === 1 ? "Person" : "Persons"}`, cx, 45, { align: "center" });

  if (p.date) {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...SLATE);
    fitOneLine(doc, p.date, sw, 7.5, 6);
    doc.text(p.date, cx, 50.5, { align: "center" });
  }

  // ticket ID block
  doc.setFillColor(...WASH);
  doc.setDrawColor(...LINE);
  doc.roundedRect(sx, 59, sw, 15, 1.8, 1.8, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(5.8);
  doc.setTextColor(...SLATE);
  doc.text("TICKET ID", cx, 63.5, { align: "center" });
  doc.setFont("courier", "bold");
  doc.setTextColor(...BLUE_DARK);
  fitOneLine(doc, p.ticketId, sw - 4, 10.5, 7);
  doc.text(p.ticketId, cx, 70.5, { align: "center" });

  return Buffer.from(doc.output("arraybuffer"));
}
