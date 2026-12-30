import { getCurrencySymbol } from "@/lib/currency";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const PAYMENT_METHOD_NOTE: Record<string, string> = {
  Cash: "Paid in cash at the venue.",
  Online: "Paid online (UPI/Card) at the venue.",
  Free: "Complimentary — no payment collected.",
};

export type InvoiceParams = {
  festivalName: string;
  festivalLocation: string;
  bookingRef: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string | null;
  ticketTypeName: string;
  quantity: number;
  unitPrice: number;
  total: number;
  currency: string;
  paymentMethod: string;
  issuedAt: string;
  // Venue name + formatted date/time of the booked slot, when available.
  eventInfo?: string | null;
};

function buildInvoiceHtml(params: InvoiceParams) {
  const {
    festivalName,
    festivalLocation,
    bookingRef,
    buyerName,
    buyerEmail,
    buyerPhone,
    ticketTypeName,
    quantity,
    unitPrice,
    total,
    currency,
    paymentMethod,
    issuedAt,
    eventInfo,
  } = params;

  const money = (n: number) => `${getCurrencySymbol(currency)}${n.toFixed(2)}`;
  const safeRef = escapeHtml(bookingRef);
  const safeIssued = escapeHtml(issuedAt);
  const safeFestival = escapeHtml(festivalName);
  const safeLocation = escapeHtml(festivalLocation);
  const safeTicket = escapeHtml(ticketTypeName);
  const safeName = escapeHtml(buyerName);
  const safeEmail = escapeHtml(buyerEmail);
  const safePhone = buyerPhone ? escapeHtml(buyerPhone) : null;
  const safeEventInfo = eventInfo ? escapeHtml(eventInfo) : null;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Invoice — ${safeRef}</title>
<style>
  @page { size: A4; margin: 18mm 16mm 18mm 16mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 11pt; color: #1a2744; background: #fff; }

  .header { display: flex; align-items: center; justify-content: space-between; padding-bottom: 14px; border-bottom: 2px solid #0177cf; margin-bottom: 22px; }
  .brand { font-size: 13pt; font-weight: 900; letter-spacing: 0.12em; color: #0177cf; text-transform: uppercase; }
  .doc-title { font-size: 10pt; font-weight: 700; color: #64748b; letter-spacing: 0.1em; text-transform: uppercase; text-align: right; }
  .doc-date { font-size: 9pt; color: #94a3b8; text-align: right; margin-top: 2px; }

  .festival-block { background: linear-gradient(135deg, #0177cf 0%, #014a80 100%); color: #fff; border-radius: 8px; padding: 16px 20px; margin-bottom: 22px; }
  .festival-name { font-size: 15pt; font-weight: 900; margin-bottom: 4px; }
  .festival-meta { font-size: 9.5pt; opacity: 0.82; }

  .ref-block { display: flex; align-items: center; justify-content: space-between; background: #f0f6ff; border: 1px solid #c3dcf7; border-radius: 8px; padding: 12px 18px; margin-bottom: 22px; }
  .ref-label { font-size: 8.5pt; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 4px; }
  .ref-value { font-family: 'Courier New', monospace; font-size: 16pt; font-weight: 900; color: #0177cf; letter-spacing: 0.18em; }
  .ref-right { text-align: right; font-size: 9pt; color: #64748b; }
  .ref-right strong { display: block; font-size: 10pt; color: #1a2744; font-weight: 700; }

  .section { margin-bottom: 22px; }
  .section-title { font-size: 9pt; font-weight: 700; color: #0177cf; text-transform: uppercase; letter-spacing: 0.12em; padding-bottom: 6px; border-bottom: 1px solid #e2edf7; margin-bottom: 12px; }

  table { width: 100%; border-collapse: collapse; }
  td { padding: 7px 0; vertical-align: top; border-bottom: 1px solid #f1f5f9; }
  td:first-child { width: 38%; font-size: 9.5pt; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.07em; padding-right: 12px; }
  td:last-child { font-size: 10pt; font-weight: 700; color: #1a2744; }
  tr:last-child td { border-bottom: none; }

  .pay-table td:first-child { font-size: 9.5pt; font-weight: 600; color: #64748b; text-transform: none; letter-spacing: 0; }
  .pay-table .total-row td { border-top: 2px solid #0177cf; padding-top: 10px; }
  .pay-table .total-row td:first-child { font-size: 11pt; font-weight: 800; color: #1a2744; }
  .pay-table .total-row td:last-child { font-size: 13pt; font-weight: 900; color: #0177cf; }

  .footer { margin-top: 28px; padding-top: 14px; border-top: 1px solid #e2edf7; display: flex; align-items: center; justify-content: space-between; }
  .footer-note { font-size: 8.5pt; color: #94a3b8; max-width: 360px; line-height: 1.5; }
  .footer-logo { font-size: 10pt; font-weight: 900; letter-spacing: 0.1em; color: #0177cf; }

  .badge-confirmed { display: inline-block; background: #dcfce7; color: #15803d; font-size: 9pt; font-weight: 800; padding: 3px 10px; border-radius: 20px; border: 1px solid #bbf7d0; }

  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>

  <div class="header">
    <div class="brand">BoxOfficeZone</div>
    <div>
      <div class="doc-title">Invoice</div>
      <div class="doc-date">Issued: ${safeIssued}</div>
    </div>
  </div>

  <div class="festival-block">
    <div class="festival-name">${safeFestival}</div>
    <div class="festival-meta">${safeLocation}</div>
  </div>

  <div class="ref-block">
    <div>
      <div class="ref-label">Booking Reference</div>
      <div class="ref-value">${safeRef}</div>
    </div>
    <div class="ref-right">
      <span class="badge-confirmed">CONFIRMED</span>
      <strong style="margin-top: 6px;">${safeTicket} (x${quantity})</strong>
    </div>
  </div>

  <div class="section">
    <div class="section-title">Attendee Information</div>
    <table>
      <tr><td>Full Name</td><td>${safeName}</td></tr>
      <tr><td>Email Address</td><td>${safeEmail}</td></tr>
      ${safePhone ? `<tr><td>Phone</td><td>${safePhone}</td></tr>` : ""}
    </table>
  </div>

  <div class="section">
    <div class="section-title">Tickets</div>
    <table style="width: 100%; border-collapse: collapse; margin-bottom: 12px;">
      <thead>
        <tr style="border-bottom: 2px solid #e2edf7; font-weight: bold; color: #64748b; font-size: 9pt; text-transform: uppercase;">
          <th style="text-align: left; padding: 6px 0; font-size: 8.5pt;">Ticket Type</th>
          <th style="text-align: center; padding: 6px 0; width: 15%; font-size: 8.5pt;">Qty</th>
          <th style="text-align: right; padding: 6px 0; width: 25%; font-size: 8.5pt;">Price</th>
          <th style="text-align: right; padding: 6px 0; width: 25%; font-size: 8.5pt;">Subtotal</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td style="padding: 8px 0; font-weight: 700; border-bottom: 1px solid #f1f5f9;">
            ${safeTicket}
            ${safeEventInfo ? `<div style="font-weight: 500; color: #64748b; font-size: 8pt; margin-top: 2px;">${safeEventInfo}</div>` : ""}
          </td>
          <td style="padding: 8px 0; text-align: center; font-weight: 700; border-bottom: 1px solid #f1f5f9;">${quantity}</td>
          <td style="padding: 8px 0; text-align: right; border-bottom: 1px solid #f1f5f9;">${money(unitPrice)}</td>
          <td style="padding: 8px 0; text-align: right; font-weight: 700; border-bottom: 1px solid #f1f5f9;">${money(total)}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="section">
    <div class="section-title">Payment Summary</div>
    <table class="pay-table">
      <tr class="total-row"><td>Total ${paymentMethod === "Free" ? "(Complimentary)" : "Paid"}</td><td style="text-align:right;">${money(total)}</td></tr>
    </table>
    <p style="margin-top:10px; font-size:9pt; color:#64748b;">
      ${PAYMENT_METHOD_NOTE[paymentMethod] ?? "Payment collected at the venue."} Issued on ${safeIssued}.
    </p>
  </div>

  <div class="footer">
    <div class="footer-note">
      This is a computer-generated invoice and does not require a signature.
      Please present this document (printed or digital) at the venue entrance along with a valid photo ID.
    </div>
    <div class="footer-logo">BOXOFFICEZONE</div>
  </div>

</body>
</html>`;

  return html;
}

export function printInvoice(params: InvoiceParams) {
  const html = buildInvoiceHtml(params);

  // A blob: URL gives the popup a real (if opaque) address instead of
  // about:blank, which is what Chrome's print header/footer otherwise shows.
  const blobUrl = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  const w = window.open(blobUrl, "_blank", "width=850,height=700");
  if (!w) {
    URL.revokeObjectURL(blobUrl);
    alert("Please allow pop-ups to print the invoice.");
    return;
  }
  w.addEventListener("load", () => {
    w.focus();
    setTimeout(() => w.print(), 300);
  });
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
}

export function downloadInvoice(params: InvoiceParams) {
  const html = buildInvoiceHtml(params);
  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Invoice-${params.bookingRef}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
