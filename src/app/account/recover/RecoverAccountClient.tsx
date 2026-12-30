"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

type Status = "idle" | "working" | "done" | "error";

function formatDay(iso: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

export default function RecoverAccountClient() {
  const params = useSearchParams();
  const token = params.get("token");
  const scheduled = params.get("scheduled") === "1";
  const until = formatDay(params.get("until"));

  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  // A button (not a page load) does the recovery, so email link scanners can't trigger it by accident.
  const recover = async () => {
    if (!token) return;
    setStatus("working");
    setMessage("");
    try {
      const res = await fetch("/api/v1/account/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message ?? "We couldn't recover this account.");
      setStatus("done");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "We couldn't recover this account.");
      setStatus("error");
    }
  };

  const card = "w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-sm text-center space-y-4";

  return (
    <main className="account-page min-h-[70vh] flex items-center justify-center px-4 py-24">
      <div className={card}>
        {scheduled ? (
          <>
            <h1 className="text-xl font-black text-slate-900 dark:text-white">Your account is scheduled for deletion</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              We&apos;ve emailed you a recovery link. You can restore your account with it until <strong>{until ?? "7 days from now"}</strong>.
              Until then your profile, festivals and projects are hidden; recovering brings them all back. After that, your account and its data are permanently deleted.
            </p>
            <Link href="/" className="inline-block btn-red text-sm px-6 py-2.5">Back to home</Link>
          </>
        ) : !token ? (
          <>
            <h1 className="text-xl font-black text-slate-900 dark:text-white">Recover your account</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">Open the recovery link from the email we sent you when you asked to delete your account.</p>
            <Link href="/" className="inline-block btn-red text-sm px-6 py-2.5">Back to home</Link>
          </>
        ) : status === "done" ? (
          <>
            <h1 className="text-xl font-black text-emerald-600 dark:text-emerald-400">Your account is back</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">Your account has been recovered and nothing was lost. You can sign in again now.</p>
            <Link href="/" className="inline-block btn-red text-sm px-6 py-2.5">Go to sign in</Link>
          </>
        ) : (
          <>
            <h1 className="text-xl font-black text-slate-900 dark:text-white">Recover your account</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Your account is scheduled for permanent deletion. Recover it now to keep your account and everything in it.
            </p>
            {status === "error" && <p role="alert" className="text-sm font-semibold text-red-600">{message}</p>}
            <button
              onClick={recover}
              disabled={status === "working"}
              className="w-full btn-red text-sm px-6 py-3 disabled:opacity-60"
            >
              {status === "working" ? "Recovering…" : "Recover my account"}
            </button>
          </>
        )}
      </div>
    </main>
  );
}
