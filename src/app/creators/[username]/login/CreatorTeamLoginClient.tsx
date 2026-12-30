"use client";

import { useState, useEffect } from "react";
import { ListingSkeleton, PanelSkeleton } from "@/components/Skeletons";
import { useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { isSafeRelativePath } from "@/lib/post-login-redirect";
import type { AccountRole } from "@/app/api/v1/account/roles/route";

type Step = "credentials" | "twoFactor" | "forgotPassword" | "setPassword";

type Creator = { id: string; username: string; name: string | null; image: string | null };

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

const inputBase =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-3 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30 transition-all";

const errorMessage = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

const errorBox = "mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 rounded-lg text-xs font-medium";

export default function CreatorTeamLoginClient({ creator }: { creator: Creator }) {
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  // A reset-password (invite) link lands here with ?token=... appended by
  // better-auth's /api/auth/reset-password/[token] redeem redirect — that
  // means "set a new password," not "log in with an existing one" (an invited
  // team member has no password of their own yet).
  const resetToken = searchParams.get("token");

  const [checkingSession, setCheckingSession] = useState(!resetToken);
  const [step, setStep] = useState<Step>(resetToken ? "setPassword" : "credentials");
  // Signed in, but not as this creator or one of their team members.
  const [noAccess, setNoAccess] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordSet, setPasswordSet] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [twoFACode, setTwoFACode] = useState("");
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSent, setForgotSent] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Works out which creator context the just-signed-in account should act in
  // on THIS creator's team login page — as one of their active team members,
  // or as the creator themself — and activates it (the acting-context cookie)
  // before sending them to the dashboard. Anyone else is turned away rather
  // than dropped into their own unrelated dashboard.
  const enterWorkspace = async (userId: string): Promise<boolean> => {
    let roles: AccountRole[] = [];
    try {
      const json = await fetch("/api/v1/account/roles").then((r) => r.json());
      roles = Array.isArray(json?.data) ? json.data : [];
    } catch {
      // treated as "no access" below
    }

    const membership = roles.find((r) => r.type === "creator-team" && r.creatorId === creator.id);
    const body = membership && membership.type === "creator-team"
      ? { type: "creator-team", teamMemberId: membership.teamMemberId }
      : userId === creator.id
        ? { type: "creator" }
        : null;

    if (!body) return false;

    const res = await fetch("/api/v1/account/context", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) return false;

    // Hard navigation, not router.replace() — the dashboard reads the session
    // from a server-rendered `initialUser` (see src/app/layout.tsx), and a
    // soft client-side transition can arrive before that context has picked
    // up the just-created session, bouncing the user back out.
    window.location.href = isSafeRelativePath(redirectParam) ? redirectParam : "/creator-dashboard";
    return true;
  };

  const finishAuth = async () => {
    const { data } = await authClient.getSession({ query: { disableCookieCache: true } });
    if (!data?.user) throw new Error("Couldn't start your session. Please try again.");
    const entered = await enterWorkspace(data.user.id);
    if (!entered) {
      setNoAccess(true);
      setIsLoading(false);
    }
  };

  // Already signed in — skip the form and go straight into the workspace.
  // Skipped when a reset token is present: that always means "set a new
  // password first," never "you're already in."
  useEffect(() => {
    if (resetToken) return;
    let cancelled = false;
    authClient.getSession({ query: { disableCookieCache: true } }).then(async ({ data }) => {
      if (cancelled) return;
      if (data?.user) {
        const entered = await enterWorkspace(data.user.id);
        if (!entered && !cancelled) {
          setNoAccess(true);
          setCheckingSession(false);
        }
      } else {
        setCheckingSession(false);
      }
    }).catch(() => setCheckingSession(false));
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setError(null);

    if (!email.trim() || !password.trim()) { setError("Email and password are required."); return; }

    setIsLoading(true);
    try {
      const { data, error: signInError } = await authClient.signIn.email({ email, password, rememberMe: true });
      if (signInError) throw new Error(signInError.message || "Invalid email or password.");

      if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) {
        setStep("twoFactor");
        setIsLoading(false);
        await authClient.twoFactor.sendOtp();
        return;
      }
      await finishAuth();
    } catch (err: unknown) {
      setError(errorMessage(err, "An unexpected error occurred. Please try again."));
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
    } catch (err: unknown) {
      setError(errorMessage(err, "An unexpected error occurred. Please try again."));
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
    } catch (err: unknown) {
      setError(errorMessage(err, "An unexpected error occurred. Please try again."));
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
        redirectTo: `/creators/${creator.username}/login${isSafeRelativePath(redirectParam) ? `?redirect=${encodeURIComponent(redirectParam)}` : ""}`,
      });
      if (reqError) throw new Error(reqError.message || "Couldn't send the reset link. Please try again.");
      setForgotSent(true);
    } catch (err: unknown) {
      setError(errorMessage(err, "An unexpected error occurred. Please try again."));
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
    } catch (err: unknown) {
      setError(errorMessage(err, "An unexpected error occurred. Please try again."));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    await authClient.signOut().catch(() => {});
    window.location.reload();
  };

  const workspaceLabel = creator.name ? `${creator.name}'s workspace` : "Creator workspace";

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
          {/* Creator branding header */}
          <div className="flex items-center gap-3 mb-5">
            {creator.image ? (
              <img src={creator.image} alt={creator.name ?? "Creator"} className="h-10 w-10 rounded-lg object-cover shrink-0" />
            ) : (
              <div className="h-10 w-10 rounded-lg bg-primary/10 text-accent flex items-center justify-center font-black shrink-0">
                {(creator.name ?? "C").slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Team sign in</p>
              <p className="text-sm font-black text-slate-900 dark:text-white truncate">{workspaceLabel}</p>
            </div>
          </div>

          {noAccess ? (
            <>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white leading-tight mb-1">No access to this workspace</h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm mb-5">
                You&apos;re signed in, but this account isn&apos;t an active team member of {creator.name ? `${creator.name}'s` : "this"} creator workspace. Ask the account owner to invite you, or sign in with the email they invited.
              </p>
              <div className="space-y-3">
                <button type="button" onClick={handleSignOut} className="btn-red w-full py-3 text-sm font-bold rounded-lg">Sign out &amp; try another account</button>
                <a href="/creator-dashboard" className="block w-full text-center text-xs font-semibold text-slate-500 dark:text-slate-400 hover:underline">Go to my own dashboard</a>
              </div>
            </>
          ) : step === "setPassword" ? (
            <>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white leading-tight mb-1">
                {passwordSet ? "Password set" : "Set your password"}
              </h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm mb-5">
                {passwordSet ? "You're all set — sign in below with your new password." : "Choose a password to finish setting up your account."}
              </p>
              {error && <p className={errorBox}>{error}</p>}
              {passwordSet ? (
                <button type="button" onClick={() => { setStep("credentials"); setError(null); }} className="btn-red w-full py-3 text-sm font-bold rounded-lg">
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
              {error && <p className={errorBox}>{error}</p>}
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
              {error && <p className={errorBox}>{error}</p>}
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
              <h2 className="text-xl font-bold text-slate-900 dark:text-white leading-tight">Welcome back</h2>
              <p className="text-slate-500 dark:text-slate-400 text-sm mt-1 mb-5">
                Sign in with the email you were invited with to work in this creator dashboard.
              </p>

              <button type="button" onClick={handleGoogleSignIn} disabled={isLoading} className="w-full flex items-center justify-center gap-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:!border-primary rounded-lg py-2.5 px-4 text-sm font-semibold text-slate-700 dark:text-slate-200 transition-all mb-4 disabled:opacity-50">
                <IconGoogle /> Continue with Google
              </button>

              <div className="flex items-center gap-3 mb-4">
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
                <span className="text-xs font-medium text-slate-400 uppercase tracking-widest">or</span>
                <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
              </div>

              {error && <p className={errorBox}>{error}</p>}

              <form onSubmit={handleSubmit} className="space-y-3">
                <input type="email" placeholder="Email address" className={inputBase} value={email} onChange={(e) => setEmail(e.target.value)} disabled={isLoading} required />
                <div className="relative">
                  <input type={showPassword ? "text" : "password"} placeholder="Password" className={`${inputBase} pr-10`} value={password} onChange={(e) => setPassword(e.target.value)} disabled={isLoading} required />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" disabled={isLoading}>
                    <IconEye show={showPassword} />
                  </button>
                </div>

                <div className="flex justify-end">
                  <button type="button" onClick={() => { setForgotEmail(email); setError(null); setStep("forgotPassword"); }} className="text-xs font-semibold text-accent hover:underline">
                    Forgot password?
                  </button>
                </div>

                <button type="submit" disabled={isLoading} className="btn-red w-full py-3 text-sm font-bold rounded-lg disabled:opacity-55">
                  {isLoading ? "Processing…" : "Sign In"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
