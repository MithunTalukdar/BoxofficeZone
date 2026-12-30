"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useUser } from "@/context/UserContext";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/marketing";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/* ─────────────────────────────────────────────────────────
   ANIMATED COUNTER
───────────────────────────────────────────────────────── */
function Counter({ from = 0, to, suffix = "", duration = 2 }: { from?: number; to: number; suffix?: string; duration?: number }) {
  const [val, setVal] = useState(from);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started.current) {
        started.current = true;
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min((now - start) / (duration * 1000), 1);
          const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
          setVal(Math.round(from + (to - from) * ease));
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.4 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [from, to, duration]);

  return <span ref={ref}>{val.toLocaleString()}{suffix}</span>;
}

/* ─────────────────────────────────────────────────────────
   HERO — Live dashboard visual
───────────────────────────────────────────────────────── */
function LiveDashboard() {
  const { theme } = useUser();
  const isDark = theme === "dark";
  const t = usePageDict(pageDictionaries);
  const d = t.hero.dashboard;
  const [reach, setReach] = useState(11240);
  const [views, setViews] = useState(3480);
  const [rank, setRank] = useState(4);

  // Simulate live ticking numbers
  useEffect(() => {
    const id = setInterval(() => {
      setReach(r => r + Math.floor(Math.random() * 8 + 1));
      setViews(v => v + Math.floor(Math.random() * 4 + 1));
      setRank(r => (r > 1 ? r - 0 : r)); // stays at 1
    }, 900);
    return () => clearInterval(id);
  }, []);

  // Mini spark line data
  const sparkPoints = [10, 22, 16, 34, 28, 48, 42, 64, 58, 82, 75, 96];
  const sparkW = 160, sparkH = 48;
  const pts = sparkPoints.map((v, i) => {
    const x = (i / (sparkPoints.length - 1)) * sparkW;
    const y = sparkH - (v / 100) * sparkH;
    return `${x},${y}`;
  }).join(" ");

  return (
    <div className="relative w-full rounded-2xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-700/40"
      style={{ background: isDark ? "rgba(0,0,0,0.85)" : "rgba(255,255,255,0.85)", backdropFilter: "blur(24px)" }}>

      {/* Top bar */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800/60">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[11px] font-bold text-slate-500 dark:text-white/50 uppercase tracking-widest">{d.label}</span>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-bold"
          style={{ background: "rgba(1,119,207,0.15)", color: "#60a5fa", border: "1px solid rgba(1,119,207,0.25)" }}>
          <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
          {d.badge}
        </div>
      </div>

      <div className="p-5 space-y-4">
        {/* Metric row */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: d.metrics[0].label, val: reach.toLocaleString(), delta: d.metrics[0].delta, color: "#0177cf" },
            { label: d.metrics[1].label, val: views.toLocaleString(), delta: d.metrics[1].delta, color: "#1cac78" },
            { label: d.metrics[2].label, val: `#${rank}`, delta: d.metrics[2].delta, color: "#a855f7" },
          ].map((m) => (
            <div key={m.label} className="rounded-lg p-3"
              style={{
                background: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                border: isDark ? "1px solid rgba(255,255,255,0.06)" : "1px solid rgba(0,0,0,0.05)"
              }}>
              <div className="text-xl font-serif font-bold leading-none mb-1" style={{ color: m.color }}>{m.val}</div>
              <div className="text-[8px] text-slate-400 dark:text-white/30 mb-1">{m.label}</div>
              <div className="text-[8px] font-bold text-emerald-500 dark:text-emerald-400">{m.delta} {d.today}</div>
            </div>
          ))}
        </div>

        {/* Sparkline */}
        <div className="rounded-lg p-3" style={{ background: "rgba(1,119,207,0.05)", border: "1px solid rgba(1,119,207,0.12)" }}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] text-slate-500 dark:text-white/40 font-bold uppercase tracking-widest">{d.trendLabel}</span>
            <span className="text-[9px] font-bold" style={{ color: "#1cac78" }}>{d.trendChange}</span>
          </div>
          <svg viewBox={`0 0 ${sparkW} ${sparkH}`} className="w-full" style={{ height: 48 }}>
            <defs>
              <linearGradient id="sparkGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#0177cf" />
                <stop offset="100%" stopColor="#1cac78" />
              </linearGradient>
              <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0177cf" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#0177cf" stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon points={`0,${sparkH} ${pts} ${sparkW},${sparkH}`} fill="url(#sparkFill)" />
            <polyline points={pts} fill="none" stroke="url(#sparkGrad)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={sparkW} cy={(100 - sparkPoints[sparkPoints.length - 1]) / 100 * sparkH}
              r="3" fill="#1cac78" />
          </svg>
        </div>

        {/* Placement indicators */}
        <div className="space-y-1.5">
          {[
            { label: d.placements[0].label, pos: d.placements[0].pos, color: "#0177cf", active: true },
            { label: d.placements[1].label, pos: d.placements[1].pos, color: "#a855f7", active: true },
            { label: d.placements[2].label, pos: d.placements[2].pos, color: "#1cac78", active: true },
            { label: d.placements[3].label, pos: d.placements[3].pos, color: "#f59e0b", active: false },
          ].map((item) => (
            <div key={item.label} className="flex items-center justify-between px-3 py-2 rounded-lg"
              style={{
                background: item.active ? `${item.color}08` : (isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.01)"),
                border: `1px solid ${item.color}${item.active ? "20" : (isDark ? "08" : "15")}`
              }}>
              <div className="flex items-center gap-2">
                <div className={`w-1.5 h-1.5 rounded-full ${item.active ? "animate-pulse" : "opacity-30"}`}
                  style={{ background: item.color }} />
                <span className="text-[10px] text-slate-600 dark:text-white/50">{item.label}</span>
              </div>
              <span className="text-[10px] font-bold" style={{ color: item.active ? item.color : (isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.3)") }}>{item.pos}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function HeroSection() {
  const { theme } = useUser();
  const isDark = theme === "dark";
  const t = usePageDict(pageDictionaries);
  const words = t.hero.words;

  return (
    <section className={`relative min-h-screen flex items-center overflow-hidden bg-slate-50 dark:bg-black ${isDark ? "has-dark-hero" : ""}`}>
      {/* Bold diagonal gradient bg */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0" style={{ background: "linear-gradient(125deg, rgba(1,119,207,0.12) 0%, transparent 50%, rgba(168,85,247,0.06) 100%)" }} />
        <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse 60% 40% at 20% 60%, rgba(1,119,207,0.1), transparent)" }} />
      </div>

      {/* Horizontal scan lines for depth */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{ backgroundImage: "repeating-linear-gradient(0deg, var(--brand) 0px, var(--brand) 1px, transparent 1px, transparent 40px)" }} />

      <div className="max-w-7xl mx-auto px-6 lg:px-8 w-full py-28 relative z-10">
        <div className="grid lg:grid-cols-[1fr_440px] gap-16 items-center">

          {/* Left */}
          <div>
            {/* Category pill */}
            <motion.div className="inline-flex items-center gap-2 mb-8 px-4 py-2 rounded-full border"
              style={{ background: "rgba(1,119,207,0.08)", borderColor: "rgba(1,119,207,0.2)" }}
              initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}>
              <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-400">
                {t.hero.badge}
              </span>
            </motion.div>

            {/* Headline — one word at a time, magazine style */}
            <h1 className="font-serif font-bold leading-[0.92] mb-8">
              {words.map((word, i) => (
                <motion.span key={word} className="block"
                  initial={{ opacity: 0, x: -40 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.7, delay: 0.1 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}>
                  <span className={`text-5xl md:text-6xl lg:text-[4.5rem] ${i === 2 ? "" : "text-slate-900 dark:text-white"}`}
                    style={i === 2 ? {
                      background: "linear-gradient(100deg, var(--brand) 0%, #60a5fa 50%, #1cac78 100%)",
                      WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
                    } : {}}>
                    {word}
                  </span>
                </motion.span>
              ))}
            </h1>

            <motion.p className="text-slate-600 dark:text-white/45 text-lg leading-relaxed mb-8 max-w-lg"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.7 }}>
              {t.hero.paragraph}
            </motion.p>

            <motion.div className="flex flex-wrap gap-3 mb-10"
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.85 }}>
              <a href="#tools" className="btn-red px-7 py-3.5 text-sm font-bold inline-flex items-center gap-2 shadow-lg group"
                style={{ boxShadow: "0 0 28px rgba(1,119,207,0.3)" }}>
                {t.hero.ctaPrimary}
                <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                </svg>
              </a>
              <a href="#visibility" className="inline-flex items-center gap-2 px-7 py-3.5 rounded-md text-sm font-bold border border-slate-200 dark:border-white/12 text-slate-600 dark:text-white/55 hover:bg-slate-100 dark:hover:bg-white/5 transition-all">
                {t.hero.ctaSecondary}
              </a>
            </motion.div>
            {/* Audience tags */}
            {/* <motion.div className="flex items-center gap-3"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 1 }}>
              <span className="text-[10px] text-white/25 uppercase tracking-widest">Built for</span>
              {["Festival Organizers", "Creators"].map((t, i) => (
                <span key={t} className="px-3 py-1 rounded-full text-[10px] font-bold border"
                  style={{
                    color: i === 0 ? "#60a5fa" : "#34d399",
                    background: i === 0 ? "rgba(1,119,207,0.1)" : "rgba(28,172,120,0.1)",
                    borderColor: i === 0 ? "rgba(1,119,207,0.2)" : "rgba(28,172,120,0.2)",
                  }}>{t}</span>
              ))}
            </motion.div> */}
          </div>

          {/* Right — Live dashboard */}
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}>
            <LiveDashboard />
          </motion.div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-24 pointer-events-none"
        style={{ background: "linear-gradient(to bottom, transparent, #000)" }} />
    </section>
  );
}

