"use client";

import type { TicketCoupon, TicketPayment } from "@/lib/ticket-summary";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { Festival } from "@/lib/data";
import { getCurrencySymbol } from "@/lib/currency";
import { CURRENCY_CHANGED_EVENT } from "@/lib/display-currency";
import Navbar from "@/components/Navbar";
import { useUser } from "@/context/UserContext";
import { BuyTicketGateModal } from "@/components/BuyTicketGateModal";
import type { TicketFormConfig, CustomAnswers } from "@/lib/ticket-form-config";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalCheckout";
import CheckoutHero from "./CheckoutHero";
import StepTickets from "./StepTickets";
import StepDetails from "./StepDetails";
import StepPayment from "./StepPayment";
import StepReceipt from "./StepReceipt";

export type TicketTier = {
  id: string;
  name: string;
  price: number;
  description: string;
  perks: string[];
  accent: "gold" | "blue" | "emerald" | "purple";
  // Selected date & time info (formatted, for display)
  selectedDate?: string;
  selectedDateLabel?: string;
  selectedFromTime?: string;
  selectedToTime?: string;
  selectedTimezone?: string;
  // Selected venue + raw date/time (for sending to the purchase API so the
  // order remembers exactly which slot was booked)
  selectedVenueId?: string | null;
  selectedVenueName?: string | null;
  selectedRawDate?: string | null;
  selectedRawTime?: string | null;
  formConfig?: TicketFormConfig | null;
  // BoxOfficeZone ticket fee for this option. `absorbFees` true = organizer
  // covers it (buyer pays face value); false = it's added to the buyer's
  // total at checkout. `feePct` is 0 for free tickets / Standard-tier hosts.
  absorbFees?: boolean;
  feePct?: number;
};

export type SelectedTicket = TicketTier & {
  quantity: number;
};

export type UserDetails = {
  fullName: string;
  email: string;
  emailVerified: boolean;
  phone: string;
  customAnswers?: CustomAnswers | null;
};

export type CheckoutStep = "tickets" | "details" | "payment" | "receipt";

export type CheckoutCurrency = {
  festivalCurrency: string;
  festivalSymbol: string;
  visitorCurrency: string;
  visitorSymbol: string;
  rate: number;
  // Rate for USD-priced platform charges (bundled membership upgrade) → visitor currency.
  usdRate: number;
  converted: boolean;
  displayCurrency?: string;
  displaySymbol?: string;
  displayRate?: number;
};

const DEFAULT_CURRENCY_CTX: CheckoutCurrency = {
  festivalCurrency: "USD",
  festivalSymbol: "$",
  visitorCurrency: "USD",
  visitorSymbol: "$",
  rate: 1,
  usdRate: 1,
  converted: false,
};

const STEPS: { id: CheckoutStep }[] = [
  { id: "tickets" },
  { id: "details" },
  { id: "payment" },
  { id: "receipt" },
];

const STEP_ICONS: Record<CheckoutStep, React.ReactNode> = {
  tickets: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
      <path d="M13 5v2M13 17v2M13 11v2" />
    </svg>
  ),
  details: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  payment: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
      <line x1="1" y1="10" x2="23" y2="10" />
    </svg>
  ),
  receipt: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
};

