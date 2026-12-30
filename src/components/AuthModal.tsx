"use client";

import { useState, useEffect, useRef } from "react";
import { authClient } from "@/lib/auth-client";

type Mode = "login" | "signup";
type Step = "credentials" | "twoFactor" | "forgotPassword" | "confirmOrganizer";
type Role = "creator" | "organizer";

const ROLE_STORAGE_KEY = "boz-preferred-role";

// Where every sign-in / sign-up lands: the dashboard home for the chosen role
// (never a specific tab). Each dashboard bounces a wrong-role user to the other.
const dashboardPathFor = (r: "creator" | "organizer") => (r === "organizer" ? "/organizer-dashboard" : "/creator-dashboard");

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: Mode;
  /** Forces the account-type selector to this value, overriding whatever was last remembered. */
  initialRole?: Role;
  /**
   * Called when the signed-in/signed-up account doesn't have organizer access yet
   * but the user picked "Organizer" — the caller owns the actual
   * name-your-festival + role-upgrade flow (Navbar's CreateFirstFestivalModal).
   */
  onRequireOrganizerSetup?: () => void;
}

function IconX() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function IconEye({ show }: { show: boolean }) {
  return show ? (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-5 0-9-4-9-7s4-7 9-7 9 4 9 7a9.95 9.95 0 01-1.804 5.563M9.88 9.88a3 3 0 104.243 4.243M3 3l18 18" />
    </svg>
  ) : (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    </svg>
  );
}

function IconGoogle() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  );
}

function IconMail() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  );
}

function IconPhone() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
    </svg>
  );
}

function IconLock() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
    </svg>
  );
}

function IconUser() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  );
}

function IconBriefcase() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M20 7h-3V5a2 2 0 00-2-2H9a2 2 0 00-2 2v2H4a1 1 0 00-1 1v10a2 2 0 002 2h14a2 2 0 002-2V8a1 1 0 00-1-1zM9 5h6v2H9V5z" />
    </svg>
  );
}

export default function AuthModal(props: AuthModalProps) {
  if (!props.isOpen) return null;
  return <AuthForm key={`${props.initialMode}-${props.initialRole}`} {...props} />;
}

function rememberRole(role: Role) {
  try {
    window.localStorage.setItem(ROLE_STORAGE_KEY, role);
  } catch {
    // Browser storage is optional for password sign-in.
  }
}

