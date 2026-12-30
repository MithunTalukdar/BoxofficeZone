"use client";

import { useEffect, useState } from "react";

type IdData = { image: string; filename: string | null; status: string | null; note: string | null };

export type StudentIdReviewResult = { studentIdStatus: string; submissionStatus: string; statusNote: string };

// A student submission's institute ID card. The organizer can accept it or reject the submission because of
// it; admins get the same view without the review buttons.
export default function StudentIdModal({
  submissionId,
  title,
  role,
  canReview,
  onClose,
  onReviewed,
}: {
  submissionId: string;
  title: string;
  role: "organizer" | "admin";
  canReview: boolean;
  onClose: () => void;
  onReviewed?: (result: StudentIdReviewResult) => void;
}) {
  const [data, setData] = useState<IdData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const url = `/api/v1/${role}/submissions/${submissionId}/student-id`;

  useEffect(() => {
    let cancelled = false;
    fetch(url)
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok) setLoadError(json?.error?.message ?? "Couldn't load the student ID.");
        else setData(json.data);
      })
      .catch(() => { if (!cancelled) setLoadError("Couldn't load the student ID."); });
    return () => { cancelled = true; };
  }, [url]);

  const review = async (action: "accept" | "reject") => {
    setBusy(true);
    setActionError("");
    try {
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action === "reject" ? { action, note } : { action }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setActionError(json?.error?.message ?? "Something went wrong.");
        return;
      }
      setData((prev) => (prev ? { ...prev, status: json.data.studentIdStatus, note: action === "reject" ? note : prev.note } : prev));
      setRejecting(false);
      onReviewed?.(json.data);
    } finally {
      setBusy(false);
    }
  };

  const badge =
    data?.status === "accepted"
      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
      : data?.status === "rejected"
        ? "bg-red-500/10 text-red-600 dark:text-red-400"
        : "bg-amber-400/10 text-amber-600 dark:text-amber-400";

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-widest text-violet-600 dark:text-violet-400">Student ID</p>
            <h2 className="text-base font-black text-slate-900 dark:text-white truncate">{title}</h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {loadError ? (
          <p className="text-sm text-red-500">{loadError}</p>
        ) : !data ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : (
          <>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-[11px] font-black px-2 py-0.5 rounded-full capitalize ${badge}`}>{data.status ?? "pending"}</span>
              {data.filename && <span className="text-xs text-slate-400 truncate">{data.filename}</span>}
              <a href={data.image} download={data.filename || "student-id"} className="ml-auto text-xs font-bold text-accent hover:underline">Download</a>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={data.image} alt="Institute ID card" className="w-full max-h-[55vh] object-contain rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900" />
            {data.status === "rejected" && data.note && (
              <p className="text-xs text-red-600 dark:text-red-400"><span className="font-bold">Rejected:</span> {data.note}</p>
            )}

            {canReview && data.status !== "rejected" && (
              <div className="space-y-3 pt-1">
                {rejecting ? (
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide">Reason (sent to the creator)</label>
                    <textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      rows={3}
                      placeholder="e.g. The ID image is unreadable or doesn't match a student of an institute."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-red-400"
                    />
                    <p className="text-[11px] text-slate-400">Rejecting disqualifies this submission and notifies the creator.</p>
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => { setRejecting(false); setActionError(""); }} className="px-4 py-2 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">Cancel</button>
                      <button onClick={() => review("reject")} disabled={busy || note.trim().length < 3} className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50">
                        {busy ? "Rejecting…" : "Reject Submission"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-end gap-2">
                    <button onClick={() => setRejecting(true)} disabled={busy} className="px-4 py-2 rounded-lg text-xs font-bold text-red-600 dark:text-red-400 border border-red-300/50 dark:border-red-900/50 hover:bg-red-500/5">Reject Submission</button>
                    {data.status !== "accepted" && (
                      <button onClick={() => review("accept")} disabled={busy} className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50">
                        {busy ? "Saving…" : "Accept ID"}
                      </button>
                    )}
                  </div>
                )}
                {actionError && <p className="text-xs text-red-500">{actionError}</p>}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
