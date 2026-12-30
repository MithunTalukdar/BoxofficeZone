"use client";

import { useEffect, useOptimistic, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import styles from "./NavigationLoader.module.css";

const labels: Record<string, string> = {
  en: "Loading", de: "Lädt", fr: "Chargement", zh: "加载中",
  es: "Cargando", ar: "جارٍ التحميل", "pt-BR": "Carregando", ja: "読み込み中",
  tr: "Yükleniyor", ko: "불러오는 중", ru: "Загрузка", ms: "Memuatkan",
};

// Native links and location.href changes bypass the Next router.
type DocumentNavigation = Event & {
  destination: { sameDocument: boolean; url: string };
  downloadRequest: string | null;
  signal: AbortSignal;
};

export default function NavigationLoader() {
  const { locale } = useLanguage();
  const [pending, setPending] = useOptimistic(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!leaving) return;
    // A stopped document request can disappear without a navigateerror event.
    const clear = () => setLeaving(false);
    const timeout = window.setTimeout(clear, 8000);
    window.addEventListener("pointerdown", clear);
    window.addEventListener("keydown", clear);
    window.addEventListener("pageshow", clear);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("pointerdown", clear);
      window.removeEventListener("keydown", clear);
      window.removeEventListener("pageshow", clear);
    };
  }, [leaving]);

  useEffect(() => {
    // React reverts optimistic state when the transition finishes or is superseded.
    const onRouteStart = () => setPending(true);
    const navigation = (window as Window & { navigation?: EventTarget }).navigation;
    // Next updates browser history during React's insertion phase.
    // Finish the document transition after that commit.
    const clear = () => queueMicrotask(() => setLeaving(false));
    const onNavigate = (event: Event) => {
      const { destination, downloadRequest, signal } = event as DocumentNavigation;
      if (destination.sameDocument || downloadRequest != null || signal.aborted) return;
      const url = new URL(destination.url);
      if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
      // Next can trigger a document reload while rendering the router.
      queueMicrotask(() => {
        if (signal.aborted || event.defaultPrevented) return;
        setLeaving(true);
        signal.addEventListener("abort", clear, { once: true });
      });
    };

    window.addEventListener("boz:route-start", onRouteStart);
    navigation?.addEventListener("navigate", onNavigate);
    navigation?.addEventListener("navigateerror", clear);
    return () => {
      window.removeEventListener("boz:route-start", onRouteStart);
      navigation?.removeEventListener("navigate", onNavigate);
      navigation?.removeEventListener("navigateerror", clear);
    };
  }, [setPending]);

  return (
    <div className={styles.overlay} data-pending={pending || leaving || undefined} role="status">
      <div className={styles.ticket} dir="ltr">
        <svg className={styles.reel} viewBox="0 0 56 56" aria-hidden="true">
          <circle cx="28" cy="28" r="26" fill="none" stroke="currentColor" />
          <g className={styles.spokes} fill="currentColor">
            {[0, 72, 144, 216, 288].map((angle) => (
              <circle key={angle} cx="28" cy="11" r="5.5" transform={`rotate(${angle} 28 28)`} />
            ))}
          </g>
          <path d="M24 21.5 35 28l-11 6.5z" fill="white" stroke="white" strokeLinejoin="round" />
        </svg>
        <div>
          <div className={styles.brand}>BoxOffice<span>Zone</span></div>
          <div className={styles.label} dir="auto">{labels[locale] ?? labels.en}</div>
        </div>
        <div className={styles.stub} aria-hidden="true" />
      </div>
    </div>
  );
}
