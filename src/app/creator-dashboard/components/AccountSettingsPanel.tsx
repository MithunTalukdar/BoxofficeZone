"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Lock,
  MailCheck,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import PasswordInput from "@/components/PasswordInput";

const INPUT_CLASS =
  "mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50/90 dark:bg-slate-900/70 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all";

const DANGER_INPUT_CLASS =
  "w-full px-3.5 py-2.5 rounded-xl border border-rose-300/70 dark:border-rose-500/35 bg-rose-50/60 dark:bg-rose-950/25 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 transition-all";

const GHOST_BTN_CLASS =
  "flex-1 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-white/15 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-white/5 transition-all cursor-pointer disabled:opacity-50";

function passwordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: "", color: "" };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { score: 1, label: "Weak", color: "bg-rose-500" };
  if (score === 2) return { score: 2, label: "Fair", color: "bg-amber-500" };
  if (score === 3) return { score: 3, label: "Good", color: "bg-sky-500" };
  return { score: 4, label: "Strong", color: "bg-emerald-500" };
}

// Inline prompt for Google-signup users, who need a password before using
// features that ask them to confirm it.
function SetPasswordPrompt({ feature, onDone }: { feature: string; onDone: () => void }) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (newPassword !== confirmPassword) return setError("Passwords do not match.");
    if (newPassword.length < 8) return setError("Password must be at least 8 characters.");
    setLoading(true);
    try {
      const res = await fetch("/api/v1/account/set-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        throw new Error(json?.error?.message ?? "Failed to set password.");
      }
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to set password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-amber-400/25 bg-amber-400/[0.04] p-4">
      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
        You signed up with Google, so please create a password before {feature}.
      </p>
      {error && <p role="alert" className="text-xs font-semibold text-rose-500">{error}</p>}
      <div>
        <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">New Password</label>
        <PasswordInput value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="••••••••" className={INPUT_CLASS} />
      </div>
      <div>
        <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Confirm New Password</label>
        <PasswordInput value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" className={INPUT_CLASS} />
      </div>
      <button
        type="button"
        onClick={submit}
        disabled={loading || !newPassword || !confirmPassword}
        className="w-full py-2.5 rounded-xl text-white text-xs sm:text-sm font-bold transition-all shadow-md shadow-violet-600/20 hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        style={{ background: "linear-gradient(135deg, #6d28d9 0%, #9333ea 100%)" }}
      >
        {loading ? "Saving…" : "Set Password"}
      </button>
    </div>
  );
}

