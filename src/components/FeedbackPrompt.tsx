"use client";

import { useEffect, useRef, useState } from "react";
import { useDialogSurface } from "@/hooks/useDialogSurface";
import { usePathname } from "next/navigation";
import { FEEDBACK_SUBJECTS } from "@/lib/feedback";
import { imageMaxMB } from "@/lib/image-upload";

const DONT_SHOW_KEY = "fb_dont_show_again";
const SHOWN_THIS_SESSION_KEY = "fb_shown_this_session";
const PAGES_VISITED_KEY = "fb_pages_visited";
const HAS_SCROLLED_KEY = "fb_has_scrolled";
const ACTIVE_SECONDS_KEY = "fb_active_seconds";
const THRESHOLD_KEY = "fb_threshold_seconds";

const MIN_PAGES_VISITED = 2;
const MIN_ACTIVE_SECONDS = 45;
const MAX_ACTIVE_SECONDS = 90;
const MAX_IMAGE_SIZE_MB = imageMaxMB(); // site-wide image limit

// The sticky Give Feedback tab only shows on the logged-in dashboards.
const DASHBOARD_PATH_RE = /^\/(creator|organizer|judge)-dashboard(\/|$)/;

function readNum(key: string, fallback = 0) {
  if (typeof window === "undefined") return fallback;
  const raw = sessionStorage.getItem(key);
  const n = raw ? Number(raw) : NaN;
  return Number.isFinite(n) ? n : fallback;
}

