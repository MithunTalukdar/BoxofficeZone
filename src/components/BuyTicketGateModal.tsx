"use client";

import { useState } from "react";
import { useUser } from "@/context/UserContext";

/**
 * Shared gate for actions that only make sense on a creator account (buying
 * tickets, submitting a project) — blocks the triggering link/button's
 * default action for an organizer-mode user and flags the matching modal
 * to open instead.
 */
function useOrganizerGuard() {
  const { user } = useUser();
  const [gateOpen, setGateOpen] = useState(false);

  /** Returns true if the action was blocked (organizer), so callers driving
   * their own handler (not just link navigation) know to skip it. */
  const guardClick = (e: React.MouseEvent): boolean => {
    if (user?.role === "organizer") {
      e.preventDefault();
      setGateOpen(true);
      return true;
    }
    return false;
  };

  return { gateOpen, setGateOpen, guardClick };
}

export function useBuyTicketGuard() {
  const { gateOpen, setGateOpen, guardClick } = useOrganizerGuard();
  return { gateOpen, setGateOpen, guardBuyClick: guardClick };
}

export function useSubmitProjectGuard() {
  const { gateOpen, setGateOpen, guardClick } = useOrganizerGuard();
  return { gateOpen, setGateOpen, guardSubmitClick: guardClick };
}

function IconAlert() {
  return (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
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

function OrganizerGateModal({
  open,
  onClose,
  title,
  message,
  ctaLabel,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  message: string;
  ctaLabel: string;
}) {
  const [switching, setSwitching] = useState(false);

  if (!open) return null;

  const handleSwitch = async () => {
    setSwitching(true);
    try {
      const res = await fetch("/api/v1/account/role", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "creator" }),
      });
      if (res.ok) {
        window.location.reload();
        return;
      }
    } catch {
      // fall through to re-enable the button below
    }
    setSwitching(false);
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-[fadeSlide_0.25s_ease_forwards]">
        <div className="px-6 pt-6 pb-2 text-center">
          <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto mb-3">
            <IconAlert />
          </div>
          <h2 className="text-base font-black text-slate-900 dark:text-white">{title}</h2>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{message}</p>
        </div>

        <div className="px-6 py-5 flex flex-col gap-2.5">
          <button
            onClick={handleSwitch}
            disabled={switching}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-black text-white shadow-md transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            style={{ background: "linear-gradient(135deg, var(--brand), #5522ad)" }}
          >
            {switching ? (<><IconSpinner /> Switching…</>) : ctaLabel}
          </button>
          <button
            onClick={onClose}
            className="w-full px-6 py-2.5 rounded-xl text-sm font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

export function BuyTicketGateModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <OrganizerGateModal
      open={open}
      onClose={onClose}
      title="Can't Buy Tickets as an Organizer"
      message="You're currently viewing BoxOfficeZone as a festival organizer, so ticket purchases are disabled on this account. Switch your account to buy a ticket."
      ctaLabel="Switch Account to Buy Ticket"
    />
  );
}

export function SubmitProjectGateModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <OrganizerGateModal
      open={open}
      onClose={onClose}
      title="Only Creators Can Submit Projects"
      message="You're currently viewing BoxOfficeZone as a festival organizer, so project submissions are disabled on this account. Switch your account to submit."
      ctaLabel="Switch Account to Submit"
    />
  );
}