export default function AccountSettingsPanel() {
  const { data: session, refetch: refetchSession } = authClient.useSession();
  const user = session?.user;

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Change password
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  // null = still loading. Google-only accounts have no credential password yet.
  const [hasPassword, setHasPassword] = useState<boolean | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    authClient.listAccounts().then(({ data }) => {
      setHasPassword(!!data?.some((a) => a.providerId === "credential"));
    }).catch(() => setHasPassword(true));
  }, [user?.id]);

  const handleUpdatePassword = async () => {
    setPasswordError(null);
    setPasswordSuccess(false);
    if ((hasPassword && !currentPassword) || !newPassword) return;
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }
    setPasswordLoading(true);
    let error: { message?: string } | null = null;
    if (hasPassword) {
      ({ error } = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: false }));
    } else {
      try {
        const res = await fetch("/api/v1/account/set-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ newPassword }),
        });
        if (!res.ok) {
          const json = await res.json().catch(() => null);
          error = { message: json?.error?.message };
        } else {
          setHasPassword(true);
        }
      } catch {
        error = { message: "Failed to set password." };
      }
    }
    setPasswordLoading(false);
    if (error) {
      setPasswordError(error.message ?? "Failed to update password.");
      return;
    }
    setPasswordSuccess(true);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  // 2FA (email-based, via Better Auth's twoFactor + email OTP plugin)
  const twoFAEnabled = !!user?.twoFactorEnabled;
  const [showTwoFASetup, setShowTwoFASetup] = useState(false);
  const [twoFAPassword, setTwoFAPassword] = useState("");
  const [twoFALoading, setTwoFALoading] = useState(false);
  const [twoFAError, setTwoFAError] = useState<string | null>(null);
  const [newBackupCodes, setNewBackupCodes] = useState<string[] | null>(null);
  const [codesCopied, setCodesCopied] = useState(false);

  const [showDisableConfirm, setShowDisableConfirm] = useState(false);
  const [disablePassword, setDisablePassword] = useState("");

  const [showRegenBackupCodes, setShowRegenBackupCodes] = useState(false);
  const [regenPassword, setRegenPassword] = useState("");

  const handleEnableTwoFA = async () => {
    setTwoFAError(null);
    if (!twoFAPassword.trim()) return;
    setTwoFALoading(true);
    const { data, error } = await authClient.twoFactor.enable({ password: twoFAPassword });
    setTwoFALoading(false);
    if (error) {
      setTwoFAError(error.message ?? "Failed to enable two-factor authentication.");
      return;
    }
    setNewBackupCodes(data?.backupCodes ?? null);
    setShowTwoFASetup(false);
    setTwoFAPassword("");
    await refetchSession();
  };

  const handleDisableTwoFA = async () => {
    setTwoFAError(null);
    if (!disablePassword.trim()) return;
    setTwoFALoading(true);
    const { error } = await authClient.twoFactor.disable({ password: disablePassword });
    setTwoFALoading(false);
    if (error) {
      setTwoFAError(error.message ?? "Failed to disable two-factor authentication.");
      return;
    }
    setShowDisableConfirm(false);
    setDisablePassword("");
    setNewBackupCodes(null);
    await refetchSession();
  };

  const handleRegenerateBackupCodes = async () => {
    setTwoFAError(null);
    if (!regenPassword.trim()) return;
    setTwoFALoading(true);
    const { data, error } = await authClient.twoFactor.generateBackupCodes({ password: regenPassword });
    setTwoFALoading(false);
    if (error) {
      setTwoFAError(error.message ?? "Failed to regenerate backup codes.");
      return;
    }
    setNewBackupCodes(data?.backupCodes ?? null);
    setShowRegenBackupCodes(false);
    setRegenPassword("");
  };

  const copyBackupCodes = async () => {
    if (!newBackupCodes?.length) return;
    try {
      await navigator.clipboard.writeText(newBackupCodes.join("\n"));
      setCodesCopied(true);
      setTimeout(() => setCodesCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  };

  // Recovery email
  const recoveryEmail = user?.recoveryEmail ?? null;
  const [showRecoveryEmailForm, setShowRecoveryEmailForm] = useState(false);
  const [recoveryEmailPassword, setRecoveryEmailPassword] = useState("");
  const [newRecoveryEmail, setNewRecoveryEmail] = useState("");
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);

  const handleSaveRecoveryEmail = async () => {
    setRecoveryError(null);
    if (!recoveryEmailPassword.trim() || !newRecoveryEmail.trim()) return;
    setRecoveryLoading(true);
    try {
      const res = await fetch("/api/v1/account/recovery-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: recoveryEmailPassword, recoveryEmail: newRecoveryEmail.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed to update recovery email.");
      await refetchSession();
      setShowRecoveryEmailForm(false);
      setRecoveryEmailPassword("");
      setNewRecoveryEmail("");
    } catch (err) {
      setRecoveryError(err instanceof Error ? err.message : "Failed to update recovery email.");
    } finally {
      setRecoveryLoading(false);
    }
  };

  const resetDelete = () => {
    setShowDeleteConfirm(false);
    setDeleteText("");
    setDeletePassword("");
    setDeleteError(null);
  };

  const handleDeleteAccount = async () => {
    setDeleteError(null);
    setDeleteLoading(true);
    try {
      const res = await fetch("/api/v1/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: deleteText.trim(), ...(hasPassword !== false ? { password: deletePassword } : {}) }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message ?? "We couldn't delete your account. Please try again.");
      await authClient.signOut().catch(() => {});
      window.location.href = `/account/recover?scheduled=1&until=${encodeURIComponent(json?.data?.scheduledAt ?? "")}`;
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "We couldn't delete your account. Please try again.");
      setDeleteLoading(false);
    }
  };

  // Team & Roles lives at the same section id in both dashboards.
  const openTeamAndRoles = () => window.history.pushState(null, "", "?section=role-management");

  const handleCancelRecoveryEmail = () => {
    setShowRecoveryEmailForm(false);
    setRecoveryEmailPassword("");
    setNewRecoveryEmail("");
    setRecoveryError(null);
  };

  const securityChecks = [hasPassword !== false, twoFAEnabled, !!recoveryEmail];
  const passedChecks = securityChecks.filter(Boolean).length;
  const securityTone =
    passedChecks === 3
      ? { label: "Strong Protection", dot: "bg-emerald-500", cls: "border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300" }
      : passedChecks === 2
        ? { label: "Good Protection", dot: "bg-sky-500", cls: "border-sky-500/35 bg-sky-500/10 text-sky-600 dark:text-sky-300" }
        : { label: "Review Security", dot: "bg-amber-400", cls: "border-amber-500/35 bg-amber-500/10 text-amber-600 dark:text-amber-300" };

  const strength = passwordStrength(newPassword);

  return (
    <div className="space-y-5 pb-6">
      {/* Classic-Modern Executive Hero Header */}
      <div className="glass rounded-2xl p-5 sm:p-6 border border-slate-200/70 dark:border-white/10 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, #6d28d9 0%, #d97706 55%, transparent 75%)" }}
        />
        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300 text-[10px] font-black uppercase tracking-[0.14em] mb-2">
              <ShieldCheck className="w-3 h-3" />
              Account &amp; Security Vault
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              Account Settings
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
              Manage your sign-in credentials, two-factor protection, recovery address, and workspace access in one refined place.
            </p>
          </div>

          <div className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-bold self-start sm:self-center shrink-0 ${securityTone.cls}`}>
            <span className={`w-2 h-2 rounded-full ${securityTone.dot}`} />
            <span>{securityTone.label}</span>
            <span className="opacity-70 font-mono">{passedChecks}/3</span>
          </div>
        </div>
      </div>

      {/* Classic 3-Item Security Posture Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          {
            label: "Password",
            value: hasPassword === null ? "Checking…" : hasPassword ? "Configured" : "Google only",
            ok: hasPassword === true,
            icon: <KeyRound className="w-4 h-4" />,
            accent: "text-violet-600 dark:text-violet-300 bg-violet-500/10",
          },
          {
            label: "Two-Factor Auth",
            value: twoFAEnabled ? "Enabled" : "Disabled",
            ok: twoFAEnabled,
            icon: <ShieldCheck className="w-4 h-4" />,
            accent: twoFAEnabled
              ? "text-emerald-600 dark:text-emerald-300 bg-emerald-500/10"
              : "text-amber-600 dark:text-amber-300 bg-amber-500/10",
          },
          {
            label: "Recovery Email",
            value: recoveryEmail ? "Saved" : "Not set",
            ok: !!recoveryEmail,
            icon: <MailCheck className="w-4 h-4" />,
            accent: recoveryEmail
              ? "text-sky-600 dark:text-sky-300 bg-sky-500/10"
              : "text-amber-600 dark:text-amber-300 bg-amber-500/10",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="glass rounded-2xl px-4 py-3.5 border border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-3 min-w-0"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.accent}`}>
                {item.icon}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 truncate">
                  {item.label}
                </p>
                <p className="text-sm font-black text-slate-900 dark:text-white truncate">
                  {item.value}
                </p>
              </div>
            </div>
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${item.ok ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" : "bg-slate-300 dark:bg-slate-600"}`}
              aria-hidden="true"
            />
          </div>
        ))}
      </div>

      {/* Main 2-Column Classic-Modern Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* LEFT COLUMN — Credentials & Recovery */}
        <div className="space-y-5">
          {/* Change / Set Password */}
          <section className="glass rounded-2xl border border-slate-200/70 dark:border-white/10 p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0 border border-violet-500/20">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900 dark:text-white">
                    {hasPassword === false ? "Set Password" : "Change Password"}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Use at least 8 characters with mixed letters and numbers.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3.5">
              {hasPassword === false && (
                <p className="text-xs leading-relaxed text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3.5 py-2.5">
                  You signed up with Google, so you don&apos;t have a password yet. Set one to also sign in with your email.
                </p>
              )}
              {hasPassword !== false && (
                <div>
                  <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Current Password
                  </label>
                  <PasswordInput
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className={INPUT_CLASS}
                  />
                </div>
              )}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    New Password
                  </label>
                  {strength.label && (
                    <span className="text-[10px] font-black text-slate-500 dark:text-slate-300">
                      {strength.label}
                    </span>
                  )}
                </div>
                <PasswordInput
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className={INPUT_CLASS}
                />
                {newPassword && (
                  <div className="grid grid-cols-4 gap-1 mt-2" aria-hidden="true">
                    {[1, 2, 3, 4].map((step) => (
                      <span
                        key={step}
                        className={`h-1 rounded-full transition-all ${step <= strength.score ? strength.color : "bg-slate-200 dark:bg-slate-700"}`}
                      />
                    ))}
                  </div>
                )}
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Confirm New Password
                </label>
                <PasswordInput
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className={INPUT_CLASS}
                />
              </div>
              {passwordError && (
                <p role="alert" className="text-xs font-semibold text-rose-500 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  {passwordError}
                </p>
              )}
              {passwordSuccess && (
                <p role="status" className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  {hasPassword === false ? "Password saved successfully." : "Password updated successfully."}
                </p>
              )}
              <button
                type="button"
                onClick={handleUpdatePassword}
                disabled={passwordLoading || (hasPassword !== false && !currentPassword) || !newPassword || !confirmPassword}
                className="w-full py-2.5 rounded-xl text-white text-sm font-bold shadow-lg shadow-violet-600/20 hover:brightness-110 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                style={{ background: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)" }}
              >
                {passwordLoading ? "Saving…" : hasPassword === false ? "Set Password" : "Update Password"}
              </button>
            </div>
          </section>

          {/* Recovery Email */}
          <section className="glass rounded-2xl border border-slate-200/70 dark:border-white/10 p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0 border border-amber-500/20">
                  <MailCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900 dark:text-white">Recovery Email</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Backup inbox to regain account access if needed.
                  </p>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 border ${
                  recoveryEmail
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/25"
                    : "bg-slate-500/10 text-slate-500 dark:text-slate-400 border-slate-500/20"
                }`}
              >
                {recoveryEmail ? "Saved" : "Not Set"}
              </span>
            </div>

            {hasPassword === false ? (
              <SetPasswordPrompt feature="adding a recovery email" onDone={() => setHasPassword(true)} />
            ) : (
              <>
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Confirm your password to add or update your recovery address — no separate email confirmation required.
                </p>

                {recoveryError && (
                  <p role="alert" className="text-xs font-semibold text-rose-500 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    {recoveryError}
                  </p>
                )}

                {!showRecoveryEmailForm ? (
                  recoveryEmail ? (
                    <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10">
                      <span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {recoveryEmail}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setNewRecoveryEmail(recoveryEmail);
                          setShowRecoveryEmailForm(true);
                        }}
                        className="text-xs font-bold text-violet-600 dark:text-violet-300 hover:underline shrink-0 cursor-pointer"
                      >
                        Change
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowRecoveryEmailForm(true)}
                      className="w-full py-2.5 rounded-xl border border-dashed border-amber-500/40 bg-amber-500/[0.04] text-sm font-bold text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 transition-all cursor-pointer"
                    >
                      + Add Recovery Email
                    </button>
                  )
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Password</label>
                      <PasswordInput
                        value={recoveryEmailPassword}
                        onChange={(e) => setRecoveryEmailPassword(e.target.value)}
                        placeholder="••••••••"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        Recovery Email Address
                      </label>
                      <input
                        type="email"
                        value={newRecoveryEmail}
                        onChange={(e) => setNewRecoveryEmail(e.target.value)}
                        placeholder="recovery@email.com"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={handleCancelRecoveryEmail} className={GHOST_BTN_CLASS}>
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveRecoveryEmail}
                        disabled={recoveryLoading || !recoveryEmailPassword.trim() || !newRecoveryEmail.trim()}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs sm:text-sm font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {recoveryLoading ? "Saving…" : "Save Recovery Email"}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN — 2FA & Team Access */}
        <div className="space-y-5">
          {/* Two-Factor Authentication */}
          <section className="glass rounded-2xl border border-slate-200/70 dark:border-white/10 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-white/10">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${twoFAEnabled ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 border-emerald-500/25" : "bg-slate-500/10 text-slate-500 dark:text-slate-300 border-slate-500/20"}`}>
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-black text-slate-900 dark:text-white truncate">
                    Two-Factor Authentication
                  </h2>
                  <p className={`text-[10px] font-black uppercase tracking-wider mt-0.5 ${twoFAEnabled ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"}`}>
                    {twoFAEnabled ? "Enabled · Email OTP" : "Disabled"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={twoFAEnabled}
                aria-label="Toggle two-factor authentication"
                disabled={hasPassword === false}
                onClick={() => {
                  setTwoFAError(null);
                  if (twoFAEnabled) {
                    setShowDisableConfirm((v) => !v);
                  } else {
                    setShowTwoFASetup((v) => !v);
                  }
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none disabled:opacity-50 ${twoFAEnabled ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"}`}
              >
                <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${twoFAEnabled ? "translate-x-5" : "translate-x-0"}`} />
              </button>
            </div>

            {hasPassword === false ? (
              <SetPasswordPrompt feature="turning on two-factor authentication" onDone={() => setHasPassword(true)} />
            ) : (
              <>
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Add an extra verification step at sign-in by requiring a one-time security code sent directly to your email.
                </p>

                {twoFAError && (
                  <p role="alert" className="text-xs font-semibold text-rose-500 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    {twoFAError}
                  </p>
                )}

                {!twoFAEnabled && !showTwoFASetup && (
                  <button
                    type="button"
                    onClick={() => setShowTwoFASetup(true)}
                    className="w-full py-2.5 rounded-xl border border-dashed border-emerald-500/40 bg-emerald-500/[0.04] text-sm font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 transition-all cursor-pointer"
                  >
                    + Set Up Two-Factor Authentication
                  </button>
                )}

                {!twoFAEnabled && showTwoFASetup && (
                  <div className="space-y-3 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.04] p-4">
                    <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                      Confirm your password to enable email-based two-factor authentication and generate one-time backup codes.
                    </p>
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Password</label>
                      <PasswordInput
                        value={twoFAPassword}
                        onChange={(e) => setTwoFAPassword(e.target.value)}
                        placeholder="••••••••"
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowTwoFASetup(false);
                          setTwoFAPassword("");
                        }}
                        className={GHOST_BTN_CLASS}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleEnableTwoFA}
                        disabled={twoFALoading || !twoFAPassword.trim()}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {twoFALoading ? "Enabling…" : "Enable 2FA"}
                      </button>
                    </div>
                  </div>
                )}

                {twoFAEnabled && !showDisableConfirm && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        Your account is protected with email verification codes.
                      </p>
                    </div>

                    {newBackupCodes ? (
                      <div className="p-4 rounded-xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200 dark:border-white/10 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                            Save these backup codes safely — each works once if you lose email access. They won&apos;t be shown again.
                          </p>
                          <button
                            type="button"
                            onClick={copyBackupCodes}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-200 hover:border-violet-500/40 shrink-0 cursor-pointer"
                          >
                            {codesCopied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                            {codesCopied ? "Copied" : "Copy All"}
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {newBackupCodes.map((code) => (
                            <span
                              key={code}
                              className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-center"
                            >
                              {code}
                            </span>
                          ))}
                        </div>
                        <button type="button" onClick={() => setNewBackupCodes(null)} className={`w-full ${GHOST_BTN_CLASS}`}>
                          Done
                        </button>
                      </div>
                    ) : showRegenBackupCodes ? (
                      <div className="space-y-2.5">
                        <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Password</label>
                        <PasswordInput
                          value={regenPassword}
                          onChange={(e) => setRegenPassword(e.target.value)}
                          placeholder="••••••••"
                          className={INPUT_CLASS}
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setShowRegenBackupCodes(false);
                              setRegenPassword("");
                            }}
                            className={GHOST_BTN_CLASS}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleRegenerateBackupCodes}
                            disabled={twoFALoading || !regenPassword.trim()}
                            className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                          >
                            {twoFALoading ? "Generating…" : "Generate"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowRegenBackupCodes(true)}
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-white/5 transition-all cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Regenerate Backup Codes
                      </button>
                    )}
                  </div>
                )}

                {showDisableConfirm && (
                  <div className="space-y-3 rounded-xl border border-rose-500/30 bg-rose-500/[0.05] p-4">
                    <p className="text-xs font-semibold text-rose-600 dark:text-rose-300">
                      Disable two-factor authentication? Your account will be less secure.
                    </p>
                    <PasswordInput
                      value={disablePassword}
                      onChange={(e) => setDisablePassword(e.target.value)}
                      placeholder="Confirm your password"
                      className={DANGER_INPUT_CLASS}
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowDisableConfirm(false);
                          setDisablePassword("");
                        }}
                        className={GHOST_BTN_CLASS}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleDisableTwoFA}
                        disabled={twoFALoading || !disablePassword.trim()}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {twoFALoading ? "Disabling…" : "Disable 2FA"}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Team & Roles */}
          <section className="glass rounded-2xl border border-slate-200/70 dark:border-white/10 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-white/10">
              <div className="w-10 h-10 rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0 border border-violet-500/20">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">Team &amp; Roles</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Control who can manage your workspace and what they see.
                </p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Invite teammates to help run your account and assign granular permissions for each role.
            </p>
            <button
              type="button"
              onClick={openTeamAndRoles}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-violet-500/35 bg-violet-500/[0.06] text-sm font-bold text-violet-700 dark:text-violet-200 hover:bg-violet-500/15 transition-all cursor-pointer"
            >
              Manage Team &amp; Roles
              <ArrowRight className="w-4 h-4" />
            </button>
          </section>
        </div>
      </div>

      {/* Full-Width Classic Danger Zone */}
      <section className="glass rounded-2xl border border-rose-500/25 bg-rose-500/[0.02] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/12 text-rose-500 flex items-center justify-center shrink-0 border border-rose-500/25">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-rose-600 dark:text-rose-400">Delete Account</h2>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 mt-0.5 max-w-2xl">
                Lock your account and hide your profile, festivals, and projects immediately. We&apos;ll email you a recovery link valid for <strong className="text-slate-700 dark:text-slate-200">7 days</strong> before permanent deletion.
              </p>
            </div>
          </div>

          {!showDeleteConfirm && (
            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setShowDeleteConfirm(true);
              }}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs sm:text-sm font-bold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 transition-all cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Delete My Account
            </button>
          )}
        </div>

        {showDeleteConfirm && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/[0.05] p-4 space-y-3">
            <p className="text-xs leading-relaxed font-semibold text-rose-600 dark:text-rose-300">
              Are you sure? Your account is locked right away and hidden from public view. After 7 days it is permanently deleted unless recovered from the email we send. Type <span className="font-mono font-black">DELETE</span> to confirm.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                type="text"
                value={deleteText}
                onChange={(e) => setDeleteText(e.target.value)}
                placeholder="Type DELETE"
                autoComplete="off"
                className={DANGER_INPUT_CLASS}
              />
              {hasPassword !== false && (
                <PasswordInput
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Your password"
                  autoComplete="current-password"
                  className={DANGER_INPUT_CLASS}
                />
              )}
            </div>
            {deleteError && (
              <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                {deleteError}
              </p>
            )}
            <div className="flex flex-wrap gap-2 justify-end">
              <button type="button" onClick={resetDelete} disabled={deleteLoading} className="py-2.5 px-5 rounded-xl border border-slate-200 dark:border-white/15 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition-all cursor-pointer disabled:opacity-50">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleteLoading || deleteText.trim() !== "DELETE" || (hasPassword !== false && !deletePassword)}
                className="py-2.5 px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {deleteLoading ? "Deleting…" : "Confirm Delete"}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
