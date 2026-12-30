"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";

function IconDots() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="5" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="19" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

const MENU_WIDTH = 160;
const MENU_HEIGHT = 116;

export default function RowMenu({
  onViewDetails,
  onRefund,
  onDelete,
  refundDisabled,
  pendingCancellation,
  awaitingAdmin,
  onApproveCancellation,
  onRejectCancellation,
}: {
  onViewDetails: () => void;
  onRefund: () => void;
  onDelete?: () => void;
  refundDisabled?: boolean;
  pendingCancellation?: boolean;
  /** Organizer already approved this cancellation — it's now with admin, no action left to take here. */
  awaitingAdmin?: boolean;
  onApproveCancellation?: () => void;
  onRejectCancellation?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const openMenu = () => {
    const menuHeight = pendingCancellation ? MENU_HEIGHT + 38 : MENU_HEIGHT;
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) {
      const openUpward = rect.bottom + menuHeight > window.innerHeight && rect.top > menuHeight;
      const top = openUpward ? rect.top - menuHeight - 6 : rect.bottom + 6;
      const left = Math.min(Math.max(8, rect.right - MENU_WIDTH), window.innerWidth - MENU_WIDTH - 8);
      setCoords({ top, left });
    }
    setOpen((o) => !o);
  };

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuRef.current?.contains(target) || btnRef.current?.contains(target)) return;
      setOpen(false);
    };
    const handleDismiss = () => setOpen(false);
    document.addEventListener("mousedown", handleClick);
    window.addEventListener("scroll", handleDismiss, true);
    window.addEventListener("resize", handleDismiss);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      window.removeEventListener("scroll", handleDismiss, true);
      window.removeEventListener("resize", handleDismiss);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={openMenu}
        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        aria-label="More options"
      >
        <IconDots />
      </button>
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={menuRef}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                style={{ position: "fixed", top: coords.top, left: coords.left, width: MENU_WIDTH }}
                className="z-[90] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden p-1.5 space-y-0.5"
              >
                <button
                  type="button"
                  onClick={() => { setOpen(false); onViewDetails(); }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  View Details
                </button>
                {awaitingAdmin ? (
                  <div className="w-full text-left px-3 py-2 rounded-lg text-[11px] font-bold text-amber-500 cursor-default">
                    Awaiting Admin Approval
                  </div>
                ) : pendingCancellation ? (
                  <>
                    <button
                      type="button"
                      onClick={() => { setOpen(false); onApproveCancellation?.(); }}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs font-bold text-[#1cac78] hover:bg-[#1cac78]/10 transition-colors"
                    >
                      Approve Cancellation
                    </button>
                    <button
                      type="button"
                      onClick={() => { setOpen(false); onRejectCancellation?.(); }}
                      className="w-full text-left px-3 py-2 rounded-lg text-xs font-bold text-amber-500 hover:bg-amber-500/10 transition-colors"
                    >
                      Reject Cancellation
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={refundDisabled}
                    onClick={() => { if (refundDisabled) return; setOpen(false); onRefund(); }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-colors ${
                      refundDisabled
                        ? "text-slate-300 dark:text-slate-600 cursor-not-allowed"
                        : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    Refund
                  </button>
                )}
                {onDelete && <button
                  type="button"
                  onClick={() => { setOpen(false); onDelete(); }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-bold text-[#e22635] hover:bg-[#e22635]/10 transition-colors"
                >
                  Delete
                </button>}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