function AuthForm({ onClose, initialMode = "login", initialRole, onRequireOrganizerSetup }: AuthModalProps) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [step, setStep] = useState<Step>("credentials");
  const [role, setRole] = useState<Role>(() => {
    if (initialRole) return initialRole;
    try {
      return window.localStorage.getItem(ROLE_STORAGE_KEY) === "organizer" ? "organizer" : "creator";
    } catch {
      return "creator";
    }
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Form Controlled States
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [rememberMe, setRememberMe] = useState(true);

  // Two-factor challenge state
  const [twoFACode, setTwoFACode] = useState("");
  const [useBackupCode, setUseBackupCode] = useState(false);

  // Forgot-password state
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  // Status States
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    const trigger = document.activeElement;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    overlayRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, []);

  function handleDialogKey(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") onClose();
    if (event.key !== "Tab") return;
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
      'a[href], button:enabled, input:enabled, select:enabled, textarea:enabled, [tabindex="0"]'
    )).filter(el => el.getClientRects().length);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey ? event.target === first || event.target === event.currentTarget : event.target === last) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setError(null);
    setSuccess(null);

    // Validation
    if (!email.trim() || !password.trim()) {
      setError("Email and password are required.");
      return;
    }

    if (mode === "signup") {
      if (!name.trim()) {
        setError("Name is required.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      if (password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }
    }

    setIsLoading(true);

    try {
      rememberRole(role);

      if (mode === "signup") {
        const { data, error } = await authClient.signUp.email({
          name,
          email,
          password,
          phone: phone || undefined,
        });

        if (error) {
          throw new Error(error.message || "Sign up failed.");
        }

        // Every account is created as a creator; if the user picked
        // Organizer, hand off to the real festival/org setup flow instead
        // of just flipping the role flag with nothing behind it.
        if (role === "organizer") {
          setIsLoading(false);
          onClose();
          onRequireOrganizerSetup?.();
          return;
        }

        setSuccess("Account created successfully!");
      } else {
        const { data, error } = await authClient.signIn.email({
          email: email.trim(),
          password,
          rememberMe,
        });

        if (error) {
          throw new Error(error.message || "Invalid email or password.");
        }

        if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) {
          setStep("twoFactor");
          setIsLoading(false);
          await authClient.twoFactor.sendOtp();
          return;
        }

        const destination = await reconcileRoleAfterAuth();
        if (!destination) return;

        setSuccess("Signed in successfully!");
        onClose();
        window.location.assign(destination);
        return;
      }

      onClose();
      window.location.assign(dashboardPathFor(role));

    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // After a successful sign-in, make the active account role match whichever
  // tab the user picked. If the account already has access to that role
  // (creator is always available; organizer once unlocked) we just switch to
  // it. If they picked Organizer on an account that's never set one up, stop
  // and ask for confirmation before handing off to the festival-setup flow.
  const reconcileRoleAfterAuth = async (): Promise<string | null> => {
    const { data: session } = await authClient.getSession({ query: { disableCookieCache: true } });
    const currentUser = session?.user as { role?: Role; hasOrganizerAccount?: boolean; isAdmin?: boolean; hasJudgeAccess?: boolean } | undefined;
    const currentRole: Role = currentUser?.role === "organizer" ? "organizer" : "creator";
    const hasOrganizerAccount = !!currentUser?.hasOrganizerAccount;

    if (currentUser?.isAdmin && !hasOrganizerAccount) return "/admin";
    if (currentUser?.hasJudgeAccess && !hasOrganizerAccount) return "/judge-dashboard";

    if (role === currentRole) return dashboardPathFor(role);

    if (role === "organizer" && !hasOrganizerAccount) {
      setIsLoading(false);
      setStep("confirmOrganizer");
      return null;
    }

    const switched = await fetch("/api/v1/account/role", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    if (!switched.ok) throw new Error("Unable to switch workspaces. Please try again.");
    return dashboardPathFor(role);
  };

  const handleConfirmOrganizerSetup = () => {
    onClose();
    onRequireOrganizerSetup?.();
  };

  const handleDeclineOrganizerSetup = () => {
    onClose();
    window.location.assign(dashboardPathFor("creator"));
  };

  const handleGoogleSignIn = async () => {
    if (isLoading) return;
    setError(null);
    setIsLoading(true);
    try {
      rememberRole(role);
      window.sessionStorage.setItem("boz-social-role", role);
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/?completeSignIn=" + role,
      });
      if (error) {
        throw new Error(error.message || "Google sign-in failed.");
      }
      // On success the browser is redirected to Google — this component
      // unmounts, so there's nothing further to do here.
    } catch (err) {
      try { window.sessionStorage.removeItem("boz-social-role"); } catch { /* Storage disabled */ }
      setError(err instanceof Error && err.message ? err.message : "An unexpected error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  const handleVerifyTwoFA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || twoFACode.trim().length === 0) return;
    setError(null);
    setIsLoading(true);

    try {
      const { error } = useBackupCode
        ? await authClient.twoFactor.verifyBackupCode({ code: twoFACode.trim() })
        : await authClient.twoFactor.verifyOtp({ code: twoFACode.trim() });

      if (error) {
        throw new Error(error.message || "Invalid code. Please try again.");
      }

      const destination = await reconcileRoleAfterAuth();
      if (!destination) return;

      setSuccess("Signed in successfully!");
      onClose();
      window.location.assign(destination);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendTwoFACode = async () => {
    setError(null);
    await authClient.twoFactor.sendOtp();
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (forgotLoading || !forgotEmail.trim()) return;
    setForgotLoading(true);
    setError(null);
    try {
      const { error: reqError } = await authClient.requestPasswordReset({
        email: forgotEmail.trim(),
        redirectTo: "/reset-password",
      });
      if (reqError) {
        throw new Error(reqError.message || "Couldn't send the reset link. Please try again.");
      }
      setForgotSent(true);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "An unexpected error occurred. Please try again.");
    } finally {
      setForgotLoading(false);
    }
  };


  const inputBase =
    "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-3 pl-10 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-red focus:ring-1 focus:ring-red/30 transition-all";

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label="BoxOfficeZone account"
      tabIndex={-1}
      onKeyDown={handleDialogKey}
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-md pointer-events-none" />

      {/* Modal */}
      <div className="auth-window relative w-full glass shadow-2xl overflow-hidden">
        {/* Top accent bar */}
        {/* <div className="h-1 w-full bg-gradient-to-r from-red via-blue-400 " /> */}

        <div className="auth-body p-5 sm:p-8 overflow-y-auto">
          {step === "twoFactor" ? (
            <>
              {/* Header */}
              <div className="flex items-start justify-between mb-5">
                <div>
                  <a href="#" className="flex items-center gap-2 mb-3">
                    <img src="/Boxofficezoneicon.png" alt="BoxOfficeZone" className="h-7 w-auto" />
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      BoxOffice<span className="text-gradient">Zone</span>
                    </span>
                  </a>
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                    Two-factor verification
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                    {useBackupCode
                      ? "Enter one of your backup codes."
                      : "Enter the code we just emailed you."}
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                  aria-label="Close"
                >
                  <IconX />
                </button>
              </div>

              {/* Alerts */}
              {error && (
                <div role="alert" className="mb-4 p-3 bg-red/10 border border-red/20 text-red dark:text-red-400 rounded-lg text-xs font-medium flex items-center gap-2 animate-fadeIn">
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-medium flex items-center gap-2 animate-fadeIn">
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{success}</span>
                </div>
              )}

              <form onSubmit={handleVerifyTwoFA}>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    <IconLock />
                  </span>
                  <input
                    id="auth-twofa-code"
                    type="text"
                    aria-label={useBackupCode ? "Backup code" : "6-digit code"}
                    placeholder={useBackupCode ? "Backup code" : "6-digit code"}
                    className={inputBase}
                    value={twoFACode}
                    onChange={(e) => setTwoFACode(useBackupCode ? e.target.value : e.target.value.replace(/\D/g, ""))}
                    maxLength={useBackupCode ? undefined : 6}
                    disabled={isLoading}
                    autoFocus
                    required
                  />
                </div>

                <div className="mt-3 flex items-center justify-between text-xs font-semibold">
                  {!useBackupCode ? (
                    <button type="button" onClick={handleResendTwoFACode} className="text-red hover:underline" disabled={isLoading}>
                      Resend code
                    </button>
                  ) : <span />}
                  <button
                    type="button"
                    onClick={() => { setUseBackupCode(v => !v); setTwoFACode(""); setError(null); }}
                    className="text-slate-500 dark:text-slate-400 hover:underline"
                    disabled={isLoading}
                  >
                    {useBackupCode ? "Use email code instead" : "Use a backup code instead"}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || !twoFACode.trim()}
                  className="btn-red w-full mt-5 py-3 text-sm font-bold rounded-lg flex items-center justify-center gap-2 disabled:opacity-55 disabled:cursor-not-allowed transition-all"
                >
                  {isLoading ? "Verifying..." : "Verify & Sign In"}
                </button>
              </form>
            </>
          ) : step === "forgotPassword" ? (
            <>
              {/* Header */}
              <div className="flex items-start justify-between mb-5">
                <div>
                  <a href="#" className="flex items-center gap-2 mb-3">
                    <img src="/Boxofficezoneicon.png" alt="BoxOfficeZone" className="h-7 w-auto" />
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      BoxOffice<span className="text-gradient">Zone</span>
                    </span>
                  </a>
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                    Reset your password
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                    {forgotSent
                      ? "Check your email for a link to set a new password."
                      : "Enter your email and we'll send you a link to reset it."}
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                  aria-label="Close"
                >
                  <IconX />
                </button>
              </div>

              {error && (
                <div role="alert" className="mb-4 p-3 bg-red/10 border border-red/20 text-red dark:text-red-400 rounded-lg text-xs font-medium flex items-center gap-2 animate-fadeIn">
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              {forgotSent ? (
                <button
                  type="button"
                  onClick={() => setStep("credentials")}
                  className="btn-red w-full py-3 text-sm font-bold rounded-lg transition-all"
                >
                  Back to Sign In
                </button>
              ) : (
                <form onSubmit={handleForgotPassword}>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                      <IconMail />
                    </span>
                    <input
                      type="email"
                      aria-label="you@example.com"
                      placeholder="you@example.com"
                      className={inputBase}
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      disabled={forgotLoading}
                      autoFocus
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={forgotLoading || !forgotEmail.trim()}
                    className="btn-red w-full mt-5 py-3 text-sm font-bold rounded-lg flex items-center justify-center gap-2 disabled:opacity-55 disabled:cursor-not-allowed transition-all"
                  >
                    {forgotLoading ? "Sending..." : "Send Reset Link"}
                  </button>

                  <button
                    type="button"
                    onClick={() => { setError(null); setStep("credentials"); }}
                    className="w-full mt-3 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:underline"
                  >
                    Back to Sign In
                  </button>
                </form>
              )}
            </>
          ) : step === "confirmOrganizer" ? (
            <>
              {/* Header */}
              <div className="flex items-start justify-between mb-5">
                <div>
                  <a href="#" className="flex items-center gap-2 mb-3">
                    <img src="/Boxofficezoneicon.png" alt="BoxOfficeZone" className="h-7 w-auto" />
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      BoxOffice<span className="text-gradient">Zone</span>
                    </span>
                  </a>
                  <h2 className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                    Set up your organizer account?
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                    This account doesn&apos;t have organizer access yet. Continue to name your first festival and unlock the organizer dashboard.
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                  aria-label="Close"
                >
                  <IconX />
                </button>
              </div>

              <button
                type="button"
                onClick={handleConfirmOrganizerSetup}
                className="btn-red w-full py-3 text-sm font-bold rounded-lg transition-all"
              >
                Continue as Organizer
              </button>
              <button
                type="button"
                onClick={handleDeclineOrganizerSetup}
                className="w-full mt-3 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:underline"
              >
                Not now, continue as Creator
              </button>
            </>
          ) : (
            <>
          {/* Header */}
          <div className="flex items-start justify-between mb-5">
            <div>
              <a href="#" className="flex items-center gap-2 mb-3">
                <img src="/Boxofficezoneicon.png" alt="BoxOfficeZone" className="h-7 w-auto" />
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  BoxOffice<span className="text-gradient">Zone</span>
                </span>
              </a>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                {mode === "login" ? "Welcome back" : "Create your account"}
              </h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                {mode === "login"
                  ? "Sign in to access your festivals and submissions."
                  : "Join thousands of creators and event organizers."}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              aria-label="Close"
            >
              <IconX />
            </button>
          </div>

          {/* Tab switcher */}
          <div className="flex bg-slate-100 dark:bg-slate-800/50 rounded-lg p-1 mb-4">
            <button
              onClick={() => {
                setMode("login");
                setError(null);
                setSuccess(null);
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${mode === "login"
                ? "bg-white dark:bg-slate-700 text-red shadow-sm"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                }`}
              disabled={isLoading}
            >
              Sign In
            </button>
            <button
              onClick={() => {
                setMode("signup");
                setError(null);
                setSuccess(null);
              }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${mode === "signup"
                ? "bg-white dark:bg-slate-700 text-red shadow-sm"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                }`}
              disabled={isLoading}
            >
              Sign Up
            </button>
          </div>

          {/* Account type selector */}
          <div className="mb-4">
            <span className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              {mode === "login" ? "Sign in as" : "I want to join as"}
            </span>
            <div className="flex bg-slate-100 dark:bg-slate-800/50 rounded-lg p-1 gap-1">
              <button
                type="button"
                onClick={() => setRole("creator")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-semibold rounded-lg transition-all ${role === "creator"
                  ? "bg-white dark:bg-slate-700 text-accent shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  }`}
                disabled={isLoading}
              >
                <IconUser /> Creator
              </button>
              <button
                type="button"
                onClick={() => setRole("organizer")}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-semibold rounded-lg transition-all ${role === "organizer"
                  ? "bg-white dark:bg-slate-700 text-accent shadow-sm"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  }`}
                disabled={isLoading}
              >
                <IconBriefcase /> Organizer
              </button>
            </div>
          </div>

          {/* Google button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:!border-primary hover:bg-slate-50/50 dark:hover:bg-slate-800 rounded-lg py-2.5 px-4 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-all duration-200 shadow-sm mb-4 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <IconGoogle />
            Continue with Google
          </button>

          {/* Divider */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
            <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-widest">or</span>
            <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
          </div>

          {/* Alerts */}
          {error && (
            <div role="alert" className="mb-4 p-3 bg-red/10 border border-red/20 text-red dark:text-red-400 rounded-lg text-xs font-medium flex items-center gap-2 animate-fadeIn">
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-medium flex items-center gap-2 animate-fadeIn">
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{success}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="space-y-3">
              {mode === "signup" && (
                <>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                      <IconUser />
                    </span>
                    <input
                      id="auth-name"
                      type="text"
                      aria-label="Full name"
                      placeholder="Full name"
                      className={inputBase}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      disabled={isLoading}
                      required={mode === "signup"}
                    />
                  </div>
                </>
              )}

              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                  <IconMail />
                </span>
                <input
                  id="auth-email"
                  type={mode === "login" ? "text" : "email"}
                  autoComplete="username"
                  aria-label={mode === "login" ? "Email address or phone number" : "Email address"}
                  placeholder={mode === "login" ? "Email address or phone number" : "Email address"}
                  className={inputBase}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  required
                />
              </div>

              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                  <IconLock />
                </span>
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  aria-label="Password"
                  placeholder="Password"
                  className={`${inputBase} pr-10`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                  aria-label="Toggle password"
                  disabled={isLoading}
                >
                  <IconEye show={showPassword} />
                </button>
              </div>

              {mode === "signup" && (
                <>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                      <IconLock />
                    </span>
                    <input
                      id="auth-confirm"
                      type={showConfirm ? "text" : "password"}
                      aria-label="Confirm password"
                      placeholder="Confirm password"
                      className={`${inputBase} pr-10`}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={isLoading}
                      required={mode === "signup"}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                      aria-label="Toggle confirm password"
                      disabled={isLoading}
                    >
                      <IconEye show={showConfirm} />
                    </button>
                  </div>

                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                      <IconPhone />
                    </span>
                    <input
                      id="auth-phone"
                      type="tel"
                      aria-label="Phone number (optional)"
                      placeholder="Phone number (optional)"
                      className={inputBase}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      disabled={isLoading}
                    />
                  </div>
                </>
              )}
            </div>

            {/* Remember me & Forgot Password */}
            <div className="mt-4 flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 dark:border-slate-700 text-red focus:ring-red bg-white dark:bg-slate-800 transition-colors cursor-pointer"
                  disabled={isLoading}
                />
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Remember me
                </span>
              </label>

              {mode === "login" && (
                <button
                  type="button"
                  onClick={() => { setForgotEmail(email); setError(null); setStep("forgotPassword"); }}
                  className="text-xs font-semibold text-red hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="btn-red w-full mt-5 py-3 text-sm font-bold rounded-lg flex items-center justify-center gap-2 disabled:opacity-55 disabled:cursor-not-allowed transition-all"
            >
              {isLoading ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Processing...</span>
                </>
              ) : (
                mode === "login" ? "Sign In" : "Create Account"
              )}
            </button>
          </form>

          {/* Footer note */}
          {mode === "signup" && (
            <p className="text-center text-xs text-slate-400 dark:text-slate-500 mt-4 leading-relaxed">
              By creating an account, you agree to our{" "}
              <a href="/terms?tab=terms-and-conditions" target="_blank" rel="noopener noreferrer" className="text-red hover:underline">Terms & Conditions</a>{" "}
              and{" "}
              <a href="/terms?tab=privacy-policy" target="_blank" rel="noopener noreferrer" className="text-red hover:underline">Privacy Policy</a>.
            </p>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
