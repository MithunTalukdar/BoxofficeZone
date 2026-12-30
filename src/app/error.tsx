"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { useTransition } from "react";

export default function ErrorPage({ unstable_retry }: { unstable_retry: () => void }) {
  const [pending, startTransition] = useTransition();
  return (
    <main className="account-page min-h-screen grid place-items-center p-5">
      <div className="max-w-md text-center">
        <span className="section-label">BoxOfficeZone</span>
        <h1 className="text-3xl font-bold my-4">We couldn’t load this page</h1>
        <p className="text-slate-600 mb-6">Check your connection or try again in a moment.</p>
        <button type="button" className="btn-red inline-flex gap-2 items-center px-6 py-3" disabled={pending} onClick={() => startTransition(unstable_retry)}>
          <RefreshCw size={18} className={pending ? "animate-spin" : ""} /> Try again
        </button>
        <Link className="block text-accent mt-5" href="/">Return home</Link>
      </div>
    </main>
  );
}
