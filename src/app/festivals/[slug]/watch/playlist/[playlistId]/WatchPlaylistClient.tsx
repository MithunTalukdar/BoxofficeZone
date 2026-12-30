"use client";

import BrandMark from "@/components/BrandMark";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Footer from "@/components/Footer";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalVoteWatch";

type PlaylistItem = { id: string; title: string };
type SignedItem = PlaylistItem & { embedUrl: string };

type Screening = {
  festivalSlug: string;
  playlistId: string;
  festivalName: string;
  title: string;
  live: boolean;
  items: PlaylistItem[];
  processing: boolean;
  nextScheduledAt: string | null;
  isOrganizerPreview: boolean;
  suspended?: boolean;
};

declare global {
  interface Window {
    playerjs?: { Player: new (el: HTMLIFrameElement) => BunnyPlayer };
  }
}

type BunnyPlayer = {
  on: (event: string, cb: () => void) => void;
  play: () => void;
};

const PLAYER_SCRIPT_SRC = "https://assets.mediadelivery.net/playerjs/playerjs-latest.min.js";

function loadPlayerScript(): Promise<void> {
  if (window.playerjs?.Player) return Promise.resolve();
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${PLAYER_SCRIPT_SRC}"]`);
  if (existing) {
    return new Promise((resolve) => existing.addEventListener("load", () => resolve(), { once: true }));
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = PLAYER_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load the video player."));
    document.head.appendChild(script);
  });
}

