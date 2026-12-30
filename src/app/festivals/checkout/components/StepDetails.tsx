"use client";

import { useState, useRef, useEffect } from "react";
import type { UserDetails, SelectedTicket } from "./CheckoutClient";
import { DEFAULT_FORM_CONFIG, missingRequiredAnswers, isFieldVisible, type CustomAnswers } from "@/lib/ticket-form-config";
import DynamicFormFields from "@/components/tickets/DynamicFormFields";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalCheckout";

/* ── Icons ── */
function IconUser() {
  return (
    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
  );
}
function IconMail() {
  return (
    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}
function IconPhone() {
  return (
    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.99 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4 1.27h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}
function IconShield() {
  return (
    <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <polyline points="9 12 11 14 15 10" />
    </svg>
  );
}
function IconArrowLeft() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
  );
}
function IconArrow() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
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

/* ── Email validation ── */
function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/* ── OTP Input component ── */
function OtpInput({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
}) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  const handleChange = (index: number, digit: string) => {
    const clean = digit.replace(/\D/, "").slice(-1);
    const arr = value.padEnd(6, " ").split("");
    arr[index] = clean || " ";
    const next = arr.join("").replace(/ /g, "");
    onChange(next);
    if (clean && index < 5) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !value[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    onChange(pasted);
    inputs.current[Math.min(pasted.length, 5)]?.focus();
    e.preventDefault();
  };

  return (
    <div className="flex gap-2 justify-center" onPaste={handlePaste}>
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          ref={(el) => { inputs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[i] ?? ""}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          disabled={disabled}
          id={`otp-digit-${i}`}
          className={`w-11 h-12 text-center text-lg font-bold rounded-lg border-2 bg-white dark:bg-slate-900 text-slate-900 dark:text-white transition-all duration-200 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 ${disabled
            ? "border-slate-100 dark:border-slate-800 text-slate-400"
            : value[i]
              ? "border-primary dark:border-blue-500"
              : "border-slate-200 dark:border-slate-700"
            }`}
        />
      ))}
    </div>
  );
}

/* ── Countdown timer ── */
function useCountdown(initial: number, active: boolean) {
  const [seconds, setSeconds] = useState(initial);

  if (!active && seconds !== initial) setSeconds(initial);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [active, initial]);

  return seconds;
}