export default function FeedbackPrompt() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const thresholdRef = useRef<number | null>(null);
  const scrollListenerAttached = useRef(false);

  // A manual "Give Feedback" button elsewhere on the site can open this any
  // time, bypassing the auto-popup suppression — that opt-out only covers the
  // unsolicited timer-driven popup, not an explicit click.
  useEffect(() => {
    const onOpen = () => {
      setSubmitted(false);
      setOpen(true);
    };
    window.addEventListener("open-feedback-modal", onOpen);
    return () => window.removeEventListener("open-feedback-modal", onOpen);
  }, []);

  // Track distinct page navigations for this browser session.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (localStorage.getItem(DONT_SHOW_KEY) === "1") return;
    if (sessionStorage.getItem(SHOWN_THIS_SESSION_KEY) === "1") return;

    const visitedPaths = JSON.parse(sessionStorage.getItem("fb_visited_paths") ?? "[]") as string[];
    if (!visitedPaths.includes(pathname)) {
      visitedPaths.push(pathname);
      sessionStorage.setItem("fb_visited_paths", JSON.stringify(visitedPaths));
      sessionStorage.setItem(PAGES_VISITED_KEY, String(visitedPaths.length));
    }
  }, [pathname]);

  // One-time scroll detection + a ticking clock of active (tab-visible) time,
  // both scoped to this browser session — this is what makes the prompt feel
  // like it's responding to real exploration rather than a flat timer.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (localStorage.getItem(DONT_SHOW_KEY) === "1") return;
    if (sessionStorage.getItem(SHOWN_THIS_SESSION_KEY) === "1") return;

    if (thresholdRef.current === null) {
      const saved = sessionStorage.getItem(THRESHOLD_KEY);
      thresholdRef.current = saved ? Number(saved) : Math.round(MIN_ACTIVE_SECONDS + Math.random() * (MAX_ACTIVE_SECONDS - MIN_ACTIVE_SECONDS));
      sessionStorage.setItem(THRESHOLD_KEY, String(thresholdRef.current));
    }

    const onScroll = () => {
      if (window.scrollY > 150) {
        sessionStorage.setItem(HAS_SCROLLED_KEY, "1");
        window.removeEventListener("scroll", onScroll);
        scrollListenerAttached.current = false;
      }
    };
    if (!scrollListenerAttached.current) {
      window.addEventListener("scroll", onScroll, { passive: true });
      scrollListenerAttached.current = true;
    }

    const tick = setInterval(() => {
      if (sessionStorage.getItem(SHOWN_THIS_SESSION_KEY) === "1") return;
      if (document.visibilityState !== "visible") return;

      const nextSeconds = readNum(ACTIVE_SECONDS_KEY) + 1;
      sessionStorage.setItem(ACTIVE_SECONDS_KEY, String(nextSeconds));

      const pagesVisited = readNum(PAGES_VISITED_KEY, 1);
      const hasScrolled = sessionStorage.getItem(HAS_SCROLLED_KEY) === "1";

      if (nextSeconds >= (thresholdRef.current ?? MIN_ACTIVE_SECONDS) && pagesVisited >= MIN_PAGES_VISITED && hasScrolled) {
        sessionStorage.setItem(SHOWN_THIS_SESSION_KEY, "1");
        setOpen(true);
      }
    }, 1000);

    return () => {
      clearInterval(tick);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const handleImageChange = (file: File | null) => {
    setImageError("");
    if (!file) {
      setImageFile(null);
      setImagePreview(null);
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
      setImageError(`Image must be under ${MAX_IMAGE_SIZE_MB}MB.`);
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const close = () => setOpen(false);
  const dialog = useDialogSurface(open, close, "Feedback form");

  const dontShowAgain = () => {
    localStorage.setItem(DONT_SHOW_KEY, "1");
    setOpen(false);
  };

  const submit = async () => {
    if (!subject || !message.trim()) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/v1/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          message: message.trim(),
          page: pathname,
          image: imagePreview && imageFile ? { fileName: imageFile.name, url: imagePreview } : undefined,
        }),
      });
      if (res.ok) {
        setSubmitted(true);
        setTimeout(() => setOpen(false), 1600);
      } else {
        const json = await res.json().catch(() => null);
        setError(json?.error?.message ?? "Couldn't send your feedback — try again.");
      }
    } catch {
      setError("Couldn't send your feedback — try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Closed: a slim sticky tab on the right edge of the dashboards opens the
  // same form. It is hidden while the form is open and returns when it closes.
  if (!open) {
    if (!DASHBOARD_PATH_RE.test(pathname ?? "")) return null;
    return (
      <button
        type="button"
        onClick={() => {
          setSubmitted(false);
          setOpen(true);
        }}
        aria-label="Give feedback"
        // Taller, narrower pill; uses the app's own .glass card style
        // (same as every other floating panel) so it reads clearly in dark
        // mode too, instead of a hand-picked color that washed out on black.
        className="glass fixed right-0 top-1/2 z-[150] flex w-8 min-h-[150px] -translate-y-1/2 items-center justify-center rounded-l-xl px-1 text-[11px] font-semibold tracking-wide text-slate-600 transition-colors [writing-mode:vertical-rl] hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 dark:text-slate-300 print:hidden"
      >
        Give Feedback
      </button>
    );
  }

  return (
    <div {...dialog} className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={close} />
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-slate-100 dark:border-slate-800">
          <div className="min-w-0">
            <h2 className="text-base font-black text-slate-900 dark:text-white">Got a second?</h2>
            <p className="text-xs text-slate-400 mt-0.5">Tell us what&apos;s working, what&apos;s not, or what to improve.</p>
          </div>
          <button aria-label="Close feedback" onClick={close} className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {submitted ? (
          <div className="p-8 text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-[#1cac78]/10 text-[#1cac78] flex items-center justify-center mx-auto">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
            </div>
            <p className="text-sm font-bold text-slate-800 dark:text-white">Thanks for the feedback!</p>
          </div>
        ) : (
          <>
            <div className="px-6 py-5 space-y-4 max-h-[65vh] overflow-y-auto">
              <div>
                <label htmlFor="feedback-subject" className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">What&apos;s this about?</label>
                <select
                  id="feedback-subject"
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                >
                  <option value="" disabled>Choose a subject…</option>
                  {FEEDBACK_SUBJECTS.map(s => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="feedback-message" className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Tell us more</label>
                <textarea
                  id="feedback-message"
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  rows={4}
                  maxLength={4000}
                  placeholder="Describe the issue or what should improve…"
                  className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all resize-y"
                />
              </div>

              <div>
                <label htmlFor="feedback-image" className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Screenshot <span className="font-normal text-slate-400">(optional)</span></label>
                {imagePreview ? (
                  <div className="relative inline-block">
                    <img src={imagePreview} alt="Attached screenshot" className="max-h-32 rounded-lg border border-slate-200 dark:border-slate-700" />
                    <button
                      type="button"
                      onClick={() => handleImageChange(null)}
                      aria-label="Remove screenshot"
                      className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center shadow"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                ) : (
                  <input
                    id="feedback-image"
                    type="file"
                    accept="image/*"
                    onChange={e => handleImageChange(e.target.files?.[0] ?? null)}
                    className="w-full text-xs text-slate-500 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-primary/10 file:text-accent file:text-xs file:font-bold hover:file:bg-primary/20"
                  />
                )}
                {imageError && <p className="text-[11px] text-red-500 mt-1">{imageError}</p>}
              </div>

              {error && <p className="text-xs font-bold text-red-500">{error}</p>}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <button type="button" onClick={dontShowAgain} className="text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:underline">
                Don&apos;t show again
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={!subject || !message.trim() || submitting}
                className="btn-red text-sm px-6 py-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? "Sending…" : "Submit"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