/* ─────────────────────────────────────────────────────────
   PLATFORM MAP — WHERE YOU APPEAR (Annotated mockup)
───────────────────────────────────────────────────────── */
function PlatformMapSection() {
  const { theme } = useUser();
  const isDark = theme === "dark";
  const t = usePageDict(pageDictionaries);
  const hs = t.platformMap.hotspots;
  const [activeSpot, setActiveSpot] = useState<string | null>("homepage");

  const hotspots = [
    { id: "homepage", label: hs[0].label, x: "50%", y: "18%", desc: hs[0].desc, color: "#0177cf" },
    { id: "spotlight", label: hs[1].label, x: "22%", y: "48%", desc: hs[1].desc, color: "#a855f7" },
    { id: "featured", label: hs[2].label, x: "78%", y: "48%", desc: hs[2].desc, color: "#1cac78" },
    { id: "trending", label: hs[3].label, x: "35%", y: "75%", desc: hs[3].desc, color: "#f59e0b" },
    { id: "search", label: hs[4].label, x: "65%", y: "75%", desc: hs[4].desc, color: "#e22635" },
  ];

  const active = hotspots.find(h => h.id === activeSpot);

  return (
    <section className="relative py-24 bg-slate-50 dark:bg-slate-950 overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-16 bg-slate-50 dark:bg-black"
        style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 0)" }} />

      <div className="max-w-7xl mx-auto px-6 lg:px-8 pt-8">
        <motion.div className="text-center mb-14" initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
          <div className="inline-flex items-center gap-2 mb-4 px-4 py-1.5 rounded-full border border-slate-200 dark:border-white/10 text-slate-500 dark:text-white/40 text-[10px] font-bold uppercase tracking-widest">
            {t.platformMap.badge}
          </div>
          <h2 className="font-serif text-4xl md:text-5xl font-bold text-slate-900 dark:text-white leading-tight">
            {t.platformMap.headingLine1}<br />{t.platformMap.headingLine2}
          </h2>
        </motion.div>

        <div className="grid lg:grid-cols-[1fr_320px] gap-8 items-start">

          {/* Platform mockup with hotspots */}
          <motion.div className="relative rounded-2xl overflow-hidden shadow-2xl"
            initial={{ opacity: 0, scale: 0.97 }} whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
            {/* Browser frame */}
            <div className="flex items-center gap-1.5 px-4 py-3 border-b border-slate-200 dark:border-slate-800"
              style={{ background: isDark ? "#0a0a0a" : "#f1f5f9" }}>
              <div className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
              <div className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
              <div className="flex-1 mx-4 px-3 py-1 rounded-md text-[9px] text-slate-600 dark:text-slate-500 font-mono bg-slate-200 dark:bg-slate-800/60">boxofficezone.com</div>
            </div>

            {/* Page layout mockup */}
            <div className="relative" style={{ background: isDark ? "#0f0f0f" : "#ffffff", minHeight: 400 }}>
              {/* Nav mock */}
              <div className="flex items-center justify-between px-6 py-3 border-b border-slate-100 dark:border-slate-800/40">
                <div className="text-[10px] font-bold text-slate-600 dark:text-white/50">BoxOfficeZone</div>
                <div className="flex gap-3">
                  {t.platformMap.mock.nav.map(n => (
                    <div key={n} className="text-[8px] text-slate-400 dark:text-white/20">{n}</div>
                  ))}
                </div>
              </div>

              {/* Homepage hero band */}
              <div className="mx-4 mt-3 rounded-lg overflow-hidden relative" style={{ height: 72, background: "linear-gradient(120deg, rgba(1,119,207,0.18), rgba(28,172,120,0.12))" }}>
                <div className="absolute inset-0 flex items-center px-5">
                  <div className="space-y-1">
                    <div className="h-2.5 w-32 rounded-sm" style={{ background: isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.1)" }} />
                    <div className="h-1.5 w-20 rounded-sm" style={{ background: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.05)" }} />
                  </div>
                  <div className="ml-auto px-3 py-1.5 rounded-lg text-[8px] font-bold text-white"
                    style={{ background: "rgba(1,119,207,0.7)" }}>{t.platformMap.mock.featured}</div>
                </div>
              </div>

              {/* Two-column section */}
              <div className="grid grid-cols-2 gap-3 mx-4 mt-3">
                {/* Spotlight col */}
                <div className="space-y-1.5">
                  <div className="text-[7px] text-slate-400 dark:text-white/25 uppercase tracking-widest px-1">{t.platformMap.mock.spotlightCol}</div>
                  {[0, 1, 2].map(i => (
                    <div key={i} className="rounded-lg px-2 py-2 flex items-center gap-2"
                      style={{
                        background: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                        border: isDark ? "1px solid rgba(255,255,255,0.05)" : "1px solid rgba(0,0,0,0.06)"
                      }}>
                      <div className="w-6 h-6 rounded-md" style={{ background: "rgba(168,85,247,0.2)" }} />
                      <div className="space-y-0.5 flex-1">
                        <div className="h-1.5 rounded-sm bg-slate-300 dark:bg-white/10 w-3/4" />
                        <div className="h-1 rounded-sm bg-slate-200 dark:bg-white/05 w-1/2" />
                      </div>
                      {i === 0 && <div className="text-[6px] font-bold px-1.5 py-0.5 rounded-sm"
                        style={{ background: "rgba(168,85,247,0.2)", color: "#c084fc" }}>{t.platformMap.mock.top}</div>}
                    </div>
                  ))}
                </div>
                {/* Featured col */}
                <div className="space-y-1.5">
                  <div className="text-[7px] text-slate-400 dark:text-white/25 uppercase tracking-widest px-1">{t.platformMap.mock.featuredCol}</div>
                  {[0, 1, 2].map(i => (
                    <div key={i} className="rounded-lg px-2 py-2 flex items-center gap-2"
                      style={{
                        background: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                        border: isDark ? "1px solid rgba(255,255,255,0.05)" : "1px solid rgba(0,0,0,0.06)"
                      }}>
                      <div className="w-6 h-6 rounded-md" style={{ background: "rgba(28,172,120,0.2)" }} />
                      <div className="space-y-0.5 flex-1">
                        <div className="h-1.5 rounded-sm bg-slate-300 dark:bg-white/10 w-4/5" />
                        <div className="h-1 rounded-sm bg-slate-200 dark:bg-white/05 w-2/5" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Trending & Search band */}
              <div className="grid grid-cols-2 gap-3 mx-4 mt-3 mb-4">
                {[{ label: t.platformMap.mock.trending, color: "#f59e0b" }, { label: t.platformMap.mock.searchPriority, color: "#e22635" }].map(s => (
                  <div key={s.label}>
                    <div className="text-[7px] uppercase tracking-widest px-1 mb-1" style={{ color: `${s.color}80` }}>{s.label}</div>
                    <div className="rounded-lg px-2 py-2 space-y-1"
                      style={{
                        background: isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.01)",
                        border: `1px solid ${s.color}15`
                      }}>
                      {[0, 1].map(i => (
                        <div key={i} className="h-1.5 rounded-sm" style={{ background: `${s.color}${i === 0 ? "25" : "10"}`, width: i === 0 ? "80%" : "55%" }} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Hotspot overlay */}
              {hotspots.map(spot => (
                <button
                  key={spot.id}
                  className="absolute transform -translate-x-1/2 -translate-y-1/2 group"
                  style={{ left: spot.x, top: spot.y }}
                  onClick={() => setActiveSpot(spot.id === activeSpot ? null : spot.id)}
                >
                  <div className={`relative w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 ${activeSpot === spot.id ? "scale-125" : "hover:scale-110"}`}
                    style={{ background: spot.color, boxShadow: `0 0 16px ${spot.color}60` }}>
                    <div className="absolute inset-0 rounded-full animate-ping opacity-40"
                      style={{ background: spot.color }} />
                    <div className="w-2 h-2 rounded-full bg-white" />
                  </div>
                </button>
              ))}
            </div>
          </motion.div>

          {/* Info panel */}
          <div className="space-y-3 lg:sticky lg:top-24">
            {hotspots.map((spot) => (
              <button key={spot.id} onClick={() => setActiveSpot(spot.id)}
                className={`w-full text-left rounded-lg px-4 py-4 transition-all duration-300 border ${activeSpot === spot.id ? "shadow-lg" : "opacity-60 hover:opacity-80"}`}
                style={{
                  background: activeSpot === spot.id ? `${spot.color}10` : (isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.02)"),
                  borderColor: activeSpot === spot.id ? `${spot.color}35` : (isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.08)"),
                }}>
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-2 h-2 rounded-full" style={{ background: spot.color }} />
                  <span className="text-xs font-bold text-slate-800 dark:text-white">{spot.label}</span>
                </div>
                <AnimatePresence>
                  {activeSpot === spot.id && (
                    <motion.p className="text-[11px] text-slate-500 dark:text-white/45 leading-relaxed mt-2"
                      initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3 }}>
                      {spot.desc}
                    </motion.p>
                  )}
                </AnimatePresence>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────
   TABBED FEATURE EXPLORER
───────────────────────────────────────────────────────── */
const TAB_META = [
  { id: "spotlight", color: "#0177cf", visual: "spotlight" },
  { id: "homepage", color: "#a855f7", visual: "homepage" },
  { id: "sponsored", color: "#f59e0b", visual: "sponsored" },
  { id: "discovery", color: "#1cac78", visual: "discovery" },
  { id: "verified", color: "#e22635", visual: "verified" },
];

function TabVisual({ type, color }: { type: string; color: string }) {
  const { theme } = useUser();
  const isDark = theme === "dark";
  const t = usePageDict(pageDictionaries);
  const v = t.featureExplorer.visuals;
  const cards: Record<string, React.ReactNode> = {
    spotlight: (
      <div className="relative h-full flex items-center justify-center">
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: `radial-gradient(ellipse 60% 60% at 50% 30%, ${color}15, transparent)` }} />
        <div className="w-full max-w-sm">
          {/* Spotlight badge */}
          <div className="flex justify-center mb-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full font-bold text-xs"
              style={{ background: `${color}18`, color, border: `1px solid ${color}30` }}>
              <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: color }} />
              {v.spotlightActiveBadge}
            </div>
          </div>
          {/* Featured card */}
          <div className="rounded-2xl overflow-hidden shadow-2xl"
            style={{ border: `2px solid ${color}40`, boxShadow: `0 0 40px ${color}20` }}>
            <div className="h-28 relative" style={{ background: `linear-gradient(135deg, ${color}30, rgba(0,0,0,0.8))` }}>
              <div className="absolute bottom-3 left-4">
                <div className="text-xs font-bold text-white mb-0.5">{v.spotlightCardTitle}</div>
                <div className="text-[9px] text-white/50">{v.spotlightCardSubtitle}</div>
              </div>
              <div className="absolute top-3 right-3 px-2 py-1 rounded-full text-[8px] font-bold"
                style={{ background: color, color: "white" }}>{v.spotlightBadge}</div>
            </div>
            <div className="p-4" style={{ background: isDark ? "rgba(0,0,0,0.7)" : "rgba(255,255,255,0.85)" }}>
              <div className="flex gap-3 text-center">
                {v.spotlightStats.map((s) => (
                  <div key={s.label} className="flex-1">
                    <div className="text-sm font-bold text-slate-800 dark:text-white">{s.value}</div>
                    <div className="text-[8px] text-slate-500 dark:text-white/35">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    homepage: (
      <div className="h-full flex items-center">
        <div className="w-full glass rounded-lg overflow-hidden">
          <div className="flex items-center gap-1.5 px-3 py-2 border-b border-slate-200 dark:border-slate-200/10">
            <div className="w-1.5 h-1.5 rounded-full bg-red/60" />
            <div className="w-1.5 h-1.5 rounded-full bg-amber-400/60" />
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400/60" />
            <div className="flex-1 mx-2 text-center text-[8px] text-slate-500 dark:text-slate-400 font-mono">boxofficezone.com</div>
          </div>
          <div className="p-3">
            <div className="rounded-lg relative overflow-hidden mb-2"
              style={{ height: 80, background: `linear-gradient(120deg, ${color}25, ${isDark ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.8)"})` }}>
              <div className="absolute inset-0 flex items-center px-4 gap-4">
                <div className="w-10 h-10 rounded-lg" style={{ background: `${color}40` }} />
                <div className="space-y-1.5">
                  <div className="h-2 w-24 rounded-sm" style={{ background: `${color}60` }} />
                  <div className="h-1.5 w-16 rounded-sm" style={{ background: isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.08)" }} />
                </div>
                <div className="ml-auto px-2 py-1 rounded text-[7px] font-bold" style={{ background: color, color: "white" }}>{v.homepageBadge}</div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[0, 1, 2].map(i => (
                <div key={i} className="rounded-lg h-10"
                  style={{
                    background: i === 0 ? `${color}15` : (isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.03)"),
                    border: `1px solid ${i === 0 ? color + "25" : (isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)")}`
                  }} />
              ))}
            </div>
          </div>
        </div>
      </div>
    ),
    sponsored: (
      <div className="h-full flex items-center justify-center">
        <div className="w-full space-y-2">
          {v.sponsoredNames.map((name, i) => (
            <div key={name} className="rounded-lg px-4 py-3 flex items-center gap-3 relative"
              style={{
                background: i === 0 ? `${color}08` : (isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.02)"),
                border: `1px solid ${i === 0 ? color + "25" : (isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)")}`
              }}>
              {i === 0 && (
                <div className="absolute top-0 right-0 px-2 py-0.5 rounded-bl-lg rounded-tr-xl text-[7px] font-bold"
                  style={{ background: color, color: "white" }}>{v.sponsoredBadge}</div>
              )}
              <div className="w-8 h-8 rounded-lg" style={{ background: `${color}${i === 0 ? "25" : "10"}` }} />
              <div className="flex-1">
                <div className="text-xs font-bold text-slate-800 dark:text-white/80">{name}</div>
                <div className="text-[8px] text-slate-500 dark:text-white/30">{v.sponsoredDesc}</div>
              </div>
              <div className="text-[8px] font-bold" style={{ color: i === 0 ? color : (isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.3)") }}>
                {i === 0 ? "#1" : `#${i + 4}`}
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    discovery: (
      <div className="h-full flex items-center">
        <div className="w-full space-y-3">
          <div className="text-[9px] font-bold uppercase tracking-widest mb-3" style={{ color }}>
            {v.discoverySignals}
          </div>
          {v.discoveryBars.map((bar) => (
            <div key={bar.label}>
              <div className="flex justify-between items-center mb-1">
                <span className="text-[10px] text-slate-600 dark:text-white/50">{bar.label}</span>
                <span className="text-[10px] font-bold" style={{ color }}>{bar.val}%</span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)" }}>
                <motion.div className="h-full rounded-full"
                  style={{ background: `linear-gradient(90deg, ${color}, #1cac78)` }}
                  initial={{ width: 0 }}
                  whileInView={{ width: `${bar.val}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.2, ease: "easeOut" }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    verified: (
      <div className="h-full flex items-center justify-center">
        <div className="text-center space-y-4">
          {/* Badge */}
          <div className="relative inline-block">
            {[1, 2, 3].map(r => (
              <motion.div key={r} className="absolute inset-0 rounded-full border"
                style={{ borderColor: `${color}20` }}
                animate={{ scale: [1, 1.4 + r * 0.2], opacity: [0.6, 0] }}
                transition={{ duration: 2.5, repeat: Infinity, delay: r * 0.5, ease: "easeOut" }} />
            ))}
            <div className="w-24 h-24 rounded-full flex items-center justify-center relative"
              style={{ background: `linear-gradient(135deg, ${color}20, ${color}08)`, border: `2px solid ${color}35` }}>
              <svg className="w-10 h-10" fill="none" stroke={color} strokeWidth="1.6" viewBox="0 0 24 24">
                <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
          </div>
          <div>
            <div className="text-sm font-bold text-slate-800 dark:text-white mb-1">{v.verifiedTitle}</div>
            <div className="text-[10px] text-slate-500 dark:text-white/35">{v.verifiedSubtitle}</div>
          </div>
          <div className="flex gap-2 justify-center">
            {v.verifiedTags.map((tag) => (
              <span key={tag} className="px-2 py-1 rounded-full text-[8px] font-bold"
                style={{ background: `${color}12`, color, border: `1px solid ${color}20` }}>{tag}</span>
            ))}
          </div>
        </div>
      </div>
    ),
  };

  return <>{cards[type] || null}</>;
}

function FeatureExplorer() {
  const { theme } = useUser();
  const isDark = theme === "dark";
  const t = usePageDict(pageDictionaries);
  const TABS = t.featureExplorer.tabs.map((tabDict, i) => ({
    ...TAB_META[i],
    label: tabDict.label,
    headline: tabDict.headline,
    body: tabDict.body,
    bullets: tabDict.bullets,
  }));
  const [activeTab, setActiveTab] = useState(0);
  const tab = TABS[activeTab];

  return (
    <section id="tools" className="relative py-24 bg-white dark:bg-black overflow-hidden">
      <div className="orb w-[600px] h-[600px] bg-red -top-40 -right-60 opacity-[0.04]" />

      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <motion.div className="text-center mb-12" initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
          <div className="inline-flex items-center gap-2 mb-4 px-4 py-1.5 rounded-full border border-slate-200 dark:border-white/10 text-slate-500 dark:text-white/35 text-[10px] font-bold uppercase tracking-widest">
            {t.featureExplorer.badge}
          </div>
          <h2 className="font-serif text-4xl md:text-5xl font-bold text-slate-900 dark:text-white leading-tight">
            {t.featureExplorer.heading}
          </h2>
        </motion.div>

        {/* Tabs */}
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {TABS.map((t, i) => (
            <button key={t.id} onClick={() => setActiveTab(i)}
              className="px-5 py-2.5 rounded-full text-sm font-bold transition-all duration-300"
              style={activeTab === i ? {
                background: t.color, color: "white",
                boxShadow: `0 0 20px ${t.color}40`,
              } : {
                background: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)",
                color: isDark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.55)",
                border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.08)",
              }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <AnimatePresence mode="wait">
          <motion.div key={tab.id}
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="grid lg:grid-cols-2 gap-8 rounded-3xl overflow-hidden"
            style={{
              border: `1px solid ${tab.color}${isDark ? "18" : "25"}`,
              background: isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.01)"
            }}>

            {/* Text panel */}
            <div className="p-10">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[9px] font-bold uppercase tracking-widest mb-6"
                style={{ background: `${tab.color}12`, color: tab.color, border: `1px solid ${tab.color}20` }}>
                <div className="w-1.5 h-1.5 rounded-full" style={{ background: tab.color }} />
                {tab.label}
              </div>
              <h3 className="font-serif text-3xl font-bold text-slate-900 dark:text-white mb-4 leading-tight">{tab.headline}</h3>
              <p className="text-slate-600 dark:text-white/40 text-sm leading-relaxed mb-8">{tab.body}</p>
              <ul className="space-y-3">
                {tab.bullets.map((b) => (
                  <li key={b} className="flex items-center gap-3 text-sm text-slate-700 dark:text-white/65">
                    <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: `${tab.color}15`, border: `1px solid ${tab.color}25` }}>
                      <svg className="w-3 h-3" fill="none" stroke={tab.color} strokeWidth="3" viewBox="0 0 24 24">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </div>
                    {b}
                  </li>
                ))}
              </ul>
            </div>

            {/* Visual panel */}
            <div className="p-8 flex items-center justify-center min-h-[300px]"
              style={{ background: `linear-gradient(135deg, ${tab.color}05, transparent)` }}>
              <div className="w-full h-full">
                <TabVisual type={tab.visual} color={tab.color} />
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────
   BEFORE / AFTER — Impact comparison
───────────────────────────────────────────────────────── */
function ImpactSection() {
  const { theme } = useUser();
  const isDark = theme === "dark";
  const t = usePageDict(pageDictionaries);
  const rowLabels = t.impact.rows;
  const rows = [
    { label: rowLabels[0], before: 12, after: 94, unit: "%" },
    { label: rowLabels[1], before: 8, after: 87, unit: "%" },
    { label: rowLabels[2], before: 23, after: 89, unit: "%" },
    { label: rowLabels[3], before: 15, after: 92, unit: "%" },
    { label: rowLabels[4], before: 38, after: 96, unit: "%" },
  ];

  return (
    <section id="visibility" className="relative py-24 bg-slate-50 dark:bg-slate-950 overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-16 bg-white dark:bg-black"
        style={{ clipPath: "polygon(0 0, 100% 0, 0 100%)" }} />

      <div className="max-w-4xl mx-auto px-6 lg:px-8 pt-6">
        <motion.div className="text-center mb-14" initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
          <div className="inline-flex items-center gap-2 mb-4 px-4 py-1.5 rounded-full border border-slate-200 dark:border-white/10 text-slate-500 dark:text-white/35 text-[10px] font-bold uppercase tracking-widest">
            {t.impact.badge}
          </div>
          <h2 className="font-serif text-4xl md:text-5xl font-bold text-slate-900 dark:text-white leading-tight mb-4">
            {t.impact.headingLine1}<br />{t.impact.headingLine2}
          </h2>
          <p className="text-slate-600 dark:text-white/35 text-sm max-w-md mx-auto">
            {t.impact.subtext}
          </p>
        </motion.div>

        {/* Column headers */}
        <div className="grid grid-cols-[1fr_120px_120px] gap-4 mb-4 px-4">
          <div />
          <div className="text-center text-[10px] font-bold text-slate-400 dark:text-white/25 uppercase tracking-widest">{t.impact.colWithout}</div>
          <div className="text-center text-[10px] font-bold uppercase tracking-widest" style={{ color: "#0177cf" }}>{t.impact.colWith}</div>
        </div>

        <div className="space-y-3">
          {rows.map((row, i) => (
            <motion.div key={row.label}
              className="grid grid-cols-[1fr_120px_120px] gap-4 items-center glass rounded-lg px-4 py-4"
              initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.08 }}>

              <div>
                <div className="text-sm font-bold text-slate-700 dark:text-white/75 mb-1.5">{row.label}</div>
                <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <motion.div className="h-full rounded-full" style={{ background: "#e22635" }}
                    initial={{ width: 0 }}
                    whileInView={{ width: `${row.before}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, ease: "easeOut", delay: i * 0.08 }} />
                </div>
              </div>

              <div className="text-center">
                <div className="text-xl font-serif font-bold text-slate-400 dark:text-white/25">{row.before}{row.unit}</div>
              </div>

              <div className="text-center">
                <div className="text-xl font-serif font-bold" style={{ color: "#0177cf" }}>
                  <Counter to={row.after} suffix={row.unit} duration={1.5} />
                </div>
                <div className="h-1.5 rounded-full overflow-hidden mt-1.5"
                  style={{ background: "rgba(1,119,207,0.12)" }}>
                  <motion.div className="h-full rounded-full"
                    style={{ background: "linear-gradient(90deg, var(--brand), #1cac78)" }}
                    initial={{ width: 0 }}
                    whileInView={{ width: `${row.after}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 1, ease: "easeOut", delay: i * 0.08 + 0.2 }} />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.p className="text-center text-[11px] text-slate-400 dark:text-white/20 mt-6"
          initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
          transition={{ delay: 0.5 }}>
          {t.impact.footer}
        </motion.p>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────
   MEMBERSHIP — Horizontal unlock strip
───────────────────────────────────────────────────────── */
function MembershipStrip() {
  const { theme } = useUser();
  const isDark = theme === "dark";
  const t = usePageDict(pageDictionaries);
  const tierDicts = t.membership.tiers;
  const tiers = [
    { name: tierDicts[0].name, color: "#64748b", tools: tierDicts[0].tools, locked: tierDicts[0].locked, reach: 18 },
    { name: tierDicts[1].name, color: "#0177cf", tools: tierDicts[1].tools, locked: tierDicts[1].locked, reach: 62 },
    { name: tierDicts[2].name, color: "#a855f7", tools: tierDicts[2].tools, locked: tierDicts[2].locked, reach: 96 },
  ];

  return (
    <section className="relative py-24 bg-white dark:bg-black overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <motion.div className="text-center mb-14" initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
          <div className="inline-flex items-center gap-2 mb-4 px-4 py-1.5 rounded-full border border-slate-200 dark:border-white/10 text-slate-500 dark:text-white/35 text-[10px] font-bold uppercase tracking-widest">
            {t.membership.badge}
          </div>
          <h2 className="font-serif text-4xl md:text-5xl font-bold text-slate-900 dark:text-white leading-tight">
            {t.membership.headingLine1}<br />{t.membership.headingLine2}
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-1 rounded-2xl overflow-hidden border border-slate-100 dark:border-white/08">
          {tiers.map((tier, i) => (
            <motion.div key={tier.name}
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.1 }}
              className="relative p-8"
              style={{
                background: i === 2 ? `${tier.color}08` : i === 1 ? (isDark ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.015)") : (isDark ? "rgba(255,255,255,0.01)" : "rgba(0,0,0,0.005)"),
                borderRight: i < 2 ? (isDark ? "1px solid rgba(255,255,255,0.06)" : "1px solid rgba(0,0,0,0.06)") : undefined
              }}>

              {/* Top bar */}
              <div className="h-0.5 rounded-full mb-6 -mx-8 -mt-8 rounded-t-none"
                style={{ background: `linear-gradient(90deg, ${tier.color}, transparent)` }} />

              <div className="text-[10px] font-bold uppercase tracking-widest mb-1" style={{ color: tier.color }}>
                {tierDicts[i].tag}
              </div>
              <div className="font-serif text-2xl font-bold text-slate-900 dark:text-white mb-4">{tier.name}</div>

              {/* Reach bar */}
              <div className="mb-6">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-[9px] text-slate-500 dark:text-white/30 uppercase tracking-widest">{t.membership.reachLabel}</span>
                  <span className="text-[10px] font-bold" style={{ color: tier.color }}>{tier.reach}%</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ background: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)" }}>
                  <motion.div className="h-full rounded-full"
                    style={{ background: `linear-gradient(90deg, ${tier.color}, #1cac78)` }}
                    initial={{ width: 0 }}
                    whileInView={{ width: `${tier.reach}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 1.2, ease: "easeOut", delay: i * 0.15 }} />
                </div>
              </div>

              {/* Active tools */}
              <div className="space-y-2 mb-4">
                {tier.tools.map(tool => (
                  <div key={tool} className="flex items-center gap-2 text-xs text-slate-700 dark:text-white/65">
                    <div className="w-4 h-4 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: `${tier.color}15` }}>
                      <svg className="w-2.5 h-2.5" fill="none" stroke={tier.color} strokeWidth="3" viewBox="0 0 24 24">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </div>
                    {tool}
                  </div>
                ))}
              </div>

              {/* Locked tools */}
              {tier.locked.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-white/06">
                  {tier.locked.map(tool => (
                    <div key={tool} className="flex items-center gap-2 text-xs text-slate-400 dark:text-white/18">
                      <div className="w-4 h-4 rounded-full border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0">
                        <svg className="w-2 h-2" fill="none" stroke={isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.3)"} strokeWidth="2.5" viewBox="0 0 24 24">
                          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                      </div>
                      {tool}
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          ))}
        </div>

        <motion.p className="text-center text-[11px] text-white/18 mt-5"
          initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>
          {t.membership.footer}
        </motion.p>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────
   BROADCAST REACH — Signal propagation visual
───────────────────────────────────────────────────────── */
function BroadcastSection() {
  const { theme } = useUser();
  const isDark = theme === "dark";
  const t = usePageDict(pageDictionaries);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(".broadcast-wave", {
        scaleX: 4, scaleY: 2.5, opacity: 0, duration: 3, ease: "power1.out",
        repeat: -1, stagger: 0.6, transformOrigin: "center center",
        scrollTrigger: { trigger: svgRef.current!, start: "top 70%" },
      });
      gsap.fromTo(".broadcast-line", { strokeDashoffset: 400 }, {
        strokeDashoffset: 0, duration: 1.5, ease: "power2.out",
        stagger: 0.12,
        scrollTrigger: { trigger: svgRef.current!, start: "top 70%", once: true },
      });
    }, svgRef);
    return () => ctx.revert();
  }, []);

  const audienceLabels = t.broadcast.audiences;
  const audiences = [
    { label: audienceLabels[0], x: 60, y: 90 },
    { label: audienceLabels[1], x: 460, y: 90 },
    { label: audienceLabels[2], x: 60, y: 220 },
    { label: audienceLabels[3], x: 460, y: 220 },
    { label: audienceLabels[4], x: 60, y: 350 },
    { label: audienceLabels[5], x: 460, y: 350 },
  ];

  return (
    <section className="relative py-24 bg-slate-50 dark:bg-slate-950 overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-16 bg-white dark:bg-black"
        style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 0)" }} />

      <div className="max-w-7xl mx-auto px-6 lg:px-8 pt-6">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <motion.div initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
            <div className="inline-flex items-center gap-2 mb-5 text-[10px] font-bold uppercase tracking-widest"
              style={{ color: "#0177cf" }}>
              <div className="w-8 h-px" style={{ background: "#0177cf" }} />
              {t.broadcast.eyebrow}
            </div>
            <h2 className="font-serif text-4xl md:text-5xl font-bold text-slate-900 dark:text-white leading-tight mb-6">
              {t.broadcast.headingLine1}<br />
              <span style={{ background: "linear-gradient(100deg, var(--brand), #1cac78)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                {t.broadcast.headingLine2}
              </span>
            </h2>
            <p className="text-slate-600 dark:text-white/40 text-sm leading-relaxed mb-10">
              {t.broadcast.paragraph}
            </p>
            <div className="grid grid-cols-2 gap-4">
              {[
                { val: <Counter to={340} suffix="%" />, label: t.broadcast.stats[0].label },
                { val: <Counter to={12400} suffix="+" />, label: t.broadcast.stats[1].label },
                { val: <Counter to={89} suffix="%" />, label: t.broadcast.stats[2].label },
                { val: <Counter to={3} suffix="x" />, label: t.broadcast.stats[3].label },
              ].map((stat, i) => (
                <motion.div key={i} className="glass rounded-lg p-4"
                  initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }} transition={{ delay: i * 0.08 }}>
                  <div className="font-serif text-2xl font-bold mb-1"
                    style={{ background: "linear-gradient(100deg, var(--brand), #1cac78)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                    {stat.val}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-white/30">{stat.label}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Broadcast SVG */}
          <div>
            <svg ref={svgRef} viewBox="0 0 600 460" className="w-full">
              <defs>
                <radialGradient id="broadcastCenter" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#0177cf" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#014a80" stopOpacity="0.5" />
                </radialGradient>
              </defs>

              {/* Broadcast waves (rectangles) */}
              {[60, 100, 140].map((r, i) => (
                <rect key={i} className="broadcast-wave"
                  x={300 - r * 0.7} y={220 - r * 0.45} width={r * 1.4} height={r * 0.9}
                  rx="8" fill="none" stroke="#0177cf" strokeWidth="1.5" opacity="0.4"
                  style={{ transformOrigin: "300px 220px" }} />
              ))}

              {/* Signal lines to audiences */}
              {audiences.map((aud, i) => (
                <line key={i} className="broadcast-line"
                  x1="300" y1="220" x2={aud.x + 40} y2={aud.y + 18}
                  stroke="#0177cf" strokeWidth="1" strokeOpacity="0.2"
                  strokeDasharray="400" strokeDashoffset="400" />
              ))}

              {/* Audience nodes */}
              {audiences.map((aud, i) => (
                <g key={i}>
                  <rect x={aud.x} y={aud.y} width="80" height="36" rx="8"
                    fill="rgba(1,119,207,0.08)" stroke="rgba(1,119,207,0.2)" strokeWidth="1" />
                  <text x={aud.x + 40} y={aud.y + 22} textAnchor="middle"
                    fill={isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.6)"} fontSize="9" fontFamily="Inter, sans-serif" fontWeight="600">
                    {aud.label}
                  </text>
                </g>
              ))}

              {/* Center */}
              <rect x="245" y="190" width="110" height="60" rx="12"
                fill="url(#broadcastCenter)" />
              <text x="300" y="215" textAnchor="middle" fill="white"
                fontSize="8" fontWeight="800" fontFamily="Inter, sans-serif" letterSpacing="0.06em">{t.broadcast.center.title}</text>
              <text x="300" y="230" textAnchor="middle" fill="rgba(255,255,255,0.7)"
                fontSize="7" fontFamily="Inter, sans-serif">{t.broadcast.center.subtitle}</text>
              <rect x="245" y="190" width="110" height="60" rx="12"
                fill="none" stroke={isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.15)"} strokeWidth="1" />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────
   FINAL CTA — Diagonal split
───────────────────────────────────────────────────────── */
function FinalCTA() {
  const { theme } = useUser();
  const isDark = theme === "dark";
  const t = usePageDict(pageDictionaries);

  return (
    <section className="relative overflow-hidden">
      {/* Two-color diagonal split */}
      <div className="grid lg:grid-cols-2 min-h-[520px]">

        {/* Left — Dark with headline */}
        <div className="relative flex flex-col justify-center px-12 py-24 bg-white dark:bg-black overflow-hidden">
          {/* Diagonal clip so right panel overlaps */}
          <div className="absolute top-0 right-0 bottom-0 w-24 hidden lg:block"
            style={{ background: "linear-gradient(135deg, var(--brand), #5522ad)", clipPath: "polygon(100% 0, 0 50%, 100% 100%)" }} />

          <div className="relative z-10 max-w-sm">
            {/* Particle dots */}
            {Array(12).fill(0).map((_, i) => (
              <motion.div key={i} className="absolute w-1 h-1 rounded-full"
                style={{ left: `${(i * 8) % 90}%`, top: `${(i * 13) % 90}%`, background: "#0177cf", opacity: 0.3 }}
                animate={{ opacity: [0.1, 0.5, 0.1], scale: [1, 1.5, 1] }}
                transition={{ duration: 3 + i * 0.4, repeat: Infinity, delay: i * 0.3 }} />
            ))}
            <motion.div className="flex items-center gap-2 mb-6"
              initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }} transition={{ duration: 0.6 }}>
              <div className="w-8 h-px bg-slate-200 dark:bg-white/20" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-white/30">{t.finalCta.eyebrow}</span>
            </motion.div>
            <motion.h2 className="font-serif text-4xl lg:text-5xl font-bold text-slate-900 dark:text-white leading-[0.95] mb-6"
              initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ duration: 0.7, delay: 0.1 }}>
              {t.finalCta.headingLine1}<br />{t.finalCta.headingLine2}<br />
              <span style={{ background: "linear-gradient(100deg, var(--brand), #1cac78)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
                {t.finalCta.headingLine3}
              </span>
            </motion.h2>
            <motion.p className="text-slate-600 dark:text-white/35 text-sm leading-relaxed"
              initial={{ opacity: 0 }} whileInView={{ opacity: 1 }}
              viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.3 }}>
              {t.finalCta.paragraph}
            </motion.p>
          </div>
        </div>

        {/* Right — Blue gradient with CTAs */}
        <div className="relative flex flex-col justify-center px-12 py-24 overflow-hidden"
          style={{ background: "linear-gradient(135deg, var(--brand), #5522ad)" }}>
          {/* Pattern */}
          <svg className="absolute inset-0 w-full h-full opacity-[0.08]" preserveAspectRatio="xMidYMid slice">
            {Array(10).fill(0).map((_, i) => (
              <line key={i} x1={`${i * 11}%`} y1="0" x2={`${i * 11 + 5}%`} y2="100%"
                stroke="white" strokeWidth="1" />
            ))}
          </svg>

          <div className="relative z-10 max-w-sm">
            <motion.div className="space-y-3 mb-8"
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.2 }}>
              {t.finalCta.list.map((item) => (
                <div key={item} className="flex items-center gap-3 text-sm text-white/75">
                  <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                    style={{ background: "rgba(255,255,255,0.15)" }}>
                    <svg className="w-3 h-3" fill="none" stroke="white" strokeWidth="3" viewBox="0 0 24 24">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  {item}
                </div>
              ))}
            </motion.div>

            <motion.div className="space-y-3"
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.4 }}>
              <a href="#tools" className="w-full flex items-center justify-center gap-2 px-8 py-4 rounded-lg text-sm font-bold bg-white text-slate-900 hover:bg-white/90 transition-all shadow-lg group">
                {t.finalCta.ctaPrimary}
                <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
                </svg>
              </a>
              <a href="#visibility" className="w-full flex items-center justify-center gap-2 px-8 py-4 rounded-lg text-sm font-bold border border-white/25 text-white/75 hover:bg-white/10 transition-all">
                {t.finalCta.ctaSecondary}
              </a>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────
   ROOT
───────────────────────────────────────────────────────── */
export default function GrowWithBOZClient() {
  return (
    <main className="editorial marketing-page relative overflow-x-hidden">
      <HeroSection />
      <PlatformMapSection />
      <FeatureExplorer />
      <ImpactSection />
      <MembershipStrip />
      <BroadcastSection />
      <FinalCTA />
    </main>
  );
}
