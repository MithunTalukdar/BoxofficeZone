"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/* ════════════════════════════════════════════
   MICRO ICONS
════════════════════════════════════════════ */
type IP = { className?: string; style?: React.CSSProperties };
const Ic = {
  Arrow: ({ className = "w-4 h-4", style }: IP) => (
    <svg className={className} style={style} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
    </svg>
  ),
  ArrowUpRight: ({ className = "w-4 h-4", style }: IP) => (
    <svg className={className} style={style} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <line x1="7" y1="17" x2="17" y2="7" /><polyline points="7 7 17 7 17 17" />
    </svg>
  ),
  Check: ({ className = "w-4 h-4", style }: IP) => (
    <svg className={className} style={style} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  ChevronRight: ({ className = "w-4 h-4", style }: IP) => (
    <svg className={className} style={style} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  ),
};

/* ════════════════════════════════════════════
   FLOATING DESIGN CANVAS — Hero Visual
════════════════════════════════════════════ */
function DesignCanvas() {
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Staggered float animations on each card
      // const cards = canvasRef.current?.querySelectorAll(".canvas-card");
      // cards?.forEach((card, i) => {
      //   const dir = i % 2 === 0 ? -10 : 10;
      //   gsap.to(card, {
      //     y: dir,
      //     duration: 3 + i * 0.4,
      //     repeat: -1,
      //     yoyo: true,
      //     ease: "sine.inOut",
      //     delay: i * 0.5,
      //   });
      // });
      // Pulse dots
      gsap.to(".canvas-dot", {
        scale: 1.5, opacity: 0.4, duration: 1.5,
        repeat: -1, yoyo: true, ease: "sine.inOut",
        stagger: 0.3,
      });
      // Scan line
      gsap.to(".canvas-scan", {
        y: "100%", duration: 3, repeat: -1, ease: "none",
        repeatDelay: 1.5,
      });
    }, canvasRef);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={canvasRef} className="relative w-full h-full min-h-[520px] select-none">
      {/* Canvas frame */}
      <div
        className="absolute inset-4 rounded-2xl overflow-hidden border border-slate-200/60 dark:border-slate-700/40"
        style={{ background: "linear-gradient(135deg, rgba(1,119,207,0.03) 0%, rgba(28,172,120,0.02) 100%)" }}
      >
        {/* Dot grid */}
        <svg className="absolute inset-0 w-full h-full opacity-[0.15]" style={{ backgroundImage: "radial-gradient(circle, #0177cf 1px, transparent 1px)", backgroundSize: "24px 24px" }} />

        {/* Scan line */}
        <div className="canvas-scan absolute top-0 left-0 right-0 h-16 pointer-events-none" style={{ background: "linear-gradient(180deg, transparent, rgba(1,119,207,0.04), transparent)" }} />

        {/* Ruler marks */}
        <div className="absolute top-0 left-0 right-0 h-6 flex" style={{ background: "rgba(1,119,207,0.04)" }}>
          {Array(20).fill(0).map((_, i) => (
            <div key={i} className="flex-1 border-r border-slate-200/30 dark:border-slate-700/20 relative">
              {i % 5 === 0 && <span className="absolute top-0.5 left-1 text-[7px] text-slate-300 dark:text-slate-700 font-mono">{i * 10}</span>}
            </div>
          ))}
        </div>
        <div className="absolute top-6 left-0 bottom-0 w-6 flex flex-col" style={{ background: "rgba(1,119,207,0.04)" }}>
          {Array(20).fill(0).map((_, i) => (
            <div key={i} className="flex-1 border-b border-slate-200/30 dark:border-slate-700/20" />
          ))}
        </div>

        {/* === FLOATING DESIGN ASSET CARDS === */}

        {/* Brand Color Palette */}
        <div className="canvas-card absolute" style={{ top: "12%", left: "10%" }}>
          <div className="glass rounded-lg p-3 shadow-lg w-44">
            <div className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-2">Brand Palette</div>
            <div className="flex gap-1.5">
              {["#0177cf", "#014a80", "#1cac78", "#e22635", "#1a2744", "#f8fafc"].map((c) => (
                <div key={c} className="flex-1 h-8 rounded-md shadow-sm" style={{ background: c }} />
              ))}
            </div>
            <div className="mt-2 text-[8px] text-slate-400 font-mono">6 brand colors</div>
          </div>
        </div>

        {/* Logo sketch */}
        <div className="canvas-card absolute" style={{ top: "8%", right: "8%", animationDelay: "0.8s" }}>
          <div className="glass rounded-lg p-4 shadow-lg w-36">
            <div className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-3">Logo</div>
            <div
              className="w-full h-14 rounded-lg flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, var(--brand), #5522ad)" }}
            >
              <svg className="w-8 h-8" viewBox="0 0 32 32" fill="none">
                <polygon points="16 4 28 28 4 28" stroke="white" strokeWidth="2" strokeLinejoin="round" />
                <circle cx="16" cy="20" r="3" fill="white" />
              </svg>
            </div>
            <div className="mt-2 flex items-center gap-1">
              <Ic.Check className="w-3 h-3 text-emerald-500" />
              <span className="text-[8px] text-emerald-500 font-bold">Approved</span>
            </div>
          </div>
        </div>

        {/* Typography specimen */}
        <div className="canvas-card absolute" style={{ top: "38%", left: "6%" }}>
          <div className="glass rounded-lg p-4 shadow-lg w-52">
            <div className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-2">Typography</div>
            <div className="font-serif text-2xl font-bold text-slate-900 dark:text-white leading-tight">Aa</div>
            <div className="text-[10px] text-slate-500 mt-1">Playfair Display Bold</div>
            <div className="h-px bg-slate-200 dark:bg-slate-700 my-2" />
            <div className="text-sm font-sans font-medium text-slate-700 dark:text-slate-300">Aa</div>
            <div className="text-[10px] text-slate-500">Inter Medium</div>
          </div>
        </div>

        {/* Poster mockup */}
        <div className="canvas-card absolute" style={{ top: "32%", right: "6%", animationDelay: "1.2s" }}>
          <div className="rounded-lg shadow-xl overflow-hidden w-28" style={{ height: 160 }}>
            <div className="w-full h-full relative" style={{ background: "linear-gradient(160deg, #1a2744, var(--brand))" }}>
              <div className="absolute inset-0 flex flex-col justify-end p-3">
                <div className="text-white font-serif text-xs font-bold leading-tight">CINE ARTS</div>
                <div className="text-white/60 text-[8px] mt-0.5">Film Festival 2026</div>
                <div
                  className="mt-2 text-center py-1 rounded text-[7px] font-bold text-white"
                  style={{ background: "rgba(255,255,255,0.15)" }}
                >
                  OFFICIAL SELECTION
                </div>
              </div>
              {/* Geometric decoration */}
              <div className="absolute top-3 right-3 w-8 h-8 rounded-full border-2 border-white/20" />
              <div className="absolute top-6 right-6 w-4 h-4 rounded-full border border-white/30" />
            </div>
          </div>
          <div className="mt-1.5 text-[8px] text-slate-400 text-center">Festival Poster</div>
        </div>

        {/* Website preview */}
        <div className="canvas-card absolute" style={{ bottom: "8%", left: "12%", animationDelay: "0.4s" }}>
          <div className="glass rounded-lg overflow-hidden shadow-lg w-56">
            <div className="flex items-center gap-1.5 px-3 py-2 border-b border-slate-200/50 dark:border-slate-700/30" style={{ background: "rgba(1,119,207,0.04)" }}>
              <div className="w-2 h-2 rounded-full bg-red/50" />
              <div className="w-2 h-2 rounded-full bg-amber-400/50" />
              <div className="w-2 h-2 rounded-full bg-emerald-400/50" />
              <div className="flex-1 mx-2 px-2 py-0.5 rounded bg-white/50 dark:bg-slate-800/50 text-[7px] text-slate-400 font-mono">festivalname.com</div>
            </div>
            <div className="p-3" style={{ background: "linear-gradient(135deg, rgba(1,119,207,0.06), transparent)" }}>
              <div className="h-8 rounded mb-2" style={{ background: "linear-gradient(90deg, var(--brand), #1cac78)", opacity: 0.8 }} />
              <div className="space-y-1">
                <div className="h-1.5 rounded bg-slate-200 dark:bg-slate-700 w-full" />
                <div className="h-1.5 rounded bg-slate-200 dark:bg-slate-700 w-3/4" />
                <div className="h-1.5 rounded bg-slate-200 dark:bg-slate-700 w-1/2" />
              </div>
            </div>
          </div>
        </div>

        {/* Video label */}
        <div className="canvas-card absolute" style={{ bottom: "12%", right: "10%", animationDelay: "1.8s" }}>
          <div className="glass rounded-lg p-3 shadow-lg w-40">
            <div className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mb-2">Promo Video</div>
            <div
              className="w-full h-16 rounded-lg flex items-center justify-center relative overflow-hidden"
              style={{ background: "linear-gradient(135deg, #0a0a0a, #1a2744)" }}
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ background: "rgba(1,119,207,0.8)" }}
              >
                <svg className="w-4 h-4" fill="white" viewBox="0 0 24 24">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
              </div>
              <div className="absolute bottom-1 right-2 text-[8px] text-white/40 font-mono">00:30</div>
            </div>
            <div className="mt-2 flex gap-1">
              <div className="h-1 rounded-full flex-1" style={{ background: "#0177cf" }} />
              <div className="h-1 rounded-full flex-1 bg-slate-200 dark:bg-slate-700" />
              <div className="h-1 rounded-full flex-1 bg-slate-200 dark:bg-slate-700" />
            </div>
          </div>
        </div>

        {/* Floating accent dots */}
        {[
          { top: "22%", left: "32%", color: "#0177cf" },
          { top: "58%", left: "48%", color: "#1cac78" },
          { top: "18%", left: "62%", color: "#a855f7" },
          { top: "70%", left: "35%", color: "#e22635" },
          { top: "45%", left: "72%", color: "#f59e0b" },
        ].map((dot, i) => (
          <div
            key={i}
            className="canvas-dot absolute w-2 h-2 rounded-full"
            style={{ top: dot.top, left: dot.left, background: dot.color, opacity: 0.6 }}
          />
        ))}

        {/* Corner label */}
        <div className="absolute bottom-3 right-3 text-[8px] font-mono text-slate-300 dark:text-slate-700 uppercase tracking-widest">
          Creative Artboard
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════
   HERO — Split layout, no node diagram
