"use client";

import { useLanguage } from "@/context/LanguageContext";
import { useCurrency } from "@/context/CurrencyContext";

export default function Pricing() {
  const { t } = useLanguage();
  const { formatConverted } = useCurrency();

  return (
    <section id="pricing" className="py-32 relative">
      <div className="divider w-full max-w-5xl mx-auto mb-24"></div>
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="text-center mb-16 reveal">
          <div className="section-label mb-4 justify-center mx-auto">
            {t("home.pricing.label")}
          </div>
          <h2 className="font-serif text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-4">
            {t("home.pricing.titleLine1")}
            <br />
            <span className="text-gradient">{t("home.pricing.titleLine2")}</span>
          </h2>
          <p className="text-slate-600 max-w-xl mx-auto">
            {t("home.pricing.subtitle")}
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {/* Free */}
          <div className="glass rounded-lg p-8 card-hover reveal flex flex-col">
            <div className="text-slate-600 text-sm font-bold uppercase tracking-widest mb-2">
              {t("home.pricing.creator")}
            </div>
            <div className="text-slate-900 text-4xl font-bold mb-1">
              {formatConverted(0, "USD")}<span className="text-lg font-normal text-slate-500">/mo</span>
            </div>
            <div className="text-slate-500 text-xs mb-8">
              {t("home.pricing.creatorSub")}
            </div>
            <ul className="space-y-3 text-sm text-slate-700 dark:text-slate-300 flex-1 mb-8">
              <li className="flex items-center gap-2">
                <span className="text-red">✓</span> {t("home.pricing.creatorFeature1")}
              </li>
              <li className="flex items-center gap-2">
                <span className="text-red">✓</span> {t("home.pricing.creatorFeature2")}
              </li>
              <li className="flex items-center gap-2">
                <span className="text-red">✓</span> {t("home.pricing.creatorFeature3")}
              </li>
              <li className="flex items-center gap-2">
                <span className="text-red">✓</span> {t("home.pricing.creatorFeature4")}
              </li>
              <li className="flex items-center gap-2 text-slate-300">
                <span>✗</span> {t("home.pricing.creatorFeature5")}
              </li>
              <li className="flex items-center gap-2 text-slate-300">
                <span>✗</span> {t("home.pricing.creatorFeature6")}
              </li>
            </ul>
            <a href="#" className="btn-ghost px-5 py-3 text-sm text-center block">
              {t("home.pricing.getStartedFree")}
            </a>
          </div>

          {/* Pro — Highlighted */}
          <div
            className="glass-red rounded-lg p-8 card-hover reveal flex flex-col relative overflow-hidden"
            style={{ transitionDelay: "0.1s" }}
          >
            <div className="absolute top-4 right-4 text-[10px] font-bold bg-red text-white px-3 py-1 rounded-full">
              {t("home.pricing.mostPopular")}
            </div>
            <div className="absolute inset-0 bg-gradient-to-br from-red/8 to-transparent pointer-events-none"></div>
            <div className="text-red text-sm font-bold uppercase tracking-widest mb-2">
              {t("home.pricing.proCreator")}
            </div>
            <div className="text-slate-900 text-4xl font-bold mb-1">
              {formatConverted(9, "USD")}<span className="text-lg font-normal text-slate-600">/mo</span>
            </div>
            <div className="text-slate-600 text-xs mb-8">
              {t("home.pricing.proSub")}
            </div>
            <ul className="space-y-3 text-sm text-slate-700 dark:text-slate-300 flex-1 mb-8">
              <li className="flex items-center gap-2">
                <span className="text-red">✓</span> {t("home.pricing.proFeature1")}
              </li>
              <li className="flex items-center gap-2">
                <span className="text-red">✓</span> {t("home.pricing.proFeature2")}
              </li>
              <li className="flex items-center gap-2">
                <span className="text-red">✓</span> {t("home.pricing.proFeature3")}
              </li>
              <li className="flex items-center gap-2">
                <span className="text-red">✓</span> {t("home.pricing.proFeature4")}
              </li>
              <li className="flex items-center gap-2">
                <span className="text-red">✓</span> {t("home.pricing.proFeature5")}
              </li>
              <li className="flex items-center gap-2">
                <span className="text-red">✓</span> {t("home.pricing.proFeature6")}
              </li>
            </ul>
            <a href="#" className="btn-red px-5 py-3 text-sm text-center block">
              {t("home.pricing.startProTrial")}
            </a>
          </div>

          {/* Organizer */}
          <div
            className="glass rounded-lg p-8 card-hover reveal flex flex-col"
            style={{ transitionDelay: "0.2s" }}
          >
            <div className="text-slate-600 text-sm font-bold uppercase tracking-widest mb-2">
              {t("home.pricing.organizer")}
            </div>
            <div className="text-slate-900 text-4xl font-bold mb-1">
              {formatConverted(49, "USD")}
              <span className="text-lg font-normal text-slate-500">/mo</span>
            </div>
            <div className="text-slate-500 text-xs mb-8">
              {t("home.pricing.organizerSub")}
            </div>
            <ul className="space-y-3 text-sm text-slate-700 dark:text-slate-300 flex-1 mb-8">
              <li className="flex items-center gap-2">
                <span className="text-red">✓</span> {t("home.pricing.organizerFeature1")}
              </li>
              <li className="flex items-center gap-2">
                <span className="text-red">✓</span> {t("home.pricing.organizerFeature2")}
              </li>
              <li className="flex items-center gap-2">
                <span className="text-red">✓</span> {t("home.pricing.organizerFeature3")}
              </li>
              <li className="flex items-center gap-2">
                <span className="text-red">✓</span> {t("home.pricing.organizerFeature4")}
              </li>
              <li className="flex items-center gap-2">
                <span className="text-red">✓</span> {t("home.pricing.organizerFeature5")}
              </li>
              <li className="flex items-center gap-2">
                <span className="text-red">✓</span> {t("home.pricing.organizerFeature6")}
              </li>
            </ul>
            <a href="#" className="btn-ghost px-5 py-3 text-sm text-center block">
              {t("home.pricing.contactSales")}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
