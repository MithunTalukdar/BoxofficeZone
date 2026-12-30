"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";

// Keep focus within a mounted dialog and return it to the invoking control.
export function useDialogSurface(open: boolean, onClose: () => void, label: string) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!open || !node) return;
    const previous = document.activeElement;
    if (!node.contains(previous)) node.focus({ preventScroll: true });
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, [open]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
    }
    if (event.key !== "Tab") return;
    const stops = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
      "a[href],button,input,select,textarea,[tabindex]"
    )).filter(el => el.tabIndex >= 0 && !el.matches(":disabled") && el.getClientRects().length);
    const first = stops[0];
    const last = stops[stops.length - 1];
    if (!first || event.target === event.currentTarget || event.target === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }

  return { ref, role: "dialog", "aria-modal": true, "aria-label": label, tabIndex: -1, onKeyDown };
}