export default function StepDetails({
  onContinue,
  onBack,
  initialValues,
  selectedTickets,
}: {
  onContinue: (details: UserDetails) => void;
  onBack: () => void;
  initialValues: UserDetails;
  selectedTickets: SelectedTicket[];
}) {
  const t = usePageDict(pageDictionaries);
  const [fullName, setFullName] = useState(initialValues.fullName);
  const [email, setEmail] = useState(initialValues.email);
  const [emailVerified, setEmailVerified] = useState(initialValues.emailVerified);
  const [phone, setPhone] = useState(initialValues.phone);
  const [customAnswers, setCustomAnswers] = useState<CustomAnswers>(initialValues.customAnswers ?? {});
  const [answersError, setAnswersError] = useState("");

  // The first selected ticket type's config governs the form — every
  // ticket type in a wizard save shares one config today, so in practice
  // this is the same object regardless of which line item is "first."
  const formConfig = selectedTickets[0]?.formConfig ?? DEFAULT_FORM_CONFIG;

  // OTP state
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [countdownActive, setCountdownActive] = useState(false);
  const countdown = useCountdown(60, countdownActive);

  // Errors
  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");

  const canSendOtp = isValidEmail(email) && !emailVerified;

  const handleSendOtp = async () => {
    if (!isValidEmail(email)) {
      setEmailError(t.details.emailErrorInvalid);
      return;
    }
    setSending(true);
    setOtpError("");
    setOtp("");
    try {
      const res = await fetch("/api/v1/tickets/checkout-otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setEmailError(json?.error?.message ?? t.details.sendOtpErrorGeneric);
        return;
      }
      setOtpSent(true);
      setCountdownActive(true);
    } catch {
      setEmailError(t.details.sendOtpErrorGeneric);
    } finally {
      setSending(false);
    }
  };

  const handleResend = () => {
    setOtp("");
    setOtpError("");
    setCountdownActive(false);
    handleSendOtp();
  };

  const handleVerifyOtp = async () => {
    if (otp.length < 6) {
      setOtpError(t.details.otpErrorIncomplete);
      return;
    }
    setVerifying(true);
    setOtpError("");
    try {
      const res = await fetch("/api/v1/tickets/checkout-otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setOtpError(json?.error?.message ?? t.details.otpErrorInvalid);
        return;
      }
      setEmailVerified(true);
      setOtpSent(false);
      setCountdownActive(false);
    } catch {
      setOtpError(t.details.otpErrorGeneric);
    } finally {
      setVerifying(false);
    }
  };

  const handleEmailChange = (v: string) => {
    setEmail(v);
    setEmailVerified(false);
    setOtpSent(false);
    setOtp("");
    setEmailError("");
    setOtpError("");
    setCountdownActive(false);
  };

  const canContinue =
    fullName.trim().length >= 2 && isValidEmail(email) && emailVerified && !missingRequiredAnswers(formConfig, customAnswers, phone);

  const handleContinue = () => {
    let hasError = false;
    if (fullName.trim().length < 2) {
      setNameError(t.details.fullNameError);
      hasError = true;
    }
    if (!isValidEmail(email)) {
      setEmailError(t.details.emailErrorInvalid);
      hasError = true;
    }
    if (!emailVerified) {
      setEmailError(t.details.emailErrorUnverified);
      hasError = true;
    }
    if (missingRequiredAnswers(formConfig, customAnswers, phone)) {
      setAnswersError(t.details.answersError);
      hasError = true;
    } else {
      setAnswersError("");
    }
    if (hasError) return;
    onContinue({ fullName: fullName.trim(), email, emailVerified, phone, customAnswers });
  };

  return (
    <div className="space-y-6 animate-[fadeSlide_0.4s_ease_forwards]">
      <div className="text-center">
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">
          {t.details.pageTitle}
        </h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm">
          {t.details.pageSubtitle}
        </p>
      </div>

      <div className="glass rounded-lg p-6 sm:p-8 space-y-5">
        {/* Full Name */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="input-fullname">
            {t.details.fullNameLabel} <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2">
              <IconUser />
            </span>
            <input
              id="input-fullname"
              type="text"
              placeholder={t.details.fullNamePlaceholder}
              value={fullName}
              onChange={(e) => { setFullName(e.target.value); setNameError(""); }}
              className={`w-full pl-10 pr-4 py-3 rounded-lg border bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 transition-all duration-200 text-sm ${nameError
                ? "border-red-400 focus:border-red-400 focus:ring-red-400/20"
                : "border-slate-200 dark:border-slate-700 focus:border-primary focus:ring-primary/20"
                }`}
            />
          </div>
          {nameError && <p className="text-xs text-red-500 mt-1">{nameError}</p>}
        </div>

        {/* Email */}
        <div>
          <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="input-email">
            {t.details.emailLabel} <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2">
              <IconMail />
            </span>
            <input
              id="input-email"
              type="email"
              placeholder={t.details.emailPlaceholder}
              value={email}
              onChange={(e) => handleEmailChange(e.target.value)}
              disabled={emailVerified}
              className={`w-full pl-10 pr-28 py-3 rounded-lg border bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 transition-all duration-200 text-sm disabled:opacity-70 disabled:cursor-not-allowed ${emailError
                ? "border-red-400 focus:border-red-400 focus:ring-red-400/20"
                : emailVerified
                  ? "border-emerald-400 dark:border-emerald-500"
                  : "border-slate-200 dark:border-slate-700 focus:border-primary focus:ring-primary/20"
                }`}
            />
            {/* Verify / Verified badge */}
            <div className="absolute right-2 top-1/2 -translate-y-1/2">
              {emailVerified ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-400/30">
                  <IconCheck /> {t.details.verifiedBadge}
                </span>
              ) : (
                <button
                  onClick={handleSendOtp}
                  disabled={!canSendOtp || sending || otpSent}
                  id="btn-send-otp"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 ${canSendOtp && !sending && !otpSent
                    ? "btn-red text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed"
                    }`}
                >
                  {sending ? <IconSpinner /> : null}
                  {sending ? t.details.sendingButton : otpSent ? t.details.sentButton : t.details.verifyButton}
                </button>
              )}
            </div>
          </div>
          {emailError && <p className="text-xs text-red-500 mt-1">{emailError}</p>}
        </div>

        {/* OTP Panel */}
        {otpSent && !emailVerified && (
          <div className="glass-red rounded-lg p-5 space-y-4 animate-[fadeSlide_0.3s_ease_forwards]">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center shrink-0 mt-0.5">
                <IconShield />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {t.details.otpSentTitle}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.details.otpSentBody(email)}
                </p>
              </div>
            </div>

            <OtpInput value={otp} onChange={setOtp} disabled={verifying} />

            {otpError && (
              <p className="text-xs text-red-500 text-center">{otpError}</p>
            )}

            <button
              onClick={handleVerifyOtp}
              disabled={verifying || otp.length < 6}
              id="btn-verify-otp"
              className={`w-full py-2.5 rounded-lg text-sm font-bold transition-all duration-200 flex items-center justify-center gap-2 ${!verifying && otp.length >= 6
                ? "btn-red text-white"
                : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed"
                }`}
            >
              {verifying ? (
                <>
                  <IconSpinner /> {t.details.otpVerifying}
                </>
              ) : (
                t.details.otpConfirm
              )}
            </button>

            <div className="text-center text-xs text-slate-500 dark:text-slate-400">
              {countdown > 0 ? (
                t.details.otpResendIn(countdown)
              ) : (
                <button
                  onClick={handleResend}
                  className="font-semibold text-primary hover:underline"
                >
                  {t.details.otpResend}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Verified success */}
        {emailVerified && (
          <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <div className="w-7 h-7 rounded-full bg-emerald-500 flex items-center justify-center text-white shrink-0">
              <IconCheck />
            </div>
            <div>
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">{t.details.verifiedSuccessTitle}</p>
              <p className="text-xs text-emerald-600/70 dark:text-emerald-400/70">{t.details.verifiedSuccessBody(email)}</p>
            </div>
          </div>
        )}

        {/* Phone */}
        {isFieldVisible(formConfig.enabledFields.phone) && (
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5" htmlFor="input-phone">
              Phone Number{" "}
              {formConfig.enabledFields.phone === "required" ? (
                <span className="text-red-500">*</span>
              ) : (
                <span className="text-slate-400 dark:text-slate-600 font-normal text-xs">(optional)</span>
              )}
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2">
                <IconPhone />
              </span>
              <input
                id="input-phone"
                type="tel"
                placeholder="+1 (555) 000-0000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-200 text-sm"
              />
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-600 mt-1">For SMS confirmation only. Never shared.</p>
          </div>
        )}

        <DynamicFormFields config={formConfig} values={customAnswers} onChange={setCustomAnswers} enforceRequired variant="checkout" />
        {answersError && <p className="text-xs text-red-500">{answersError}</p>}
      </div>

      {/* Privacy note */}
      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-500 bg-slate-50 dark:bg-slate-900/50 rounded-lg px-4 py-3 border border-slate-100 dark:border-slate-800">
        <IconShield />
        <span>Your information is encrypted and never shared with third parties.</span>
      </div>

      {/* Nav buttons */}
      <div className="flex items-center justify-between gap-4 pt-2">
        <button
          onClick={onBack}
          id="btn-details-back"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-200"
        >
          <IconArrowLeft /> Back
        </button>
        <button
          onClick={handleContinue}
          disabled={!canContinue}
          id="btn-details-continue"
          className={`inline-flex items-center gap-2 px-8 py-3.5 rounded-lg text-sm font-bold transition-all duration-300 ${canContinue
            ? "btn-red text-white shadow-lg shadow-primary/30 hover:shadow-primary/50 hover:scale-[1.02]"
            : "bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-600 cursor-not-allowed"
            }`}
        >
          Continue to Payment
          <IconArrow />
        </button>
      </div>
    </div>
  );
}