function accessStorageKey(slug: string) {
  return `boz_screening_access_${slug}`;
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function IconLock() {
  return (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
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

// Minimal logo-only header — this page is a focused viewing surface, not a
// browsing one, so the full site Navbar (search, nav links, auth menu) is
// intentionally left off.
function MinimalHeader() {
  const t = usePageDict(pageDictionaries).watchPlaylist;
  return (
    <div className="w-full border-b border-slate-100 dark:border-slate-900">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center">
        <Link href="/" className="flex items-center gap-2.5 group">
          <BrandMark className="h-7 w-auto group-hover:scale-105 transition-transform" />
          <span className="text-slate-900 dark:text-white font-bold text-base tracking-tight">
            {t.brand}
            <span className="text-gradient">{t.brandSuffix}</span>
          </span>
        </Link>
      </div>
    </div>
  );
}

// Auto-advances through the playlist's videos, in order, behind a single
// unchanging URL. Two player iframes are kept alive in alternating slots:
// while one plays visibly, the other sits hidden with the *next* video
// already loaded, so switching on "ended" is just a visibility swap + play()
// instead of a fresh load — closing most of the black gap between clips.
//
// The signed player URLs are fetched here, once the viewer has been verified,
// so they're never part of the page anyone can load.
function PlaylistPlayer({ festivalSlug, playlistId, title }: { festivalSlug: string; playlistId: string; title: string }) {
  const frameRefs = [useRef<HTMLIFrameElement | null>(null), useRef<HTMLIFrameElement | null>(null)];
  const playerRefs = useRef<(BunnyPlayer | null)[]>([null, null]);
  // Which items[] index is currently loaded into each slot.
  const itemIndexRefs = useRef<number[]>([-1, -1]);
  // A slot asked to play before its player finished loading.
  const playWhenReady = useRef<boolean[]>([false, false]);
  const activeSlotRef = useRef(0);
  const [activeSlot, setActiveSlot] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let items: SignedItem[] = [];

    const loadSlot = (slot: number, itemIndex: number, autoplay: boolean) => {
      const frame = frameRefs[slot].current;
      if (!frame) return;
      itemIndexRefs.current[slot] = itemIndex;
      playerRefs.current[slot] = null;
      frame.onload = () => {
        if (cancelled || !window.playerjs) return;
        const player = new window.playerjs.Player(frame);
        player.on("ready", () => {
          playerRefs.current[slot] = player;
          player.on("ended", () => handleEnded(slot));
          if (playWhenReady.current[slot]) {
            playWhenReady.current[slot] = false;
            player.play();
          }
        });
      };
      const url = new URL(items[itemIndex].embedUrl);
      url.searchParams.set("autoplay", String(autoplay));
      frame.src = url.toString();
    };

    const handleEnded = (slot: number) => {
      if (slot !== activeSlotRef.current) return;
      const nextItemIndex = itemIndexRefs.current[slot] + 1;
      if (nextItemIndex >= items.length) return;

      const nextSlot = slot === 0 ? 1 : 0;
      activeSlotRef.current = nextSlot;
      setActiveSlot(nextSlot);

      if (itemIndexRefs.current[nextSlot] === nextItemIndex) {
        const preloaded = playerRefs.current[nextSlot];
        if (preloaded) preloaded.play();
        else playWhenReady.current[nextSlot] = true;
      } else {
        loadSlot(nextSlot, nextItemIndex, true);
      }

      // Warm up the slot that just went hidden with the video after next.
      if (nextItemIndex + 1 < items.length) loadSlot(slot, nextItemIndex + 1, false);
    };

    const start = async () => {
      let accessToken: string | null = null;
      try {
        accessToken = window.localStorage.getItem(accessStorageKey(festivalSlug));
      } catch {
        // Storage unavailable — an organizer preview doesn't need it.
      }
      const res = await fetch(`/api/v1/festivals/${festivalSlug}/watch-playlist/${playlistId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(accessToken ? { accessToken } : {}),
      });
      const json = await res.json().catch(() => null);
      const fetched = json?.data?.items as SignedItem[] | undefined;
      if (!res.ok || !fetched?.length) throw new Error("Screening unavailable");
      items = fetched;

      await loadPlayerScript();
      if (cancelled) return;
      loadSlot(0, 0, true);
      if (items.length > 1) loadSlot(1, 1, false);
    };

    start().catch((err) => {
      console.error(err);
      if (!cancelled) setFailed(true);
    });
    return () => {
      cancelled = true;
    };
    // Only ever initialized once per mount — the iframes are reused for every
    // video in the sequence.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (failed) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 py-16 text-center">
        <p className="text-sm font-bold text-slate-700 dark:text-slate-300">This screening couldn&apos;t be loaded.</p>
        <p className="text-xs text-slate-400 mt-1.5">Please refresh the page and try again.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="relative w-full rounded-2xl overflow-hidden shadow-xl bg-black" style={{ aspectRatio: "16 / 9" }}>
        {[0, 1].map((slot) => (
          <iframe
            key={slot}
            ref={frameRefs[slot]}
            title={title}
            allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className={`absolute inset-0 w-full h-full border-0 ${activeSlot === slot ? "" : "invisible pointer-events-none"}`}
          />
        ))}
      </div>
    </div>
  );
}

export default function WatchPlaylistClient({ screening }: { screening: Screening }) {
  const t = usePageDict(pageDictionaries).watchPlaylist;
  const router = useRouter();
  const [checking, setChecking] = useState(!screening.isOrganizerPreview && !screening.suspended);
  const [verified, setVerified] = useState(screening.isOrganizerPreview);
  const [bookingRef, setBookingRef] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // The video isn't ready yet — re-fetch this page's server data every few
  // seconds so it flips over to the player on its own once Bunny finishes
  // optimizing it, without the viewer having to manually refresh.
  useEffect(() => {
    if (!screening.processing) return;
    const t = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(t);
  }, [screening.processing, router]);

  useEffect(() => {
    if (screening.isOrganizerPreview || screening.suspended) return;
    const t = setTimeout(() => {
      const storedToken = window.localStorage.getItem(accessStorageKey(screening.festivalSlug));
      if (!storedToken) {
        setChecking(false);
        return;
      }
      fetch(`/api/v1/festivals/${screening.festivalSlug}/screening-access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessToken: storedToken }),
      })
        .then((r) => r.json().then((json) => ({ ok: r.ok, json })))
        .then(({ ok }) => {
          if (ok) {
            setVerified(true);
          } else {
            window.localStorage.removeItem(accessStorageKey(screening.festivalSlug));
          }
        })
        .catch(() => {})
        .finally(() => setChecking(false));
    }, 0);
    return () => clearTimeout(t);
  }, [screening.festivalSlug, screening.isOrganizerPreview, screening.suspended]);

  const handleVerify = async () => {
    if (!bookingRef.trim()) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/v1/festivals/${screening.festivalSlug}/screening-access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingRef: bookingRef.trim() }),
      });
      const json = await res.json();
      if (res.ok) {
        window.localStorage.setItem(accessStorageKey(screening.festivalSlug), json.data.accessToken);
        setVerified(true);
      } else {
        setError(json.error?.message ?? t.modal.genericError);
      }
    } catch {
      setError(t.modal.genericError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <MinimalHeader />
      <main className="order-page min-h-screen bg-white dark:bg-black">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <div className="flex items-center gap-2.5 mb-1.5 flex-wrap">
            <p className="text-xs font-bold text-accent uppercase tracking-widest">{screening.festivalName}</p>
            {screening.isOrganizerPreview && (
              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                {t.organizerPreview}
              </span>
            )}
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">{screening.title}</h1>

          {screening.suspended ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 py-16 text-center">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">This screening is currently unavailable.</p>
              <p className="text-xs text-slate-400 mt-1.5">It has been temporarily taken down. Please check back later or contact the festival organizer.</p>
            </div>
          ) : checking ? (
            <div className="rounded-2xl border border-slate-100 dark:border-slate-800 py-16 text-center">
              <IconSpinner />
            </div>
          ) : !verified ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 py-16 text-center">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{t.enterBookingRef}</p>
            </div>
          ) : screening.live && screening.items.length > 0 ? (
            <PlaylistPlayer festivalSlug={screening.festivalSlug} playlistId={screening.playlistId} title={screening.title} />
          ) : screening.processing ? (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 py-16 text-center">
              <IconSpinner />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300 mt-3">{t.optimizing.title}</p>
              <p className="text-xs text-slate-400 mt-1.5">{t.optimizing.subtitle}</p>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 py-16 text-center">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{t.notStarted.title}</p>
              <p className="text-xs text-slate-400 mt-1.5">
                {screening.nextScheduledAt
                  ? t.notStarted.goesLiveAt.replace("{date}", formatDateTime(screening.nextScheduledAt))
                  : t.notStarted.checkBack}
              </p>
            </div>
          )}
        </div>
      </main>
      <Footer />

      {!checking && !verified && !screening.suspended && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" />

          <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-[fadeSlide_0.25s_ease_forwards]">
            <div className="px-6 pt-6 pb-2 text-center">
              <div className="w-12 h-12 rounded-full bg-primary/10 text-accent flex items-center justify-center mx-auto mb-3">
                <IconLock />
              </div>
              <h2 className="text-base font-black text-slate-900 dark:text-white">{t.modal.title}</h2>
              <p className="text-xs text-slate-400 mt-1">{t.modal.subtitle}</p>
            </div>

            <div className="px-6 py-4 space-y-3">
              <input
                type="text"
                value={bookingRef}
                onChange={(e) => setBookingRef(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === "Enter" && handleVerify()}
                placeholder={t.modal.placeholder}
                autoFocus
                className="w-full text-center tracking-widest font-mono font-bold bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-3 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 placeholder:tracking-normal placeholder:font-normal focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
              />
              {error && <p className="text-xs text-red-500 text-center">{error}</p>}
              <p className="text-[10px] text-slate-400 text-center leading-relaxed">
                {t.modal.helperText}
              </p>
            </div>

            <div className="px-6 pb-6">
              <button
                onClick={handleVerify}
                disabled={!bookingRef.trim() || submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-black text-white shadow-md transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                style={{ background: "linear-gradient(135deg, var(--brand), #5522ad)" }}
              >
                {submitting ? (<><IconSpinner /> {t.modal.verifying}</>) : t.modal.unlock}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
