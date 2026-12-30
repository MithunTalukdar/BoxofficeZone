"use client";

import { useState } from "react";
import { Sparkles, Tag, Ticket, Crown } from "lucide-react";
import OffersModal from "@/components/OffersModal";
import type { NavSection } from "./types";

export default function CreatorOffersPanel({ onNavigate }: { onNavigate?: (section: NavSection) => void }) {
  const [modalOpen, setModalOpen] = useState(true);

  return (
    <div className="space-y-6">
      <section className="cinema-card-holo glass rounded-3xl border border-slate-200/80 dark:border-violet-400/25 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-500/30 bg-fuchsia-500/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-fuchsia-700 dark:text-fuchsia-300">
            <Sparkles className="w-3.5 h-3.5" /> Exclusive Creator Deals
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">Offers &amp; Discount Codes</h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
            Discover active festival submission waivers, ticket discounts, and Pro/Premium creator membership coupons in one place.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="btn-red rounded-xl px-5 py-2.5 text-xs font-bold text-white shrink-0"
        >
          Browse Live Offers
        </button>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass rounded-2xl border border-slate-200/75 dark:border-white/[0.08] p-5 space-y-2">
          <Tag className="w-5 h-5 text-violet-600 dark:text-violet-300" />
          <h2 className="text-sm font-black text-slate-900 dark:text-white">Submission Fee Waivers</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Copy verified festival coupon codes and apply them directly inside your submission cart before checkout.
          </p>
        </div>
        <div className="glass rounded-2xl border border-slate-200/75 dark:border-white/[0.08] p-5 space-y-2">
          <Ticket className="w-5 h-5 text-emerald-600 dark:text-emerald-300" />
          <h2 className="text-sm font-black text-slate-900 dark:text-white">Ticket Buyer Discounts</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Save on screening passes and live festival tickets with active creator-shared promo codes.
          </p>
        </div>
        <div className="glass rounded-2xl border border-slate-200/75 dark:border-white/[0.08] p-5 space-y-3">
          <Crown className="w-5 h-5 text-amber-500" />
          <h2 className="text-sm font-black text-slate-900 dark:text-white">Membership Coupons</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Redeem active Pro &amp; Premium subscription coupons for extra storage and festival submission perks.
          </p>
          <button
            type="button"
            onClick={() => onNavigate?.("upgrade")}
            className="text-xs font-bold text-primary hover:underline"
          >
            View Plans &amp; Subscription →
          </button>
        </div>
      </div>

      {modalOpen && (
        <OffersModal isOpen onClose={() => setModalOpen(false)} audience="creator" />
      )}
    </div>
  );
}
