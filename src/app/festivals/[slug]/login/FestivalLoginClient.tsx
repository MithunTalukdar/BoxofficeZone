"use client";

import { useState, useEffect } from "react";
import { ListingSkeleton, PanelSkeleton } from "@/components/Skeletons";
import { useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { resolvePostLoginRedirect } from "@/lib/post-login-redirect";

type Mode = "login" | "signup";
type Step = "credentials" | "twoFactor" | "forgotPassword" | "setPassword";
type Role = "creator" | "organizer";

type Festival = { id: string; slug: string; name: string; coverImage: string | null; logo: string | null };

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

// authClient.getSession()'s user object only carries the real User model
// fields (hasOrganizerAccount, hasJudgeAccess, isAdmin, ...) — it has no
// hasOrganizerTeamAccess, since that's computed on the fly from
// OrganizerTeamMember rows (see src/app/layout.tsx), not stored on User.
// Without this, a Team & Roles member landing here with no explicit
// `redirect` param (e.g. typing their own credentials in, not following an
// invite link) would fall through resolvePostLoginRedirect's other checks
// straight to /creator-dashboard.
async function resolveDestination(user: Record<string, unknown>, redirectParam: string | null): Promise<string> {
  let hasOrganizerTeamAccess = false;
  try {
    const json = await fetch("/api/v1/account/roles").then((r) => r.json());
    hasOrganizerTeamAccess = Array.isArray(json?.data) && json.data.some((r: { type?: string }) => r.type === "organizer-team");
  } catch {
    // fall through with hasOrganizerTeamAccess: false — worst case they land
    // on /creator-dashboard and can switch via /account instead of /organizer-dashboard directly.
  }
  return resolvePostLoginRedirect({ ...user, hasOrganizerTeamAccess }, redirectParam);
}

const inputBase =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-all";

export default function FestivalLoginClient({ festival }: { festival: Festival }) {
  const searchParams = useSearchParams();
  const intent = searchParams.get("intent");
  const redirectParam = searchParams.get("redirect");
  // A reset-password (invite) link lands here with ?token=... appended by
  // better-auth's /api/auth/reset-password/[token] redeem redirect — that
  // means "set a new password," not "log in with an existing one," so this
  // page needs its own set-password step rather than assuming /reset-password
  // handled it (an invited judge/team member has no password yet at all).
  const resetToken = searchParams.get("token");

  const [checkingSession, setCheckingSession] = useState(!resetToken);
  const [mode, setMode] = useState<Mode>("login");
  const [step, setStep] = useState<Step>(resetToken ? "setPassword" : "credentials");
  const [role, setRole] = useState<Role>(intent === "team" || intent === "organizer" ? "organizer" : "creator");

  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordSet, setPasswordSet] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [twoFACode, setTwoFACode] = useState("");
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSent, setForgotSent] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Already signed in — skip the form entirely and go straight to whichever
  // dashboard this login link/redirect points at. Skipped when a reset token
  // is present: that always means "set a new password first," never "you're
  // already in."
  useEffect(() => {
    if (resetToken) return;
    let cancelled = false;
    authClient.getSession({ query: { disableCookieCache: true } }).then(async ({ data }) => {
      if (cancelled) return;
      if (data?.user) {
        window.location.href = await resolveDestination(data.user, redirectParam);
      } else {
        setCheckingSession(false);
      }
    }).catch(() => setCheckingSession(false));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hard navigation, not router.replace() — the destination dashboards read
  // the session from a server-rendered `initialUser` (see src/app/layout.tsx)
  // via client context, and a soft client-side transition can arrive there
  // before that context has picked up the just-created session, bouncing the
  // user back out. A full navigation guarantees the server round-trip
  // happens first, matching how AuthModal.tsx's window.location.reload()
  // already handles this same problem for the global login modal.
  const finishAuth = async () => {
    const { data } = await authClient.getSession({ query: { disableCookieCache: true } });
    window.location.href = await resolveDestination(data?.user ?? {}, redirectParam);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setError(null);

    if (!email.trim() || !password.trim()) { setError(mode === "login" ? "Enter your email or phone number and password." : "Email and password are required."); return; }
    if (mode === "signup") {
      if (!name.trim()) { setError("Name is required."); return; }
      if (password !== confirmPassword) { setError("Passwords do not match."); return; }
      if (password.length < 6) { setError("Password must be at least 6 characters."); return; }
    }

    setIsLoading(true);
    try {
      if (mode === "signup") {
        const { error: signUpError } = await authClient.signUp.email({ name, email, password });
        if (signUpError) throw new Error(signUpError.message || "Sign up failed.");

        if (role === "organizer") {
          await fetch("/api/v1/account/role", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ role: "organizer" }),
          }).catch(() => {});
        }
        await finishAuth();
      } else {
        const { data, error: signInError } = await authClient.signIn.email({ email: email.trim(), password, rememberMe: true });
        if (signInError) throw new Error(signInError.message || "Invalid email or password.");

        if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) {
          setStep("twoFactor");
          setIsLoading(false);
          await authClient.twoFactor.sendOtp();
          return;
        }
        await finishAuth();
      }
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "An unexpected error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isLoading) return;
    setError(null);
    setIsLoading(true);
    try {
      const { error: googleError } = await authClient.signIn.social({
        provider: "google",
        callbackURL: typeof window !== "undefined" ? window.location.href : undefined,
      });
      if (googleError) throw new Error(googleError.message || "Google sign-in failed.");
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "An unexpected error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  const handleVerifyTwoFA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || !twoFACode.trim()) return;
    setError(null);
    setIsLoading(true);
    try {
      const { error: verifyError } = useBackupCode
        ? await authClient.twoFactor.verifyBackupCode({ code: twoFACode.trim() })
        : await authClient.twoFactor.verifyOtp({ code: twoFACode.trim() });
      if (verifyError) throw new Error(verifyError.message || "Invalid code. Please try again.");
      await finishAuth();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "An unexpected error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || !forgotEmail.trim()) return;
    setIsLoading(true);
    setError(null);
    try {
      const { error: reqError } = await authClient.requestPasswordReset({
        email: forgotEmail.trim(),
        redirectTo: `/festivals/${festival.slug}/login${redirectParam ? `?redirect=${encodeURIComponent(redirectParam)}` : ""}`,
      });
      if (reqError) throw new Error(reqError.message || "Couldn't send the reset link. Please try again.");
      setForgotSent(true);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || !resetToken) return;
    setError(null);
    if (newPassword.length < 8) { setError("Password must be at least 8 characters."); return; }
    if (newPassword !== confirmNewPassword) { setError("Passwords do not match."); return; }

    setIsLoading(true);
    try {
      const { error: resetError } = await authClient.resetPassword({ newPassword, token: resetToken });
      if (resetError) throw new Error(resetError.message || "Couldn't set your password. The link may have expired.");
      setPasswordSet(true);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <main className="account-page min-h-screen flex items-center justify-center bg-slate-50 dark:bg-black">
        <PanelSkeleton />
      </main>
    );
  }

  return (
    <main className="account-page min-h-screen flex items-center justify-center bg-slate-50 dark:bg-black p-4">
      <div className="w-full max-w-md glass rounded-lg shadow-2xl overflow-hidden">
        <div className="p-6 sm:p-8">
          {/* Festival branding header */}
          <div className="flex items-center gap-3 mb-5">
            {festival.logo || festival.coverImage ? (
              <img src={festival.logo ?? festival.coverImage ?? ""} alt={festival.name} className="h-10 w-10 rounded-lg object-cover shrink-0" />
            ) : (
              <div className="h-10 w-10 rounded-lg bg-primary/10 text-accent flex items-center justify-center font-black shrink-0">
                {festival.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sign in to</p>
              <p className="text-sm font-black text-slate-900 dark:text-white truncate">{festival.name}</p>
            </div>
          </div>

          {step === "setPassword" ? (
            <>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white leading-tight mb-1">
                {passwordSet ? "Password set" : "Set your password"}
              </h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm mb-5">
                {passwordSet ? "You're all set — sign in below with your new password." : "Choose a password to finish setting up your account."}
              </p>
              {error && <p className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 rounded-lg text-xs font-medium">{error}</p>}
              {passwordSet ? (
                <button type="button" onClick={() => { setStep("credentials"); setMode("login"); }} className="btn-red w-full py-3 text-sm font-bold rounded-lg">
                  Continue to Sign In
                </button>
              ) : (
                <form onSubmit={handleSetPassword} className="space-y-3">
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      placeholder="New password"
                      className={`${inputBase} pr-10`}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      disabled={isLoading}
                      autoFocus
                      required
                    />
                    <button type="button" onClick={() => setShowNewPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" disabled={isLoading}>
                      <IconEye show={showNewPassword} />
                    </button>
                  </div>
                  <input
                    type={showNewPassword ? "text" : "password"}
                    placeholder="Confirm new password"
                    className={inputBase}
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    disabled={isLoading}
                    required
                  />
                  <button type="submit" disabled={isLoading} className="btn-red w-full py-3 text-sm font-bold rounded-lg disabled:opacity-55">
                    {isLoading ? "Setting password…" : "Set Password"}
                  </button>
                </form>
              )}
            </>
          ) : step === "twoFactor" ? (
            <>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white leading-tight mb-1">Two-factor verification</h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm mb-5">{useBackupCode ? "Enter one of your backup codes." : "Enter the code we just emailed you."}</p>
              {error && <p className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 rounded-lg text-xs font-medium">{error}</p>}
              <form onSubmit={handleVerifyTwoFA} className="space-y-3">
                <input
                  type="text"
                  placeholder={useBackupCode ? "Backup code" : "6-digit code"}
                  className={inputBase}
                  value={twoFACode}
                  onChange={(e) => setTwoFACode(useBackupCode ? e.target.value : e.target.value.replace(/\D/g, ""))}
                  maxLength={useBackupCode ? undefined : 6}
                  disabled={isLoading}
                  autoFocus
                  required
                />
                <div className="flex items-center justify-between text-xs font-semibold">
                  <button type="button" onClick={() => authClient.twoFactor.sendOtp()} className="text-accent hover:underline" disabled={isLoading || useBackupCode}>Resend code</button>
                  <button type="button" onClick={() => { setUseBackupCode((v) => !v); setTwoFACode(""); }} className="text-slate-500 dark:text-slate-400 hover:underline" disabled={isLoading}>
                    {useBackupCode ? "Use email code instead" : "Use a backup code instead"}
                  </button>
                </div>
                <button type="submit" disabled={isLoading || !twoFACode.trim()} className="btn-red w-full py-3 text-sm font-bold rounded-lg disabled:opacity-55">
                  {isLoading ? "Verifying…" : "Verify & Sign In"}
                </button>
              </form>
            </>
          ) : step === "forgotPassword" ? (
            <>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white leading-tight mb-1">Reset your password</h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm mb-5">
                {forgotSent ? "Check your email for a link to set a new password." : "Enter your email and we'll send you a link to reset it."}
              </p>
              {error && <p className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 rounded-lg text-xs font-medium">{error}</p>}
              {forgotSent ? (
                <button type="button" onClick={() => setStep("credentials")} className="btn-red w-full py-3 text-sm font-bold rounded-lg">Back to Sign In</button>
              ) : (
                <form onSubmit={handleForgotPassword} className="space-y-3">
                  <input type="email" placeholder="you@example.com" className={inputBase} value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} disabled={isLoading} autoFocus required />
                  <button type="submit" disabled={isLoading || !forgotEmail.trim()} className="btn-red w-full py-3 text-sm font-bold rounded-lg disabled:opacity-55">
                    {isLoading ? "Sending…" : "Send Reset Link"}
                  </button>
                  <button type="button" onClick={() => { setError(null); setStep("credentials"); }} className="w-full text-xs font-semibold text-slate-500 dark:text-slate-400 hover:underline">Back to Sign In</button>
                </form>
              )}
            </>
          ) : (
            <>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white leading-tight">
                {mode === "login" ? "Welcome back" : "Create your account"}
              </h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm mt-1 mb-5">
                {mode === "login" ? "Sign in to access your role and submissions here." : "New here? Create a creator or organizer account to get started."}
              </p>

              <div className="flex bg-slate-100 dark:bg-slate-800/50 rounded-lg p-1 mb-4">
                <button onClick={() => { setMode("login"); setError(null); }} className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${mode === "login" ? "bg-white dark:bg-slate-700 text-accent shadow-sm" : "text-slate-500 dark:text-slate-400"}`} disabled={isLoading}>Sign In</button>
                <button onClick={() => { setMode("signup"); setError(null); }} className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${mode === "signup" ? "bg-white dark:bg-slate-700 text-accent shadow-sm" : "text-slate-500 dark:text-slate-400"}`} disabled={isLoading}>Sign Up</button>
              </div>

              {mode === "signup" && (
                <div className="mb-4">
                  <span className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">I want to join as</span>
                  <div className="flex bg-slate-100 dark:bg-slate-800/50 rounded-lg p-1 gap-1">
                    <button type="button" onClick={() => setRole("creator")} className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${role === "creator" ? "bg-white dark:bg-slate-700 text-accent shadow-sm" : "text-slate-500 dark:text-slate-400"}`} disabled={isLoading}>Creator</button>
                    <button type="button" onClick={() => setRole("organizer")} className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${role === "organizer" ? "bg-white dark:bg-slate-700 text-accent shadow-sm" : "text-slate-500 dark:text-slate-400"}`} disabled={isLoading}>Organizer</button>
                  </div>
                </div>
              )}

              <button type="button" onClick={handleGoogleSignIn} disabled={isLoading} className="w-full flex items-center justify-center gap-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:!border-primary rounded-lg py-2.5 px-4 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-all mb-4 disabled:opacity-50">
                <IconGoogle /> Continue with Google
              </button>

              <div className="flex items-center gap-3 mb-4">
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                <span className="text-xs font-medium text-slate-400 uppercase tracking-widest">or</span>
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
              </div>

              {error && <p className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 rounded-lg text-xs font-medium">{error}</p>}

              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === "signup" && (
                  <input type="text" placeholder="Full name" className={inputBase} value={name} onChange={(e) => setName(e.target.value)} disabled={isLoading} required />
                )}
                <input type={mode === "login" ? "text" : "email"} autoComplete="username" placeholder={mode === "login" ? "Email address or phone number" : "Email address"} aria-label={mode === "login" ? "Email address or phone number" : "Email address"} className={inputBase} value={email} onChange={(e) => setEmail(e.target.value)} disabled={isLoading} required />
                <div className="relative">
                  <input type={showPassword ? "text" : "password"} placeholder="Password" className={`${inputBase} pr-10`} value={password} onChange={(e) => setPassword(e.target.value)} disabled={isLoading} required />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" disabled={isLoading}>
                    <IconEye show={showPassword} />
                  </button>
                </div>
                {mode === "signup" && (
                  <div className="relative">
                    <input type={showConfirm ? "text" : "password"} placeholder="Confirm password" className={`${inputBase} pr-10`} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} disabled={isLoading} required />
                    <button type="button" onClick={() => setShowConfirm((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" disabled={isLoading}>
                      <IconEye show={showConfirm} />
                    </button>
                  </div>
                )}

                {mode === "login" && (
                  <div className="flex justify-end">
                    <button type="button" onClick={() => { setForgotEmail(email); setError(null); setStep("forgotPassword"); }} className="text-xs font-semibold text-accent hover:underline">
                      Forgot password?
                    </button>
                  </div>
                )}

                <button type="submit" disabled={isLoading} className="btn-red w-full py-3 text-sm font-bold rounded-lg disabled:opacity-55">
                  {isLoading ? "Processing…" : mode === "login" ? "Sign In" : "Create Account"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
