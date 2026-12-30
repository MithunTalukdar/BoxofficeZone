"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef } from "react";
import { ProjectMediaPreview } from "@/components/ProjectMediaPreview";

export default function VideoEmbedModal({
  title,
  url,
  onClose,
}: {
  title: string;
  url: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  if (typeof document === "undefined") return null;
  return createPortal(
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-3xl rounded-xl bg-slate-950 backdrop:bg-black/80 backdrop:backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-black rounded-xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-slate-900">
          <p className="text-sm font-bold text-white truncate">{title}</p>
          <button type="button" aria-label="Close preview" onClick={onClose} className="text-slate-400 hover:text-white shrink-0 p-1">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="aspect-video bg-black">
          <ProjectMediaPreview link={url} title={title} />
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
