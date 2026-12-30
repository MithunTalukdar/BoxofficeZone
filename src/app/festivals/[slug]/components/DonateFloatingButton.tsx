"use client";

import { useState } from "react";
import type { Festival } from "@/lib/data";
import DonationModal from "./DonationModal";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";

function IconCoffee() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
      <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
      <line x1="6" y1="1" x2="6" y2="4" />
      <line x1="10" y1="1" x2="10" y2="4" />
      <line x1="14" y1="1" x2="14" y2="4" />
    </svg>
  );
}

export default function DonateFloatingButton({ fest }: { fest: Festival }) {
  const [open, setOpen] = useState(false);
  const t = usePageDict(pageDictionaries).donation;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-24 right-6 z-40 flex items-center gap-2 px-4 py-3 rounded-full bg-linear-to-r from-amber-500 to-amber-600 text-slate-950 font-extrabold text-sm shadow-2xl hover:scale-105 active:scale-95 transition-all duration-300 border border-amber-400/30"
      >
        <IconCoffee />
        <span className="hidden sm:inline">{t.donate}</span>
      </button>

      <DonationModal fest={fest} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
