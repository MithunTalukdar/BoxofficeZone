"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { X } from "lucide-react";

const mobile = "(max-width: 1023px)";
function subscribe(change: () => void) {
  const query = window.matchMedia(mobile);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}

export default function FilterPanel({ children, label, close }: {
  children: ReactNode;
  label: string;
  close: () => void;
}) {
  const narrow = useSyncExternalStore(subscribe, () => window.matchMedia(mobile).matches, () => false);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [narrow]);

  if (!narrow) return <section aria-label={label} className="glass rounded-lg mt-4 p-5 space-y-5">{children}</section>;

  return (
    <dialog ref={ref} className="filter-sheet" aria-label={label} onCancel={close}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      <div className="space-y-5">
        <button type="button" className="filter-dismiss" onClick={close} aria-label="Close filters">
          <X size={20} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
