"use client";

import { useState } from "react";
import type { Attendee } from "./types";
import { groupDateGroupsByDate, type TicketDateGroup, type VenueOption } from "@/lib/ticket-mapper";
import { hasAnyFormFields, type TicketFormConfig, type CustomAnswers } from "@/lib/ticket-form-config";
import DynamicFormFields from "@/components/tickets/DynamicFormFields";

export type TicketTypeOption = { id: string; name: string; priceValue: number; available: number; formConfig: TicketFormConfig | null };

export type AddAttendeeValues = {
  ticketTypeId: string;
  venueId: string | null;
  date: string | null;
  time: string | null;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  quantity: number;
  paymentMethod: "Cash" | "Online" | "Free";
  amount: number;
  // undefined = leave any existing answers untouched (edit mode, section
  // never opened); null = explicitly "no answers yet" (create mode default).
  customAnswers: CustomAnswers | null | undefined;
};

function IconX() {
  return (
    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
function IconSpinner() {
  return (
    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}
function IconMinus() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" d="M5 12h14" />
    </svg>
  );
}
function IconPlus() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" d="M12 5v14M5 12h14" />
    </svg>
  );
}
function IconTicket() {
  return (
    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
    </svg>
  );
}
function IconChevron({ open }: { open: boolean }) {
  return (
    <svg className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  );
}

const PAYMENT_METHODS: { id: "Cash" | "Online" | "Free"; label: string }[] = [
  { id: "Cash", label: "Cash" },
  { id: "Online", label: "Online (UPI/Card)" },
  { id: "Free", label: "Free" },
];