function StepIndicator({
  currentStep,
  timeLeft,
  festSlug,
}: {
  currentStep: CheckoutStep;
  timeLeft: number;
  festSlug?: string;
}) {
  const t = usePageDict(pageDictionaries);
  const currentIndex = STEPS.findIndex((s) => s.id === currentStep);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const isLowTime = timeLeft <= 60;

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Centered Glass Pill Stepper Capsule */}
        <div className="flex items-center gap-1 p-1 rounded-full bg-slate-100/90 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/15 backdrop-blur-xl overflow-x-auto no-scrollbar">
          {STEPS.map((step, index) => {
            const isCompleted = index < currentIndex;
            const isActive = index === currentIndex;

            return (
              <div key={step.id} aria-current={isActive ? "step" : undefined} className="flex items-center gap-1 shrink-0">
                <div
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all duration-300 ${isActive
                    ? "bg-linear-to-r from-[#6d28d9] via-[#7c3aed] to-[#db2777] text-white shadow-[0_6px_20px_rgba(124,58,237,0.4)]"
                    : isCompleted
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                      : "text-slate-500 dark:text-slate-400"
                    }`}
                >
                  <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-white/15 text-[10px] font-black">
                    {isCompleted ? "✓" : index + 1}
                  </span>
                  <span className="hidden sm:inline">{t.steps[step.id]}</span>
                  <span className="sm:hidden">{isActive ? t.steps[step.id] : ""}</span>
                </div>
                {index < STEPS.length - 1 && (
                  <span className="text-slate-400 dark:text-slate-600 text-[10px] px-0.5 select-none">→</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Right: Hold Timer Pill + Back to Festival */}
        <div className="flex items-center gap-2.5 ml-auto">
          {currentStep === "payment" && <div
            title={t.steps.timerNotice}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border backdrop-blur-xl text-xs font-bold transition-all ${isLowTime
              ? "bg-red-500/15 text-red-600 dark:text-red-300 border-red-500/35 animate-pulse"
              : "bg-amber-500/12 dark:bg-violet-500/15 text-amber-800 dark:text-violet-200 border-amber-500/30 dark:border-violet-400/25"
              }`}
          >
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span className="font-mono font-black">{formatTime(timeLeft)}</span>
          </div>}

          {festSlug && (
            <a
              href={`/festivals/${festSlug}`}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white/70 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/12 hover:border-violet-400/50 transition-colors"
            >
              ← {t.hero.viewFestival}
            </a>
          )}
        </div>
      </div>

      {/* Compact notice strip */}
      {currentStep === "payment" && <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
        {t.steps.timerNotice}
      </p>}
    </div>
  );
}