════════════════════════════════════════════ */
function HeroSection() {
  const headRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const lines = headRef.current?.querySelectorAll(".hero-line");
      if (lines) {
        gsap.fromTo(lines,
          { opacity: 0, y: 60, skewY: 2 },
          { opacity: 1, y: 0, skewY: 0, duration: 1, stagger: 0.12, ease: "power3.out", delay: 0.2 }
        );
      }
    }, headRef);
    return () => ctx.revert();
  }, []);

  return (
    <section className="relative overflow-hidden bg-white dark:bg-black transition-colors duration-300 min-h-screen flex items-center">
      {/* Background texture */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-1/2 h-full" style={{ background: "linear-gradient(135deg, rgba(1,119,207,0.03) 0%, rgba(28,172,120,0.02) 100%)" }} />
        <div className="orb w-[500px] h-[500px] bg-red -top-48 -left-48 opacity-[0.03]" />
      </div>

      <div className="max-w-7xl mx-auto px-6 lg:px-8 w-full pt-24 pb-16">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center min-h-[calc(100vh-160px)]">

          {/* Left: Editorial text stack */}
          <div ref={headRef}>
            {/* Eyebrow */}
            <motion.div
              className="flex items-center gap-3 mb-8"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="w-8 h-px bg-red" />
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-red">
                Creative Services
              </span>
            </motion.div>

            {/* Headline — stacked editorial style */}
            <h1 className="font-serif font-bold leading-[0.95] mb-4 pb-4 overflow-hidden">
              <span className="hero-line block text-5xl md:text-6xl lg:text-6xl text-slate-900 dark:text-white">Get</span>
              <span className="hero-line block text-5xl md:text-6xl lg:text-6xl" style={{
                background: "linear-gradient(135deg, var(--brand), #1cac78)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}>Your Own</span>
              <span className="hero-line block text-5xl md:text-6xl lg:text-6xl text-slate-900 dark:text-white">Design.</span>
            </h1>

            <motion.p
              className="text-slate-500 dark:text-slate-400 text-lg leading-relaxed mb-4 max-w-lg"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.7 }}
            >
              Box Office Zone builds complete visual identities for festival organizers and creators —
              from logos and brand kits to promotional videos and custom websites.
            </motion.p>

            {/* For labels */}
            {/* <motion.div
              className="flex items-center gap-3 mb-10"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.9 }}
            >
              {["Festival Organizers", "Creators"].map((tag, i) => (
                <span
                  key={tag}
                  className="px-3 py-1.5 rounded-full text-xs font-bold border"
                  style={{
                    color: i === 0 ? "#0177cf" : "#1cac78",
                    background: i === 0 ? "rgba(1,119,207,0.06)" : "rgba(28,172,120,0.06)",
                    borderColor: i === 0 ? "rgba(1,119,207,0.2)" : "rgba(28,172,120,0.2)",
                  }}
                >
                  {tag}
                </span>
              ))}
            </motion.div> */}

            <motion.div
              className="flex flex-col sm:flex-row gap-3"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 1 }}
            >
              <a href="#services" className="btn-red px-8 py-4 text-sm font-bold inline-flex items-center gap-2 shadow-lg shadow-red/20 group">
                Explore Services
                <Ic.Arrow className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </a>
              <a href="#contact" className="inline-flex items-center gap-2 px-8 py-4 rounded-md text-sm font-bold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-red/40 hover:text-red transition-all group">
                Start Your Design
                <Ic.ArrowUpRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
              </a>
            </motion.div>

            {/* Stat strip */}
            <motion.div
              className="flex items-center gap-8 mt-12 pt-8 border-t border-slate-100 dark:border-slate-800/60"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 1.2 }}
            >
              {[["7+", "Service Types"], ["100%", "Custom Work"], ["48h", "First Draft"]].map(([v, l]) => (
                <div key={l}>
                  <div className="text-2xl font-serif font-bold text-gradient">{v}</div>
                  <div className="text-[10px] uppercase tracking-widest text-slate-400 mt-0.5">{l}</div>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right: Design canvas */}
          <motion.div
            className="relative h-[520px]"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1, delay: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <DesignCanvas />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════
   WHO IS IT FOR — Full-bleed split panels
════════════════════════════════════════════ */
function ForWhomSection() {
  return (
    <section className="relative overflow-hidden">
      {/* Diagonal section divider top */}
      <div className="absolute top-0 left-0 right-0 h-16 bg-white dark:bg-black z-10" style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 0)" }} />

      <div className="grid lg:grid-cols-2 min-h-[420px]">
        {/* Organizer panel */}
        <motion.div
          className="relative flex flex-col justify-center px-12 py-20 lg:py-28"
          style={{ background: "linear-gradient(135deg, var(--brand), #5522ad)" }}
          initial={{ opacity: 0, x: -50 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Background pattern */}
          <svg className="absolute inset-0 w-full h-full opacity-[0.06]" preserveAspectRatio="xMidYMid slice">
            {Array(8).fill(0).map((_, i) => (
              <line key={i} x1={`${i * 14}%`} y1="0" x2={`${i * 14 + 7}%`} y2="100%" stroke="white" strokeWidth="1" />
            ))}
          </svg>

          <div className="relative z-10 max-w-sm">
            <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/50 mb-4">For</div>
            <h2 className="font-serif text-4xl lg:text-5xl font-bold text-white mb-5 leading-tight">
              Festival<br />Organizers
            </h2>
            <p className="text-white/65 text-base leading-relaxed mb-8">
              Build a festival brand that creators, juries, and audiences
              immediately recognize as world-class.
            </p>
            <ul className="space-y-3 mb-10">
              {["Festival visual identity", "Custom festival website", "Promotional posters", "Cover banners", "Promo videos"].map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm text-white/80">
                  <div className="w-4 h-4 rounded-full border border-white/30 flex items-center justify-center shrink-0">
                    <Ic.Check className="w-2.5 h-2.5 text-white" />
                  </div>
                  {item}
                </li>
              ))}
            </ul>
            <a href="#services" className="inline-flex items-center gap-2 text-sm font-bold text-white border-b border-white/40 pb-0.5 hover:border-white transition-colors group">
              View Organizer Services <Ic.Arrow className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </a>
          </div>
        </motion.div>

        {/* Creator panel */}
        <motion.div
          className="relative flex flex-col justify-center px-12 py-20 lg:py-28 bg-slate-950"
          initial={{ opacity: 0, x: 50 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        >
          {/* Background lines */}
          <svg className="absolute inset-0 w-full h-full opacity-[0.04]" preserveAspectRatio="xMidYMid slice">
            {Array(8).fill(0).map((_, i) => (
              <line key={i} x1="0" y1={`${i * 14}%`} x2="100%" y2={`${i * 14 + 7}%`} stroke="#1cac78" strokeWidth="1" />
            ))}
          </svg>

          <div className="relative z-10 max-w-sm">
            <div className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/30 mb-4">For</div>
            <h2 className="font-serif text-4xl lg:text-5xl font-bold text-white mb-5 leading-tight">
              Creative<br />Professionals
            </h2>
            <p className="text-white/50 text-base leading-relaxed mb-8">
              Establish a visual presence that communicates the quality of
              your work before a single frame is seen.
            </p>
            <ul className="space-y-3 mb-10">
              {["Personal brand identity", "Creator portfolio website", "Showreel & promo videos", "Professional logo", "Presentation artwork"].map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm text-white/60">
                  <div className="w-4 h-4 rounded-full border border-white/15 flex items-center justify-center shrink-0">
                    <Ic.Check className="w-2.5 h-2.5 text-white" />
                  </div>
                  {item}
                </li>
              ))}
            </ul>
            <a href="#services" className="inline-flex items-center gap-2 text-sm font-bold text-white/70 border-b border-white/20 pb-0.5 hover:text-white hover:border-white/50 transition-colors group">
              View Creator Services <Ic.Arrow className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════
   SERVICES — Large editorial numbered list
════════════════════════════════════════════ */
const servicesList = [
  {
    n: "01",
    title: "Brand Kits",
    desc: "A complete brand system: color palettes, type hierarchy, logo variants, icon sets, and usage guidelines. Everything a professional identity requires.",
    tags: ["Colors", "Typography", "Guidelines", "Logo Variants"],
    color: "#0177cf",
    visual: "brand",
  },
  {
    n: "02",
    title: "Logo Design",
    desc: "Distinctive, scalable logos that distill your identity into a single mark. We explore multiple directions before arriving at the definitive mark.",
    tags: ["Primary Logo", "Variants", "Dark & Light", "Vector Files"],
    color: "#1cac78",
    visual: "logo",
  },
  {
    n: "03",
    title: "Posters & Promotional Artwork",
    desc: "Cinematic key art and festival posters that command attention — from official selection laurels to theatrical one-sheets.",
    tags: ["Key Art", "A2 / A3", "Digital", "Print-Ready"],
    color: "#a855f7",
    visual: "poster",
  },
  {
    n: "04",
    title: "Cover Photos & Banners",
    desc: "Professional cover imagery optimized for every platform — social covers, email headers, press kit materials, and digital billboards.",
    tags: ["Social Covers", "Email Headers", "Press Kits", "All Sizes"],
    color: "#6083c4",
    visual: "banner",
  },
  {
    n: "05",
    title: "Promotional Videos",
    desc: "Short-form cinematic reels — announcement trailers, submission highlight videos, festival atmosphere reels, and creator showreels.",
    tags: ["Trailers", "Showreels", "30s / 60s", "Social Formats"],
    color: "#e22635",
    visual: "video",
  },
  {
    n: "06",
    title: "Festival Websites",
    desc: "Custom festival websites with submission forms, lineup pages, jury profiles, sponsor sections, ticket integration, and results archives.",
    tags: ["Submissions", "Schedule", "Tickets", "Responsive"],
    color: "#f59e0b",
    visual: "festweb",
  },
  {
    n: "07",
    title: "Creator Websites",
    desc: "Personal portfolio websites that showcase your films, biography, awards, festival history, and contact — a definitive online home for your work.",
    tags: ["Portfolio", "Filmography", "Awards", "Press"],
    color: "#014a80",
    visual: "creweb",
  },
];

function ServiceVisual({ type, color }: { type: string; color: string }) {
  const visuals: Record<string, React.ReactNode> = {
    brand: (
      <div className="space-y-3">
        <div className="flex gap-2">
          {["#0177cf", "#014a80", "#1cac78", "#e22635"].map((c) => (
            <div key={c} className="flex-1 h-12 rounded-lg shadow-inner" style={{ background: c }} />
          ))}
        </div>
        <div className="glass rounded-lg p-3">
          <div className="font-serif text-xl font-bold text-slate-900 dark:text-white">Aa</div>
          <div className="text-xs text-slate-500 mt-0.5">Playfair Display — Display</div>
          <div className="text-sm text-slate-600 dark:text-slate-400 mt-1">Aa</div>
          <div className="text-xs text-slate-500">Inter — Body</div>
        </div>
      </div>
    ),
    logo: (
      <div className="flex items-center justify-center h-full">
        <div
          className="w-28 h-28 rounded-2xl flex items-center justify-center shadow-xl"
          style={{ background: `linear-gradient(135deg, ${color}, #014a80)` }}
        >
          <svg viewBox="0 0 48 48" className="w-16 h-16" fill="none">
            <polygon points="24 6 42 42 6 42" stroke="white" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="24" cy="33" r="4" fill="white" />
          </svg>
        </div>
      </div>
    ),
    poster: (
      <div className="flex gap-3 h-full items-center justify-center">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="rounded-lg overflow-hidden shadow-lg flex-shrink-0"
            style={{ width: 72, height: 100, background: i === 0 ? "linear-gradient(160deg, #1a2744, var(--brand))" : "linear-gradient(160deg, #0e0e0e, #1a1a2e)" }}
          >
            <div className="w-full h-full p-2 flex flex-col justify-end">
              <div className="text-white text-[8px] font-serif font-bold">CINE ARTS</div>
              <div className="text-white/50 text-[6px] mt-0.5">2026</div>
            </div>
          </div>
        ))}
      </div>
    ),
    banner: (
      <div className="space-y-2 w-full">
        <div className="rounded-lg overflow-hidden" style={{ height: 40, background: `linear-gradient(90deg, ${color}, #1cac78)` }}>
          <div className="h-full flex items-center px-3">
            <span className="text-white text-[9px] font-bold uppercase tracking-widest">Festival Banner — 1200x300</span>
          </div>
        </div>
        <div className="rounded-lg overflow-hidden" style={{ height: 60, background: `linear-gradient(135deg, #1a2744, ${color})` }}>
          <div className="h-full flex items-center justify-center">
            <span className="text-white/60 text-[8px] font-mono">Cover Photo — 1920x1080</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg" style={{ height: 36, background: `${color}20`, border: `1px solid ${color}30` }} />
          <div className="rounded-lg bg-slate-100 dark:bg-slate-800" style={{ height: 36 }} />
        </div>
      </div>
    ),
    video: (
      <div className="relative rounded-lg overflow-hidden shadow-lg" style={{ paddingBottom: "56.25%", background: "linear-gradient(135deg, #080808, #0d1628)" }}>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: `${color}cc` }}>
            <svg className="w-5 h-5" fill="white" viewBox="0 0 24 24">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
          </div>
        </div>
        <div className="absolute bottom-2 left-3 right-3">
          <div className="h-0.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full w-1/3 rounded-full" style={{ background: color }} />
          </div>
        </div>
      </div>
    ),
    festweb: (
      <div className="glass rounded-lg overflow-hidden shadow-lg">
        <div className="flex items-center gap-1.5 px-3 py-2 border-b border-slate-200/40 dark:border-slate-700/30 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="w-2 h-2 rounded-full bg-red/50" />
          <div className="w-2 h-2 rounded-full bg-amber-400/50" />
          <div className="w-2 h-2 rounded-full bg-emerald-400/50" />
          <div className="flex-1 mx-2 px-2 py-0.5 rounded text-[7px] text-slate-400 font-mono bg-white/50 dark:bg-slate-800/50">festivalname.com</div>
        </div>
        <div className="p-3 space-y-1.5">
          <div className="h-6 rounded" style={{ background: `linear-gradient(90deg, ${color}, #1cac78)` }} />
          <div className="grid grid-cols-4 gap-1">
            {["Submit", "Schedule", "Jury", "Tickets"].map((t) => (
              <div key={t} className="rounded py-1 text-center bg-slate-100 dark:bg-slate-800">
                <span className="text-[7px] text-slate-500">{t}</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-1 mt-1">
            {["248", "18", "6"].map((v, i) => (
              <div key={i} className="glass rounded p-1.5 text-center">
                <div className="text-xs font-bold text-gradient">{v}</div>
                <div className="text-[7px] text-slate-400">{["Films", "Countries", "Cats"][i]}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    creweb: (
      <div className="glass rounded-lg overflow-hidden shadow-lg">
        <div className="p-4 text-center" style={{ background: "linear-gradient(160deg, rgba(1,119,207,0.08), transparent)" }}>
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800 mx-auto mb-2 flex items-center justify-center">
            <svg className="w-6 h-6 text-slate-400" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
            </svg>
          </div>
          <div className="text-xs font-bold text-slate-900 dark:text-white">Sofia Marlowe</div>
          <div className="text-[9px] text-slate-500">Creator</div>
        </div>
        <div className="p-4 space-y-1.5">
          {["Echoes of Light", "The Coast", "Resonance"].map((film) => (
            <div key={film} className="flex items-center gap-2 justify-between py-1 px-2 glass rounded text-[9px]">
              <span className="text-slate-600 dark:text-slate-400">{film}</span>
              <span className="text-emerald-500 font-bold"> Official</span>
            </div>
          ))}
        </div>
      </div>
    ),
  };

  return (
    <div className="h-full flex items-center">
      {visuals[type] || null}
    </div>
  );
}

function ServicesSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const active = servicesList[activeIdx];

  // ── Scroll-pin logic ─────────────────────────────────────────────
  // Each service gets 400px of scroll distance — slow and deliberate.
  // Total extra scroll = numServices * 400px beyond the section height.
  const STEP_PX = 350; // scroll pixels allocated per service

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const sticky = stickyRef.current;
    if (!wrapper || !sticky) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: wrapper,
        start: "top top",
        end: () => `+=${servicesList.length * STEP_PX}`,
        pin: sticky,
        pinSpacing: true,
        scrub: false,
        anticipatePin: 1,
        onUpdate(self) {
          // Use a bucketed threshold — each service occupies exactly 1/N of progress
          // with a small dead-zone at the boundary so fast scrollers don't skip.
          const total = servicesList.length;
          const bucket = 1 / total;
          // Clamp to avoid going past last index at progress=1
          const raw = Math.min(self.progress / bucket, total - 0.001);
          const idx = Math.floor(raw);
          setActiveIdx(idx);

          // Progress bar fill
          if (progressBarRef.current) {
            progressBarRef.current.style.width = `${self.progress * 100}%`;
          }
        },
      });

      // Entrance animation for rows (run once, not inside pin)
      const rows = wrapper.querySelectorAll(".service-row");
      rows.forEach((row, i) => {
        gsap.fromTo(row,
          { opacity: 0, x: -24 },
          {
            opacity: 1, x: 0, duration: 0.55, ease: "power2.out",
            scrollTrigger: { trigger: wrapper, start: "top 80%", once: true },
            delay: i * 0.04,
          }
        );
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    // ── Outer wrapper — tall enough to give scroll room ──────────────
    <div
      ref={wrapperRef}
      id="services"
      className="relative bg-white dark:bg-black"
    >
      <div className="orb w-[600px] h-[600px] bg-red top-0 -right-64 pointer-events-none" style={{ opacity: 0.025 }} />

      {/* ── Sticky panel ───────────────────────────────────────────── */}
      <div ref={stickyRef} className="top-0 left-0 right-0 w-full min-h-screen flex flex-col justify-center relative z-10">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 w-full py-20">

          {/* Section header */}
          <div className="mb-12">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-px bg-red" />
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-red">What We Create</span>
            </div>
            <div className="flex items-end justify-between gap-6 flex-wrap">
              <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold text-slate-900 dark:text-white leading-tight">
                Every Asset Your<br />Identity Needs
              </h2>
              {/* Scroll hint */}
              <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 dark:text-slate-600 font-medium pb-2">
                <svg className="w-3.5 h-3.5 animate-bounce" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
                Scroll to explore
              </div>
            </div>
            {/* Progress bar */}
            <div className="mt-5 h-px bg-slate-100 dark:bg-slate-900 rounded-full overflow-hidden max-w-sm">
              <div
                ref={progressBarRef}
                className="h-full rounded-full transition-all duration-150"
                style={{ width: "0%", background: `linear-gradient(90deg, ${active.color}, #1cac78)` }}
              />
            </div>
          </div>

          {/* Main grid */}
          <div className="grid lg:grid-cols-[1fr_360px] gap-10 items-start">

            {/* Left: Accordion list */}
            <div className="divide-y divide-slate-100 dark:divide-slate-900">
              {servicesList.map((service, i) => {
                const isActive = activeIdx === i;
                const isPast = i < activeIdx;
                return (
                  <div
                    key={service.n}
                    className={`service-row transition-all duration-700 ${isActive ? "opacity-100" : isPast ? "opacity-25" : "opacity-35"
                      }`}
                  >
                    <div className="py-4 flex items-start gap-5">
                      {/* Number + active dot */}
                      <div className="w-12 shrink-0 flex flex-col items-center gap-2 mt-1">
                        <span
                          className="font-serif text-2xl font-bold transition-all duration-500 leading-none"
                          style={{ color: isActive ? service.color : undefined }}
                        >
                          {service.n}
                        </span>
                        {isActive && (
                          <motion.div
                            className="w-1 h-1 rounded-full"
                            style={{ background: service.color }}
                            layoutId="service-dot"
                            transition={{ type: "spring", stiffness: 380, damping: 28 }}
                          />
                        )}
                      </div>

                      <div className="flex-1 overflow-hidden">
                        {/* Title row */}
                        <div className="flex items-center justify-between">
                          <h3
                            className="font-bold text-base md:text-lg text-slate-900 dark:text-white transition-colors duration-300"
                            style={isActive ? { color: service.color } : undefined}
                          >
                            {service.title}
                          </h3>
                          <motion.div
                            animate={{ rotate: isActive ? 90 : 0, opacity: isActive ? 1 : 0.3 }}
                            transition={{ duration: 0.3 }}
                          >
                            <Ic.ChevronRight className="w-4 h-4 text-slate-400" style={isActive ? { color: service.color } : undefined} />
                          </motion.div>
                        </div>

                        {/* Expanded content — only active */}
                        <AnimatePresence initial={false}>
                          {isActive && (
                            <motion.div
                              key={service.n + "-body"}
                              initial={{ opacity: 0, height: 0, y: -8 }}
                              animate={{ opacity: 1, height: "auto", y: 0 }}
                              exit={{ opacity: 0, height: 0, y: -4 }}
                              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                              className="overflow-hidden"
                            >
                              <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mt-2 mb-3 max-w-lg">
                                {service.desc}
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {service.tags.map((tag, ti) => (
                                  <motion.span
                                    key={tag}
                                    initial={{ opacity: 0, scale: 0.85 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: ti * 0.06, duration: 0.3 }}
                                    className="px-2.5 py-1 rounded-full text-[10px] font-bold"
                                    style={{
                                      background: `${service.color}10`,
                                      color: service.color,
                                      border: `1px solid ${service.color}22`,
                                    }}
                                  >
                                    {tag}
                                  </motion.span>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: Live preview — desktop sticky */}
            <div className="hidden lg:block">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.n}
                  className="rounded-2xl overflow-hidden shadow-2xl border"
                  style={{ borderColor: `${active.color}18` }}
                  initial={{ opacity: 0, y: 24, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -12, scale: 0.98 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  {/* Coloured top bar */}
                  <div
                    className="h-1"
                    style={{ background: `linear-gradient(90deg, ${active.color}, #1cac78)` }}
                  />
                  <div className="glass p-6">
                    {/* Service label */}
                    <div className="flex items-center justify-between mb-5">
                      <div
                        className="text-[9px] font-bold uppercase tracking-[0.18em]"
                        style={{ color: active.color }}
                      >
                        {active.n} — {active.title}
                      </div>
                      <motion.div
                        className="w-2 h-2 rounded-full"
                        style={{ background: active.color }}
                        animate={{ scale: [1, 1.4, 1], opacity: [0.6, 1, 0.6] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      />
                    </div>

                    {/* Visual */}
                    <div className="h-52 mb-5">
                      <ServiceVisual type={active.visual} color={active.color} />
                    </div>

                    {/* Description */}
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {active.desc}
                      </p>
                    </div>

                    {/* Step indicator dots */}
                    <div className="flex gap-1.5 mt-4">
                      {servicesList.map((s, i) => (
                        <div
                          key={s.n}
                          className="h-1 rounded-full transition-all duration-400"
                          style={{
                            width: activeIdx === i ? "24px" : "6px",
                            background: activeIdx === i ? active.color : "rgba(0,0,0,0.1)",
                            opacity: activeIdx === i ? 1 : 0.3,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════
   PROCESS — Large vertical steps, dark bg
════════════════════════════════════════════ */
const processSteps = [
  {
    n: "01",
    title: "Choose Your Service",
    body: "Select from our suite of creative services — or tell us what you need. We handle everything from a single logo to an entire brand ecosystem.",
    color: "#0177cf",
  },
  {
    n: "02",
    title: "Share Your Vision",
    body: "Share references, describe your aesthetic, and tell us the story you want your brand to tell. We listen carefully before we create.",
    color: "#1cac78",
  },
  {
    n: "03",
    title: "Design Creation",
    body: "Our design team crafts your assets with precision, creativity, and deep understanding of the film and creative industry.",
    color: "#a855f7",
  },
  {
    n: "04",
    title: "Review & Refine",
    body: "You review, provide feedback, and we refine. We iterate until every element perfectly captures your identity.",
    color: "#f59e0b",
  },
  {
    n: "05",
    title: "Ready to Launch",
    body: "Receive all final files in production-ready formats. Your complete identity, delivered.",
    color: "#e22635",
  },
];

function ProcessSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const steps = sectionRef.current?.querySelectorAll(".proc-step");
      steps?.forEach((step, i) => {
        gsap.fromTo(step,
          { opacity: 0, y: 50 },
          {
            opacity: 1, y: 0, duration: 0.8, ease: "power3.out",
            scrollTrigger: {
              trigger: step, start: "top 80%",
              toggleActions: "play none none reverse",
            },
          }
        );
      });

      // Animate vertical progress line
      gsap.fromTo(".proc-line",
        { scaleY: 0, transformOrigin: "top center" },
        {
          scaleY: 1, duration: 2, ease: "power2.inOut",
          scrollTrigger: { trigger: sectionRef.current, start: "top 60%" },
        }
      );
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="relative py-28 bg-slate-950 overflow-hidden">
      {/* Top diagonal clip */}
      <div className="absolute top-0 left-0 right-0 h-20 bg-white dark:bg-black" style={{ clipPath: "polygon(0 0, 100% 0, 0 100%)" }} />

      {/* Background texture */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.03]" preserveAspectRatio="xMidYMid slice">
        {Array(10).fill(0).map((_, i) => (
          <line key={i} x1={`${i * 11}%`} y1="0" x2={`${i * 11 + 5}%`} y2="100%" stroke="#0177cf" strokeWidth="1" />
        ))}
      </svg>
      <div className="orb w-[600px] h-[600px] bg-red top-1/2 -translate-y-1/2 -left-64" style={{ opacity: 0.04 }} />

      <div className="max-w-5xl mx-auto px-6 lg:px-8 relative z-10 pt-12">
        <motion.div
          className="mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="w-8 h-px bg-white/20" />
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/40">The Process</span>
          </div>
          <h2 className="font-serif text-4xl md:text-5xl font-bold text-white leading-tight">
            Simple. Clear.<br />
            <span style={{ background: "linear-gradient(135deg, var(--brand), #1cac78)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
              No Surprises.
            </span>
          </h2>
        </motion.div>

        <div className="relative">
          {/* Vertical line */}
          <div className="proc-line absolute left-8 top-0 bottom-0 w-px" style={{ background: "linear-gradient(180deg, var(--brand), #1cac78, #a855f7, #f59e0b, #e22635)" }} />

          <div className="space-y-0">
            {processSteps.map((step, i) => (
              <div key={step.n} className="proc-step pl-20 pb-14 relative last:pb-0">
                {/* Circle */}
                <div
                  className="absolute left-4 w-9 h-9 rounded-full border-2 flex items-center justify-center top-0"
                  style={{ borderColor: step.color, background: `${step.color}15` }}
                >
                  <div className="w-3 h-3 rounded-full" style={{ background: step.color }} />
                </div>

                {/* Content */}
                <div className="group">
                  <div className="flex items-baseline gap-4 mb-2">
                    <span className="font-serif text-5xl font-bold opacity-10 text-white" style={{ lineHeight: 1 }}>
                      {step.n}
                    </span>
                    <h3 className="font-bold text-xl text-white">{step.title}</h3>
                  </div>
                  <p className="text-white/45 text-sm leading-relaxed max-w-lg">{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════
   SHOWCASE STRIP — Horizontal marquee of assets
════════════════════════════════════════════ */
function AssetMarquee() {
  const items = [
    { label: "Brand Kits", color: "#0177cf" },
    { label: "Logo Design", color: "#1cac78" },
    { label: "Posters", color: "#a855f7" },
    { label: "Cover Photos", color: "#6083c4" },
    { label: "Promo Videos", color: "#e22635" },
    { label: "Festival Websites", color: "#f59e0b" },
    { label: "Creator Websites", color: "#014a80" },
    { label: "Brand Kits", color: "#0177cf" },
    { label: "Logo Design", color: "#1cac78" },
    { label: "Posters", color: "#a855f7" },
    { label: "Cover Photos", color: "#6083c4" },
    { label: "Promo Videos", color: "#e22635" },
    { label: "Festival Websites", color: "#f59e0b" },
    { label: "Creator Websites", color: "#014a80" },
  ];

  return (
    <div className="py-10 bg-slate-50 dark:bg-slate-950 border-y border-slate-100 dark:border-slate-900 overflow-hidden">
      <div className="marquee-wrap">
        <div className="marquee-track gap-8">
          {items.map((item, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-3 whitespace-nowrap px-5 py-3 rounded-full font-bold text-sm border"
              style={{ color: item.color, background: `${item.color}08`, borderColor: `${item.color}20` }}
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: item.color }} />
              {item.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════
   FINAL CTA — Large typographic, dark
════════════════════════════════════════════ */
function FinalCTA() {
  const ctaRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const words = ctaRef.current?.querySelectorAll(".cta-word");
      if (words) {
        gsap.fromTo(words,
          { opacity: 0, y: 60 },
          {
            opacity: 1, y: 0, duration: 1, stagger: 0.08, ease: "power3.out",
            scrollTrigger: { trigger: ctaRef.current, start: "top 70%" },
          }
        );
      }
      // Particle field
      const particles = ctaRef.current?.querySelectorAll(".cta-p");
      particles?.forEach((p, i) => {
        gsap.to(p, {
          x: `random(-60, 60)`, y: `random(-60, 60)`,
          opacity: `random(0.1, 0.5)`, scale: `random(0.5, 2)`,
          duration: `random(5, 9)`, repeat: -1, yoyo: true,
          ease: "sine.inOut", delay: i * 0.3,
        });
      });
    }, ctaRef);
    return () => ctx.revert();
  }, []);

  return (
    <section id="contact" ref={ctaRef} className="relative py-40 overflow-hidden bg-black has-dark-hero">
      {/* Gradient accent bar at top */}
      <div className="absolute top-0 left-0 right-0 h-px" style={{ background: "linear-gradient(90deg, transparent, var(--brand), #1cac78, transparent)" }} />

      {/* Floating particles */}
      <div className="absolute inset-0 pointer-events-none">
        {Array(24).fill(0).map((_, i) => (
          <div
            key={i}
            className="cta-p absolute rounded-full"
            style={{
              width: `${1.5 + (i % 3)}px`,
              height: `${1.5 + (i % 3)}px`,
              left: `${(i * 4.2) % 100}%`,
              top: `${(i * 6.7) % 100}%`,
              background: [
                "#0177cf", "#1cac78", "#a855f7", "#e22635", "#f59e0b",
              ][i % 5],
              opacity: 0.2,
            }}
          />
        ))}
      </div>

      {/* Large bg text */}
      <div
        className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden"
        aria-hidden
      >
        <span
          className="font-serif font-bold text-[20vw] leading-none text-center select-none"
          style={{ color: "rgba(255,255,255,0.015)", letterSpacing: "-0.05em" }}
        >
          DESIGN
        </span>
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-6 lg:px-8 text-center">

        {/* Large headline — word by word */}
        <h2 className="font-serif font-bold leading-[1.0] mb-6 overflow-hidden">
          {[
            { text: "Everything", gradient: false },
            { text: "Your", gradient: false },
            { text: "Identity", gradient: true },
            { text: "Needs", gradient: false },
          ].map(({ text, gradient }) => (
            <span
              key={text}
              className={`cta-word inline-block mr-[0.2em] text-4xl md:text-6xl lg:text-8xl ${gradient ? "" : "text-white"}`}
              style={gradient ? {
                background: "linear-gradient(135deg, var(--brand), #1cac78)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              } : {}}
            >
              {text}
            </span>
          ))}
          <br />
          {[
            { text: "— In One", white: true },
            { text: "Place.", white: false },
          ].map(({ text, white }) => (
            <span
              key={text}
              className="cta-word inline-block mr-[0.2em] text-4xl md:text-6xl lg:text-8xl"
              style={white ? { color: "rgba(255,255,255,0.85)" } : {
                background: "linear-gradient(135deg, #ffffff, #dbeafe)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              {text}
            </span>
          ))}
        </h2>

        <motion.p
          className="text-white/35 text-lg leading-relaxed max-w-xl mx-auto mb-12"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          From the first logo sketch to the final website launch — Box Office Zone
          builds the visual presence your work deserves.
        </motion.p>

        <motion.div
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.5 }}
        >
          <a
            href="#"
            className="btn-red px-12 py-5 text-base font-bold inline-flex items-center gap-2 shadow-2xl shadow-red/25 group"
          >
            Start Your Design
            <Ic.Arrow className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </a>
          <a
            href="#services"
            className="inline-flex items-center gap-2 px-12 py-5 rounded-md text-base font-bold border border-white/15 text-white/60 hover:border-white/30 hover:text-white/85 transition-all duration-300 group"
          >
            Build Your Website
            <Ic.ArrowUpRight className="w-4 h-4 opacity-50 group-hover:opacity-100 transition-opacity" />
          </a>
        </motion.div>

        {/* Bottom gradient line */}
        <motion.div
          className="flex flex-wrap justify-center gap-x-8 gap-y-2"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.7 }}
        >
          {["Brand Kits", "Logos", "Posters", "Videos", "Websites", "Banners"].map((item) => (
            <span key={item} className="text-xs text-white/25 font-medium">
              {item}
            </span>
          ))}
        </motion.div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-px" style={{ background: "linear-gradient(90deg, transparent, #7135e630, transparent)" }} />
    </section>
  );
}

/* ════════════════════════════════════════════
   ROOT EXPORT
════════════════════════════════════════════ */
export default function CreativeServicesClient() {
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add("visible"); }),
      { threshold: 0.1 }
    );
    document.querySelectorAll(".reveal").forEach(el => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  return (
    <main className="editorial relative overflow-x-hidden">
      <HeroSection />
      <ForWhomSection />
      <AssetMarquee />
      <ServicesSection />
      <ProcessSection />
      <FinalCTA />
    </main>
  );
}
