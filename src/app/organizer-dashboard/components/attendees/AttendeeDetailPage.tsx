"use client";

import { formatEventSchedule, type Attendee } from "./types";
import PaymentMethodBadge from "./PaymentMethodBadge";
import { isFieldVisible } from "@/lib/ticket-form-config";

function IconArrowLeft() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
  );
}
function IconHelpCircle() {
  return (
    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3m.08 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function customAnswerRows(attendee: Attendee): { label: string; value: string }[] {
  const config = attendee.formConfig;
  const answers = attendee.customAnswers;
  if (!config || !answers) return [];

  const rows: { label: string; value: string }[] = [];
  if (isFieldVisible(config.enabledFields.address) && answers.address?.trim()) {
    rows.push({ label: "Address", value: answers.address.trim() });
  }
  if (isFieldVisible(config.enabledFields.gender) && answers.gender?.trim()) {
    rows.push({ label: "Gender", value: answers.gender.trim() });
  }
  if (isFieldVisible(config.enabledFields.dateOfBirth) && answers.dateOfBirth?.trim()) {
    rows.push({ label: "Date of Birth", value: answers.dateOfBirth.trim() });
  }
  for (const q of config.customQuestions) {
    const raw = answers.custom?.[q.id];
    if (!raw?.trim()) continue;
    const value = q.type === "checkbox" ? raw.split("||").filter(Boolean).join(", ") : raw;
    rows.push({ label: q.label || "Untitled question", value });
  }
  return rows;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
      <span className="text-xs text-slate-400">{label}</span>
      <span className="text-xs font-bold text-slate-800 dark:text-white text-right">{value}</span>
    </div>
  );
}

export default function AttendeeDetailPage({
  attendee,
  onBack,
  onCheckIn,
  onRefund,
  onApproveCancellation,
  onRejectCancellation,
  onDelete,
}: {
  attendee: Attendee;
  onBack: () => void;
  onCheckIn: () => void;
  onRefund: () => void;
  onApproveCancellation?: () => void;
  onRejectCancellation?: () => void;
  onDelete: () => void;
}) {
  const awaitingAdmin = attendee.cancellationStatus === "Pending" && attendee.refundRequestStatus === "pending_admin";
  const pendingCancellation = attendee.cancellationStatus === "Pending" && !awaitingAdmin;
  const answerRows = customAnswerRows(attendee);
  return (
    <div className="space-y-6">
      <div className="glass rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={onBack}
              className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Back to Manage Attendees"
            >
              <IconArrowLeft />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white truncate">{attendee.buyerName}</h2>
                {attendee.isCreator && attendee.creatorUsername && (
                  <a
                    href={`/creators/${attendee.creatorUsername}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black bg-primary text-white hover:bg-[#0169b8] shadow-sm transition-all"
                  >
                    View Profile
                  </a>
                )}
              </div>
              <p className="text-sm text-slate-400 mt-0.5 font-mono">{attendee.bookingRef}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={onCheckIn} disabled={attendee.status !== "Confirmed" && attendee.status !== "Partially Refunded"} className="btn-ghost text-xs px-3.5 py-2 disabled:opacity-40 disabled:cursor-not-allowed">
              Check In
            </button>
            {awaitingAdmin ? (
              <span className="text-xs font-bold text-accent px-3.5 py-2">Awaiting Admin Approval</span>
            ) : pendingCancellation ? (
              <>
                <button onClick={onApproveCancellation} className="btn-crimson text-xs px-3.5 py-2 bg-[#1cac78] hover:bg-[#179163]">
                  Approve Cancellation
                </button>
                <button onClick={onRejectCancellation} className="btn-ghost text-xs px-3.5 py-2 text-amber-500 border-amber-500/30 hover:bg-amber-500/10">
                  Reject
                </button>
              </>
            ) : (
              <button onClick={onRefund} disabled={attendee.status !== "Confirmed"} className="btn-crimson text-xs px-3.5 py-2 disabled:opacity-40 disabled:cursor-not-allowed">
                Refund
              </button>
            )}
            {attendee.source === "manual" && attendee.status === "Confirmed" && <button onClick={onDelete} className="btn-ghost text-xs px-3.5 py-2 text-[#e22635] border-[#e22635]/30 hover:bg-[#e22635]/10">
              Delete
            </button>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Order</h3>
            <div className="rounded-xl border border-slate-100 dark:border-slate-800/80 px-4 py-1">
              <Row label="Booking Ref" value={attendee.bookingRef} />
              <Row label="Ticket Type" value={attendee.ticketType} />
              <Row label="Event Date & Time" value={formatEventSchedule(attendee)} />
              <Row label="Quantity" value={attendee.quantity} />
              <Row label="Checked In" value={`${attendee.checkedInCount} / ${attendee.quantity}`} />
              <Row label="Unit Price" value={attendee.unitPrice} />
              <Row label="Total" value={attendee.total} />
              {attendee.refundAmount && <Row label="Refunded" value={<span className="text-amber-500">{attendee.refundAmount}</span>} />}
              <Row label="Payment Method" value={<PaymentMethodBadge method={attendee.paymentMethod} />} />
              <Row
                label="Sale Channel"
                value={
                  <span className={attendee.source === "manual" ? "text-accent" : "text-slate-400"}>
                    {attendee.source === "manual" ? "Box Office (Manual)" : "Online Checkout"}
                  </span>
                }
              />
              <Row
                label="Discount Coupon"
                value={
                  attendee.discountCode ? (
                    <span className="font-mono">
                      {attendee.discountCode}
                      {attendee.discountAmount && <span className="text-[#1cac78] font-sans ml-1.5">(&minus;{attendee.discountAmount})</span>}
                    </span>
                  ) : (
                    <span className="text-slate-400">None</span>
                  )
                }
              />
              <Row
                label="Ticket Protection"
                value={
                  <span className={attendee.ticketProtection ? "text-[#1cac78]" : "text-slate-400"}>
                    {attendee.ticketProtection ? "Yes" : "No"}
                  </span>
                }
              />
              {attendee.cancellationStatus && (
                <Row
                  label="Cancellation Request"
                  value={
                    <span className={attendee.cancellationStatus === "Pending" ? (awaitingAdmin ? "text-accent" : "text-amber-500") : "text-slate-400"}>
                      {attendee.cancellationRequestedQty} ticket(s) via {attendee.cancellationRefundMethod} — amount pending admin&rsquo;s final approval ·{" "}
                      {attendee.cancellationStatus === "Pending" ? (awaitingAdmin ? "Awaiting Admin Approval" : "Pending") : "Declined"}
                    </span>
                  }
                />
              )}
              <Row
                label="Status"
                value={
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      attendee.status === "Confirmed"
                        ? "bg-[#1cac78]/10 text-[#1cac78]"
                        : attendee.status === "Partially Refunded"
                        ? "bg-amber-500/10 text-amber-500"
                        : "bg-[#e22635]/10 text-[#e22635]"
                    }`}
                  >
                    {attendee.status}
                  </span>
                }
              />
              <Row label="Order Date" value={attendee.date} />
            </div>
          </div>

          <div>
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Customer</h3>
            <div className="rounded-xl border border-slate-100 dark:border-slate-800/80 px-4 py-1">
              <Row label="Name" value={attendee.buyerName} />
              <Row label="Email" value={attendee.buyerEmail} />
              <Row label="Phone" value={attendee.buyerPhone || "—"} />
              <Row
                label="Is Creator"
                value={
                  <span className={attendee.isCreator ? "text-accent" : "text-slate-400"}>
                    {attendee.isCreator ? "Yes" : "No"}
                  </span>
                }
              />
            </div>

            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5 mt-5">Custom Questions</h3>
            {answerRows.length > 0 ? (
              <div className="rounded-xl border border-slate-100 dark:border-slate-800/80 px-4 py-1">
                {answerRows.map((row) => (
                  <Row key={row.label} label={row.label} value={row.value} />
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 px-4 py-4 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center shrink-0">
                  <IconHelpCircle />
                </div>
                <p className="text-[11px] text-slate-400 leading-snug">
                  No custom questions were configured for this ticket type. Once you add custom questions to a ticket type, the attendee&rsquo;s answers will show here.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