export default function CheckoutClient({ fest }: { fest: Festival }) {
  const router = useRouter();
  const t = usePageDict(pageDictionaries);
  const { user } = useUser();
  const [step, setStep] = useState<CheckoutStep>("tickets");
  const [selectedTickets, setSelectedTickets] = useState<SelectedTicket[]>([]);
  const [userDetails, setUserDetails] = useState<UserDetails>({
    fullName: "",
    email: "",
    emailVerified: false,
    phone: "",
    customAnswers: null,
  });
  const [appliedCoupon, setAppliedCoupon] = useState<TicketCoupon | null>(null);
  const [payment, setPayment] = useState<TicketPayment | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [reservation, setReservation] = useState<{ holdId: string; deadline: number } | null>(null);
  const [reserving, setReserving] = useState(false);
  const [reservationError, setReservationError] = useState("");
  const [verificationAttempt, setVerificationAttempt] = useState(0);
  const [ticketProtection, setTicketProtection] = useState(false);
  // Admin-configured "Protection" add-on rate (Finance → Protection Fees).
  // Defaults to the platform's built-in fallback until the fetch resolves.
  const [protectionPct, setProtectionPct] = useState(5);
  const [currencyCtx, setCurrencyCtx] = useState<CheckoutCurrency>(() => {
    const code = fest.currency ?? "USD";
    const symbol = getCurrencySymbol(code);
    return { ...DEFAULT_CURRENCY_CTX, festivalCurrency: code, festivalSymbol: symbol, visitorCurrency: code, visitorSymbol: symbol };
  });

  // Resolves once per checkout session: the festival's own currency,
  // converted (best-effort, based on the visitor's detected country) into
  // whatever currency that visitor is likely browsing from. Falls back to
  // showing/charging in the festival's own currency if detection or the live
  // exchange rate lookup fails.
  useEffect(() => {
    const festivalCurrency = fest.currency ?? "USD";
    const loadCurrency = () => {
      if (step === "payment" || step === "receipt") return;
      fetch(`/api/v1/currency/context?currency=${encodeURIComponent(festivalCurrency)}`, { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (json?.data) setCurrencyCtx(json.data);
        })
        .catch(() => {});
    };
    loadCurrency();
    window.addEventListener(CURRENCY_CHANGED_EVENT, loadCurrency);
    return () => window.removeEventListener(CURRENCY_CHANGED_EVENT, loadCurrency);
  }, [fest.currency, step]);

  // The admin-configured Ticket Protection rate, shown at the payment/receipt
  // steps — resolved once per checkout session. Falls back to the default
  // above if the fetch fails; the actual charge is always recomputed
  // server-side at purchase time regardless of what's shown here.
  useEffect(() => {
    fetch("/api/v1/public/protection-fee")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (typeof json?.data?.ticketProtectionPct === "number") setProtectionPct(json.data.ticketProtectionPct);
      })
      .catch(() => {});
  }, []);

  // Prefill contact details from the signed-in creator's profile so they don't
  // have to retype information that's already on file.
  useEffect(() => {
    if (!user || user.role !== "creator") return;

    const controller = new AbortController();
    const load = (url: string) => fetch(url, { signal: controller.signal, cache: "no-store" })
      .then(res => res.ok ? res.json() : null);
    Promise.all([load("/api/v1/creator/profile"), load("/api/auth/get-session")])
      .then(([json, session]) => {
        const account = session?.user;
        if (!account || controller.signal.aborted) return;
        const profile = json?.data?.email === account.email ? json.data : null;
        setUserDetails(prev => prev.email ? prev : {
          ...prev,
          fullName: (profile?.name || account.name || "").trim(),
          email: account.email,
          emailVerified: account.emailVerified === true,
          phone: (profile?.phone || "").trim(),
        });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [user]);

  useEffect(() => {
    if (!reservation || step !== "payment") return;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((reservation.deadline - Date.now()) / 1000));
      setTimeLeft(seconds);
      if (!seconds) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [step, reservation]);

  const handleTicketsSelect = (tickets: SelectedTicket[]) => {
    setSelectedTickets(tickets);
    if (tickets.every(ticket => !ticket.price)) { setTicketProtection(false); setAppliedCoupon(null); }
  };

  const handleTicketContinue = () => {
    setStep("details");
  };

  const selection = (buyerEmail: string) => ({
    festivalId: fest.id, buyerEmail,
    tickets: selectedTickets.map(t => ({
      ticketTypeId: t.id, quantity: t.quantity, venueId: t.selectedVenueId ?? null,
      date: t.selectedRawDate ?? null, time: t.selectedRawTime ?? null,
    })),
  });

  const handleDetailsContinue = async (details: UserDetails) => {
    if (reserving) return;
    setReserving(true);
    setReservationError("");
    setUserDetails(details);
    try {
      const response = await fetch("/api/v1/tickets/hold", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(selection(details.email)),
      });
      const { data, error } = await response.json();
      if (!response.ok) {
        if (error?.code === "VERIFY_EMAIL") {
          setUserDetails({ ...details, emailVerified: false });
          setVerificationAttempt(n => n + 1);
        }
        setReservationError(error?.message || "Please select tickets again.");
        return;
      }
      const remaining = Date.parse(data.expiresAt) - data.serverTime;
      setTimeLeft(Math.max(0, Math.ceil(remaining / 1000)));
      setReservation({ holdId: data.holdId, deadline: Date.now() + remaining });
      setStep("payment");
    } catch {
      setReservationError("Could not reserve your tickets. Please try again.");
    } finally {
      setReserving(false);
    }
  };

  const editDetails = async () => {
    if (!reservation || reserving) return;
    setReserving(true);
    try {
      const response = await fetch("/api/v1/tickets/hold", {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...selection(userDetails.email), holdId: reservation.holdId }),
      });
      if (!response.ok) throw new Error();
      setReservationError("");
      setReservation(null);
      setStep("details");
    } catch {
      setReservationError("Could not release the reservation. Please try again.");
    } finally {
      setReserving(false);
    }
  };

  const handlePaymentSuccess = (result: TicketPayment) => {
    setReservationError("");
    setPayment(result);
    setStep("receipt");
  };

  const isReceiptStep = step === "receipt";

  // Safety net for organizers who land on checkout directly (bookmark, back
  // button, etc.) rather than through a gated "Buy Tickets" link.
  if (user?.role === "organizer") {
    return (
      <div className="has-dark-hero">
        <Navbar />
        <div className="min-h-screen bg-white dark:bg-black" />
        <BuyTicketGateModal open onClose={() => router.push(`/festivals/${fest.slug ?? fest.id}`)} />
      </div>
    );
  }

  return (
    <div className={isReceiptStep ? "checkout receipt" : "checkout has-dark-hero"}>
      <Navbar />
      <div className="min-h-screen bg-white dark:bg-black relative isolate overflow-x-clip">
        {/* Background Decorative Orbs visible behind frosted glass cards */}
        <div className="fixed top-1/4 -left-16 w-110 h-110 bg-primary/20 dark:bg-primary/25 rounded-full blur-3xl pointer-events-none z-0" />
        <div className="fixed bottom-1/4 -right-16 w-110 h-110 bg-purple-500/18 dark:bg-fuchsia-500/20 rounded-full blur-3xl pointer-events-none z-0" />
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[620px] bg-blue-500/10 dark:bg-indigo-500/12 rounded-full blur-3xl pointer-events-none z-0" />
        {/* Festival Hero — visible on all steps except receipt */}
        <div className="relative z-10">
          {!isReceiptStep && <CheckoutHero fest={fest} compact={step !== "tickets"} />}
        </div>

        {/* Step Indicator */}
        {!isReceiptStep && (
          <div className="bg-white/75 dark:bg-[#070813]/80 backdrop-blur-2xl checkout-steps sticky top-19 z-30">
            <StepIndicator currentStep={step} timeLeft={timeLeft} festSlug={fest.slug ?? String(fest.id)} />
          </div>
        )}

        {/* Step Content */}
        <main data-step={step} className={`relative z-10 ${step === "tickets" ? "max-w-6xl" : "max-w-3xl"} mx-auto px-4 sm:px-6 pb-12 ${isReceiptStep ? "pt-28" : "pt-5"}`}>
          {step === "tickets" && (
            <StepTickets
              fest={fest}
              selectedTickets={selectedTickets}
              onSelect={handleTicketsSelect}
              onContinue={handleTicketContinue}
              currencyCtx={currencyCtx}
            />
          )}
          {reservationError && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800 dark:bg-red-950 dark:text-red-100">{reservationError}</p>}
          {step === "details" && (
            <fieldset disabled={reserving} aria-busy={reserving} className="min-w-0">
            <StepDetails
              key={verificationAttempt}
              onContinue={handleDetailsContinue}
              onBack={() => { setReservationError(""); setStep("tickets"); }}
              initialValues={userDetails}
              selectedTickets={selectedTickets}
            />
            </fieldset>
          )}
          {step === "payment" && reservation && selectedTickets.length > 0 && (
            <StepPayment
              holdId={reservation.holdId}
              fest={fest}
              tickets={selectedTickets}
              userDetails={userDetails}
              appliedCoupon={appliedCoupon}
              onApplyCoupon={setAppliedCoupon}
              onSuccess={handlePaymentSuccess}
              onBack={editDetails}
              ticketProtection={ticketProtection}
              onToggleProtection={setTicketProtection}
              currencyCtx={currencyCtx}
              protectionPct={protectionPct}
            />
          )}
          {step === "receipt" && payment && selectedTickets.length > 0 && (
            <StepReceipt
              fest={fest}
              tickets={selectedTickets}
              userDetails={userDetails}
              appliedCoupon={appliedCoupon}
              payment={payment}
              ticketProtection={ticketProtection}
              protectionPct={protectionPct}
            />
          )}
        </main>
      </div>

      {/* Session Expired Overlay */}
      {step === "payment" && timeLeft === 0 && (
        <>
          <style>{`
            @keyframes fadeIn {
              from { opacity: 0; }
              to { opacity: 1; }
            }
            @keyframes scaleUp {
              from { transform: scale(0.95); opacity: 0; }
              to { transform: scale(1); opacity: 1; }
            }
          `}</style>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md animate-[fadeIn_0.3s_ease_forwards]">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full mx-4 p-8 text-center shadow-2xl animate-[scaleUp_0.3s_ease_forwards]">
              <div className="w-16 h-16 bg-red-500/10 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">{t.steps.sessionExpiredTitle}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
                {t.steps.sessionExpiredBody}
              </p>
              <button
                onClick={() => router.push(fest.slug ? `/festivals/${fest.slug}` : "/")}
                className="w-full py-3 px-6 rounded-lg font-bold btn-red text-white transition-all duration-200 cursor-pointer shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98]"
              >
                {t.steps.returnToFestival}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
