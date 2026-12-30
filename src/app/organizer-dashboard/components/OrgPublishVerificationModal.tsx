"use client";

import { useState } from "react";
import { LinkListInput, VERIFICATION_CONFIDENTIALITY_NOTE, isHttpLink } from "@/components/VerificationInputs";

export type OrgVerificationStatus = "unverified" | "pending" | "verified" | "rejected";

export type OrgVerificationState = {
  status: OrgVerificationStatus;
  submittedAt: string | null;
  reviewNote: string | null;
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

// Mirrors the creator dashboard's profile CreatorVerificationModal so
// publishing a festival publicly asks for the same kind of proof — an ID and
// evidence of past festival work — before it's allowed to go live. Submits to
// the real backend (POST /api/v1/organizer/verification), reviewed on the
// admin Verifications page.
export default function OrgPublishVerificationModal({
  state,
  onClose,
  onSubmitted,
  requestedVisibility,
}: {
  state: OrgVerificationState;
  onClose: () => void;
  onSubmitted: () => void;
  /** The Public / Creator Profile option the organizer clicked to get here. */
  requestedVisibility?: "public" | "creator";
}) {
  const [idProofFile, setIdProofFile] = useState<File | null>(null);
  const [contactInfo, setContactInfo] = useState("");
  const [pastWorkLinks, setPastWorkLinks] = useState<string[]>([""]);
  const [acknowledged, setAcknowledged] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const linksValid = pastWorkLinks.every((l) => !l.trim() || isHttpLink(l));
  const canSubmit = !!idProofFile && !!contactInfo.trim() && linksValid && acknowledged && !busy;

  const submit = async () => {
    if (!idProofFile) return;
    setBusy(true);
    setSubmitError("");
    try {
      const idProof = await readFileAsDataUrl(idProofFile);
      const res = await fetch("/api/v1/organizer/verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idProof,
          idProofFilename: idProofFile.name,
          contactInfo: contactInfo.trim(),
          pastWorkLinks: pastWorkLinks.map((l) => l.trim()).filter(Boolean),
          acknowledged: true,
          ...(requestedVisibility ? { requestedVisibility } : {}),
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setSubmitError(json?.error?.message || "Failed to submit. Please try again.");
        return;
      }
      setJustSubmitted(true);
      onSubmitted();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0 flex items-center justify-between">
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">Organizer Verification Details</h2>
            <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">Required to publish a festival publicly or to your Creator Profile.</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all shrink-0">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {justSubmitted && (
            <div className="text-center py-6 space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto">
                <svg className="w-7 h-7 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
              </div>
              <p className="text-sm font-black text-slate-900 dark:text-white">Submitted for Verification</p>
              <p className="text-xs text-slate-500 dark:text-slate-300 max-w-sm mx-auto">
                We&apos;ve received your documents. You will get a response within <span className="font-bold text-slate-700 dark:text-slate-100">24–48 hours</span>.
              </p>
            </div>
          )}

          {!justSubmitted && state.status === "verified" && (
            <div className="text-center py-6 space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto">
                <svg className="w-7 h-7 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
              </div>
              <p className="text-sm font-black text-slate-900 dark:text-white">You&apos;re Verified!</p>
              <p className="text-xs text-slate-500 dark:text-slate-300 max-w-sm mx-auto">Your identity and past festival work have been verified. You can now publish festivals publicly or to your Creator Profile.</p>
            </div>
          )}

          {!justSubmitted && state.status === "pending" && (
            <div className="text-center py-6 space-y-3">
              <div className="w-14 h-14 rounded-full bg-amber-400/10 flex items-center justify-center mx-auto">
                <svg className="w-7 h-7 text-amber-500 animate-pulse" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              </div>
              <p className="text-sm font-black text-slate-900 dark:text-white">Verification In Progress</p>
              <p className="text-xs text-slate-500 dark:text-slate-300 max-w-sm mx-auto">
                We&apos;ve received your documents{state.submittedAt ? ` on ${new Date(state.submittedAt).toLocaleDateString()}` : ""}. You will get a response within <span className="font-bold text-slate-700 dark:text-slate-100">24–48 hours</span>.
              </p>
            </div>
          )}

          {!justSubmitted && (state.status === "unverified" || state.status === "rejected") && (
            <div className="space-y-4">
              {state.status === "rejected" && (
                <div className="p-3 rounded-lg border border-[#e22635]/25 bg-[#e22635]/5">
                  <p className="text-xs font-bold text-[#e22635]">Your last submission was rejected</p>
                  {state.reviewNote && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{state.reviewNote}</p>}
                </div>
              )}
              <p className="text-xs text-slate-500 dark:text-slate-300 leading-relaxed">
                To keep BoxOfficeZone trustworthy for creators and audiences, we verify organizers before making festivals publicly visible. Upload the details below to submit for review.{" "}
                {VERIFICATION_CONFIDENTIALITY_NOTE}
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  ID Proof <span className="text-red-500">*</span>
                </label>
                <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 cursor-pointer hover:border-primary/50 transition-all">
                  <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                  <span className="text-xs text-slate-500 dark:text-slate-400 truncate flex-1">{idProofFile?.name || "Upload any government ID"}</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                    className="hidden"
                    onChange={(e) => setIdProofFile(e.target.files?.[0] ?? null)}
                  />
                </label>
                <p className="text-[10px] text-slate-400 mt-1">Accepted: Citizen ID, Passport, Driving License</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Contact Information for Organizer <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder="Name, phone, and email"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Past Work Attachment <span className="font-normal text-slate-400">(optional — up to 5 links can be shared)</span>
                </label>
                <LinkListInput links={pastWorkLinks} onChange={setPastWorkLinks} />
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/60 p-3 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-400 accent-primary"
                />
                <span>
                  I acknowledge that I am authorized to represent this event, all submitted details and documents are accurate, and I agree to BoxOfficeZone&apos;s{" "}
                  <a href="/terms?tab=terms-of-festivals" target="_blank" rel="noopener noreferrer" className="font-bold text-primary underline underline-offset-2">
                    Terms of Festivals
                  </a>{" "}
                  and{" "}
                  <a href="/terms?tab=privacy-policy" target="_blank" rel="noopener noreferrer" className="font-bold text-primary underline underline-offset-2">
                    Privacy Policy
                  </a>
                  . <span className="text-red-500">*</span>
                </span>
              </label>

              {submitError && <p className="text-[11px] text-[#e22635]">{submitError}</p>}
            </div>
          )}
        </div>

        {!justSubmitted && (state.status === "unverified" || state.status === "rejected") && (
          <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 flex items-center justify-end gap-3">
            <button onClick={onClose} className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">
              Cancel
            </button>
            <button
              onClick={submit}
              disabled={!canSubmit}
              className="px-6 py-2.5 rounded-lg text-sm font-bold btn-red text-white shadow-md transition-all disabled:opacity-50"
            >
              {busy ? "Submitting…" : "Submit for Verification"}
            </button>
          </div>
        )}

        {(justSubmitted || state.status === "verified" || state.status === "pending") && (
          <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 flex items-center justify-end">
            <button onClick={onClose} className="px-6 py-2.5 rounded-lg text-sm font-bold btn-red text-white shadow-md transition-all">
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