export default function AddAttendeeModal({
  open,
  onClose,
  ticketTypes,
  venues,
  dateGroups,
  attendee,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  ticketTypes: TicketTypeOption[];
  venues: VenueOption[];
  dateGroups: TicketDateGroup[];
  attendee?: Attendee | null;
  onSubmit: (values: AddAttendeeValues) => Promise<void>;
}) {
  const isEdit = !!attendee;
  const requiresVenueSelection = !isEdit && venues.length > 0;

  const [selectedVenueId, setSelectedVenueId] = useState<string | null>(() => venues[0]?.id ?? null);
  const [selectedDateIdx, setSelectedDateIdx] = useState(0);
  const [selectedTimeIdx, setSelectedTimeIdx] = useState(0);
  const [ticketTypeId, setTicketTypeId] = useState("");
  const [buyerName, setBuyerName] = useState(attendee?.buyerName ?? "");
  const [buyerEmail, setBuyerEmail] = useState(attendee?.buyerEmail ?? "");
  const [buyerPhone, setBuyerPhone] = useState(attendee?.buyerPhone ?? "");
  const [quantity, setQuantity] = useState(attendee?.quantity ?? 1);
  const [paymentMethod, setPaymentMethod] = useState<"Cash" | "Online" | "Free">(
    (attendee?.paymentMethod as "Cash" | "Online" | "Free") ?? "Cash",
  );
  const [amountOverride, setAmountOverride] = useState<number | null>(isEdit ? Number(attendee!.total.replace(/[^0-9.]/g, "")) : null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);

  const [answers, setAnswers] = useState<CustomAnswers>(attendee?.customAnswers ?? {});
  const [answersExpanded, setAnswersExpanded] = useState(!!attendee?.customAnswers);
  const [answersTouched, setAnswersTouched] = useState(false);

  const selectedVenue = venues.find((v) => v.id === selectedVenueId) ?? null;

  const visibleDateGroups = isEdit
    ? []
    : dateGroups.filter((dg) => {
        if (!requiresVenueSelection) return true;
        if (!selectedVenue) return false;
        return dg.venueId === null || dg.venueId === selectedVenue.id;
      });

  const dateOptions = groupDateGroupsByDate(visibleDateGroups);
  const selectedDateOption = dateOptions[selectedDateIdx];
  const timesForDate = selectedDateOption?.times ?? [];
  const selectedTimeSlot = timesForDate[selectedTimeIdx];
  const selectedDateGroup = visibleDateGroups.find((dg) => dg.key === selectedTimeSlot?.key);
  const createOptions = selectedDateGroup?.options ?? [];
  const createTicketType = createOptions.find((o) => o.id === ticketTypeId) ?? createOptions[0];
  const effectiveTicketTypeId = createTicketType?.id ?? "";

  const handleVenueChange = (venueId: string) => {
    setSelectedVenueId(venueId);
    setSelectedDateIdx(0);
    setSelectedTimeIdx(0);
    setTicketTypeId("");
  };
  const handleDateChange = (idx: number) => {
    setSelectedDateIdx(idx);
    setSelectedTimeIdx(0);
    setTicketTypeId("");
  };
  const handleTimeChange = (idx: number) => {
    setSelectedTimeIdx(idx);
    setTicketTypeId("");
  };

  // Edit mode has no ticketTypeId on the attendee record — match by name to
  // find its price for recomputing the amount if the quantity changes.
  const editTicketType = isEdit ? ticketTypes.find((t) => t.name === attendee!.ticketType) : undefined;

  const activeFormConfig = (isEdit ? editTicketType?.formConfig : createTicketType?.formConfig) ?? null;
  const showAdditionalDetails = hasAnyFormFields(activeFormConfig);

  // Prefilled from the ticket price * quantity until the organizer manually
  // overrides it (per-attendee custom pricing) — no effect needed, this is
  // just a derived render value.
  const unitPriceForCompute = isEdit
    ? editTicketType?.priceValue ?? Number(attendee!.unitPrice.replace(/[^0-9.]/g, ""))
    : createTicketType?.price ?? 0;
  const computedAmount = unitPriceForCompute * quantity;
  const amount = amountOverride ?? computedAmount;

  if (!open) return null;

  const maxQuantity = isEdit
    ? attendee!.quantity + (editTicketType?.available ?? 0)
    : createTicketType?.remaining ?? 1;
  const minQuantity = isEdit ? Math.max(1, attendee!.checkedInCount) : 1;

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail.trim());

  const valid = isEdit
    ? buyerName.trim() && emailValid && quantity >= minQuantity && amount >= 0
    : !!effectiveTicketTypeId &&
      !!selectedDateGroup &&
      (!requiresVenueSelection || !!selectedVenue) &&
      buyerName.trim() &&
      emailValid &&
      quantity >= 1 &&
      amount >= 0;

  const handleSubmit = async () => {
    if (!buyerName.trim()) {
      setError("Please enter the buyer's name.");
      return;
    }
    if (!emailValid) {
      setError("That doesn't look like a valid email address.");
      return;
    }
    if (!valid) return;
    setSubmitting(true);
    setError("");
    try {
      await onSubmit({
        ticketTypeId: isEdit ? "" : effectiveTicketTypeId,
        venueId: isEdit ? null : selectedDateGroup?.venueId ?? null,
        date: isEdit ? null : selectedDateGroup?.rawDate ?? null,
        time: isEdit ? null : selectedDateGroup?.rawTime ?? null,
        buyerName: buyerName.trim(),
        buyerEmail: buyerEmail.trim(),
        buyerPhone: buyerPhone.trim(),
        quantity,
        paymentMethod,
        amount: paymentMethod === "Free" ? 0 : amount,
        customAnswers: answersTouched ? answers : isEdit ? undefined : null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={() => !submitting && onClose()} />
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-[fadeSlide_0.25s_ease_forwards]">
        <div className="flex items-center justify-between gap-4 px-7 py-5 border-b border-slate-100 dark:border-slate-800">
          <div className="min-w-0 flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 text-accent flex items-center justify-center shrink-0">
              <IconTicket />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-black text-slate-900 dark:text-white truncate">{isEdit ? "Edit Attendee" : "Add Attendee"}</h2>
              <p className="text-xs text-slate-400 -mt-0.5">Box Office</p>
            </div>
          </div>
          <button
            onClick={() => !submitting && onClose()}
            className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <IconX />
          </button>
        </div>

        <div className="p-7 space-y-5 max-h-[75vh] overflow-y-auto">
          {isEdit ? (
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Ticket Type</label>
              <div className="w-full px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm font-bold text-slate-600 dark:text-slate-300">
                {attendee!.ticketType}
                {(attendee!.venueName || attendee!.ticketDate || attendee!.ticketTime) && (
                  <div className="text-[10px] font-semibold text-slate-400 mt-1 normal-case">
                    {[attendee!.venueName, attendee!.ticketDate, attendee!.ticketTime].filter(Boolean).join(" · ")}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {requiresVenueSelection && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Venue</label>
                  <div className="flex flex-wrap gap-2">
                    {venues.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => handleVenueChange(v.id)}
                        className={`px-4 py-2.5 rounded-lg border text-left transition-all ${
                          v.id === selectedVenueId
                            ? "border-primary bg-primary/10"
                            : "border-slate-200 dark:border-slate-700 hover:border-primary/50"
                        }`}
                      >
                        <span className={`block text-sm font-bold ${v.id === selectedVenueId ? "text-accent" : "text-slate-700 dark:text-slate-300"}`}>
                          {v.name}
                        </span>
                        {v.address && <span className="block text-xs font-medium text-slate-400 mt-0.5">{v.address}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(!requiresVenueSelection || selectedVenue) && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Date</label>
                  {dateOptions.length === 0 ? (
                    <p className="text-xs text-slate-400 py-2">No dates available{selectedVenue ? " for this venue" : ""}.</p>
                  ) : (
                    <div className="flex gap-2 overflow-x-auto py-1 -my-1" style={{ scrollbarWidth: "none" }}>
                      {dateOptions.map((d, i) => (
                        <button
                          key={d.rawDate ?? d.date}
                          type="button"
                          onClick={() => handleDateChange(i)}
                          className={`shrink-0 flex flex-col items-center gap-0.5 px-4 py-2.5 rounded-lg border text-center transition-all ${
                            i === selectedDateIdx
                              ? "border-primary bg-primary/10"
                              : "border-slate-200 dark:border-slate-700 hover:border-primary/50"
                          }`}
                        >
                          {d.title && (
                            <span className={`text-[9px] font-black uppercase tracking-wider ${i === selectedDateIdx ? "text-accent" : "text-slate-400 dark:text-slate-500"}`}>{d.title}</span>
                          )}
                          <span className={`text-sm font-black ${i === selectedDateIdx ? "text-accent" : "text-slate-800 dark:text-white"}`}>{d.date}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {selectedDateOption && (!requiresVenueSelection || selectedVenue) && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Time</label>
                  {timesForDate.length === 0 ? (
                    <p className="text-xs text-slate-400 py-2">No times available for this date.</p>
                  ) : (
                    <div className="flex gap-2 overflow-x-auto py-1 -my-1" style={{ scrollbarWidth: "none" }}>
                      {timesForDate.map((t, i) => (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() => handleTimeChange(i)}
                          className={`shrink-0 px-4 py-2.5 rounded-lg border text-center transition-all ${
                            i === selectedTimeIdx
                              ? "border-primary bg-primary/10"
                              : "border-slate-200 dark:border-slate-700 hover:border-primary/50"
                          }`}
                        >
                          <span className={`text-sm font-black ${i === selectedTimeIdx ? "text-accent" : "text-slate-800 dark:text-white"}`}>{t.time || "TBD"}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Ticket Type</label>
                <select
                  value={effectiveTicketTypeId}
                  onChange={(e) => setTicketTypeId(e.target.value)}
                  disabled={!selectedDateGroup}
                  className="w-full px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold text-slate-800 dark:text-white focus:outline-none focus:border-primary disabled:opacity-50"
                >
                  {createOptions.length === 0 && <option value="">No ticket types available</option>}
                  {createOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name} — ${o.price.toFixed(2)} ({o.remaining} left)
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {showAdditionalDetails && activeFormConfig && (
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
              <button
                type="button"
                onClick={() => setAnswersExpanded((v) => !v)}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 bg-slate-50/60 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors"
              >
                <span className="text-left">
                  <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">Additional Details</span>
                  <span className="block text-[11px] text-slate-400 mt-0.5">Optional — add now, or skip and fill it in later from Edit Attendee.</span>
                </span>
                <span className="text-slate-400 shrink-0"><IconChevron open={answersExpanded} /></span>
              </button>
              {answersExpanded && (
                <div className="p-4 border-t border-slate-100 dark:border-slate-800">
                  <DynamicFormFields
                    config={activeFormConfig}
                    values={answers}
                    onChange={(v) => { setAnswers(v); setAnswersTouched(true); }}
                    enforceRequired={false}
                    variant="admin"
                  />
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Buyer Name</label>
              <input
                type="text"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="Full name"
                className="w-full px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Phone (optional)</label>
              <input
                type="tel"
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                placeholder="+1 555 000 0000"
                className="w-full px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Email</label>
            <input
              type="email"
              value={buyerEmail}
              onChange={(e) => setBuyerEmail(e.target.value)}
              onBlur={() => setEmailTouched(true)}
              placeholder="name@example.com"
              className={`w-full px-4 py-3 rounded-lg border bg-white dark:bg-slate-950 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none ${
                emailTouched && !emailValid ? "border-red-400 focus:border-red-500" : "border-slate-200 dark:border-slate-700 focus:border-primary"
              }`}
            />
            {emailTouched && !emailValid ? (
              <p className="text-xs text-red-500 mt-1.5">That doesn&apos;t look like a valid email address.</p>
            ) : (
              <p className="text-xs text-slate-400 mt-1.5">A booking confirmation email will be sent to this address.</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Quantity</label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(minQuantity, q - 1))}
                disabled={quantity <= minQuantity}
                className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-primary/50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <IconMinus />
              </button>
              <span className="text-base font-black text-slate-800 dark:text-white w-16 text-center tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(maxQuantity || q, q + 1))}
                disabled={quantity >= maxQuantity}
                className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-primary/50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <IconPlus />
              </button>
              {createTicketType && !isEdit && (
                <span className="ml-auto text-xs font-bold text-slate-400">{createTicketType.remaining} available</span>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Payment Method</label>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/60 w-full">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`flex-1 px-3 py-2 rounded-md text-xs font-bold whitespace-nowrap transition-all ${
                    paymentMethod === m.id
                      ? "bg-white dark:bg-slate-900 text-accent shadow-sm"
                      : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Amount Collected</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">$</span>
              <input
                type="number"
                min={0}
                step="0.01"
                value={paymentMethod === "Free" ? 0 : amount}
                onChange={(e) => setAmountOverride(Math.max(0, Number(e.target.value)))}
                disabled={paymentMethod === "Free"}
                className="w-full pl-8 pr-4 py-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-bold text-slate-800 dark:text-white focus:outline-none focus:border-primary disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>
            <p className="text-xs text-slate-400 mt-1.5">
              {paymentMethod === "Free" ? "No charge for complimentary entries." : "Prefilled from the ticket price — edit to charge a custom amount."}
            </p>
          </div>

          {error && <p className="text-xs text-red-500 text-center">{error}</p>}
        </div>

        <div className="px-7 py-5 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || !valid}
            className="w-full inline-flex items-center justify-center gap-2 btn-red text-base py-3.5 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <IconSpinner /> Saving…
              </>
            ) : isEdit ? (
              "Save Changes"
            ) : (
              "Add Attendee"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
