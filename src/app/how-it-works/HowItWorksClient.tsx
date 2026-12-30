"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { openAuthModal } from "@/lib/auth-modal-events";
import { motion, AnimatePresence } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/howItWorks";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);
}

type IconProps = { className?: string; style?: React.CSSProperties };

const Icon = {
  Building: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18M9 21V9M15 21V9" />
      <rect
        x="6"
        y="6"
        width="2"
        height="2"
        rx="0.5"
        fill="currentColor"
        stroke="none"
      />
      <rect
        x="11"
        y="6"
        width="2"
        height="2"
        rx="0.5"
        fill="currentColor"
        stroke="none"
      />
      <rect
        x="16"
        y="6"
        width="2"
        height="2"
        rx="0.5"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  ),
  Film: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <rect x="2" y="2" width="20" height="20" rx="2.5" />
      <path d="M7 2v20M17 2v20M2 12h20M2 7h5M17 7h5M2 17h5M17 17h5" />
    </svg>
  ),
  Ticket: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M2 9a2 2 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a2 2 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2z" />
      <line x1="9" y1="4" x2="9" y2="20" strokeDasharray="2 2" />
    </svg>
  ),
  Trophy: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  ),
  UserPlus: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <line x1="19" y1="8" x2="19" y2="14" />
      <line x1="16" y1="11" x2="22" y2="11" />
    </svg>
  ),
  Settings: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
  Globe: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  ),
  Inbox: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
    </svg>
  ),
  Scale: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <line x1="12" y1="3" x2="12" y2="21" />
      <path d="M4 9l8-6 8 6M4 15l8 6 8-6" />
      <line x1="4" y1="9" x2="20" y2="9" />
      <line x1="4" y1="15" x2="20" y2="15" />
    </svg>
  ),
  Megaphone: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M3 11v2a7 7 0 0 0 7 7h1" />
      <path d="M11 11V5a9 9 0 0 0 9 9M5 11a7 7 0 0 1 7-7" />
      <path d="M20 5v14" />
      <path d="M4 13h3" />
    </svg>
  ),
  Upload: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <polyline points="16 16 12 12 8 16" />
      <line x1="12" y1="12" x2="12" y2="21" />
      <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
    </svg>
  ),
  Search: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  ),
  Send: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  ),
  Mail: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  ),
  BarChart: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
      <line x1="2" y1="20" x2="22" y2="20" />
    </svg>
  ),
  Award: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </svg>
  ),
  MapPin: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  ),
  Play: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="currentColor"
      viewBox="0 0 24 24"
    >
      <polygon points="5 3 19 12 5 21 5 3" />
    </svg>
  ),
  CreditCard: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <rect x="1" y="4" width="22" height="16" rx="2" />
      <line x1="1" y1="10" x2="23" y2="10" />
    </svg>
  ),
  Users: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Star: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="currentColor"
      viewBox="0 0 24 24"
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  ),
  Zap: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="currentColor"
      viewBox="0 0 24 24"
    >
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  ),
  Check: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      viewBox="0 0 24 24"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Shield: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  Lock: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
  Bell: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  ),
  TrendingUp: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </svg>
  ),
  Cpu: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <rect x="9" y="9" width="6" height="6" />
      <line x1="9" y1="1" x2="9" y2="4" />
      <line x1="15" y1="1" x2="15" y2="4" />
      <line x1="9" y1="20" x2="9" y2="23" />
      <line x1="15" y1="20" x2="15" y2="23" />
      <line x1="20" y1="9" x2="23" y2="9" />
      <line x1="20" y1="14" x2="23" y2="14" />
      <line x1="1" y1="9" x2="4" y2="9" />
      <line x1="1" y1="14" x2="4" y2="14" />
    </svg>
  ),
  Layout: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="9" y1="21" x2="9" y2="9" />
    </svg>
  ),
  Infinity: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M12 12c-2-2.5-4-4-6-4a4 4 0 0 0 0 8c2 0 4-1.5 6-4z" />
      <path d="M12 12c2 2.5 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1.5-6 4z" />
    </svg>
  ),
  Headphones: ({ className = "w-5 h-5", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
      <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
    </svg>
  ),
  Arrow: ({ className = "w-4 h-4", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      viewBox="0 0 24 24"
    >
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  ),
  ChevronDown: ({ className = "w-4 h-4", style }: IconProps) => (
    <svg
      className={className}
      style={style}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      viewBox="0 0 24 24"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  ),
};

/* ════════════════════════════════════════════
   ANIMATED COUNTER — GSAP powered
════════════════════════════════════════════ */
function AnimatedCounter({
  end,
  suffix = "",
}: {
  end: number;
  suffix?: string;
}) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: el,
        start: "top 85%",
        onEnter: () => {
          if (started.current) return;
          started.current = true;
          gsap.to(
            { val: 0 },
            {
              val: end,
              duration: 1.8,
              ease: "power2.out",
              onUpdate: function () {
                setCount(Math.round(this.targets()[0].val));
              },
            },
          );
        },
      });
    });
    return () => ctx.revert();
  }, [end]);

  return (
    <span ref={ref}>
      {count.toLocaleString()}
      {suffix}
    </span>
  );
}

/* ════════════════════════════════════════════
   ECOSYSTEM HUB SVG — GSAP animated
════════════════════════════════════════════ */
function EcosystemHub() {
  const t = usePageDict(pageDictionaries);
  const svgRef = useRef<SVGSVGElement>(null);

  // Stop delayed motion paths before navigation detaches the SVG they target.
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      // Pulse the center hub
      gsap.to(".hub-ring-1", {
        scale: 1.08,
        opacity: 0.3,
        duration: 2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        transformOrigin: "210px 160px",
      });
      gsap.to(".hub-ring-2", {
        scale: 1.12,
        opacity: 0.15,
        duration: 2.8,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        transformOrigin: "210px 160px",
        delay: 0.4,
      });
      // Hub logo glow pulse
      gsap.to(".node-hub", {
        opacity: 0.35,
        scale: 1.1,
        duration: 2.2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        transformOrigin: "210px 160px",
      });
      // Staggered circular chain energy dots animation flowing from one node through BoxOfficeZone to another
      gsap.to(".orbit-dot-1", {
        motionPath: {
          path: "#chain-path-1",
          align: "#chain-path-1",
          alignOrigin: [0.5, 0.5],
          autoRotate: false,
        },
        duration: 4.5,
        repeat: -1,
        ease: "none",
        delay: 0,
      });
      gsap.to(".orbit-dot-2", {
        motionPath: {
          path: "#chain-path-2",
          align: "#chain-path-2",
          alignOrigin: [0.5, 0.5],
          autoRotate: false,
        },
        duration: 4.5,
        repeat: -1,
        ease: "none",
        delay: 1.125,
      });
      gsap.to(".orbit-dot-3", {
        motionPath: {
          path: "#chain-path-3",
          align: "#chain-path-3",
          alignOrigin: [0.5, 0.5],
          autoRotate: false,
        },
        duration: 4.5,
        repeat: -1,
        ease: "none",
        delay: 2.25,
      });
      gsap.to(".orbit-dot-4", {
        motionPath: {
          path: "#chain-path-4",
          align: "#chain-path-4",
          alignOrigin: [0.5, 0.5],
          autoRotate: false,
        },
        duration: 4.5,
        repeat: -1,
        ease: "none",
        delay: 3.375,
      });
      // Reveal energy dots instantly to prevent initial top-left (0,0) flash
      gsap.set(".orbit-dot-1, .orbit-dot-2, .orbit-dot-3, .orbit-dot-4", {
        opacity: 0.95,
      });
      // Flowing dashes animation on the connection lines
      gsap.to(".conn-flow-1", {
        strokeDashoffset: -24,
        duration: 1.5,
        repeat: -1,
        ease: "none",
      });
      gsap.to(".conn-flow-2", {
        strokeDashoffset: -24,
        duration: 1.5,
        repeat: -1,
        ease: "none",
      });
      gsap.to(".conn-flow-3", {
        strokeDashoffset: -24,
        duration: 1.5,
        repeat: -1,
        ease: "none",
      });
      // Node glow pulses
      gsap.to(".node-org", {
        filter: "drop-shadow(0 0 14px rgba(1,119,207,0.8))",
        duration: 2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
      gsap.to(".node-cre", {
        filter: "drop-shadow(0 0 14px rgba(28,172,120,0.8))",
        duration: 2.3,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        delay: 0.3,
      });
      gsap.to(".node-aud", {
        filter: "drop-shadow(0 0 14px rgba(226,38,53,0.8))",
        duration: 1.9,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        delay: 0.6,
      });
    }, svgRef);
    return () => ctx.revert();
  }, []);

  return (
    <div
      className="relative w-full max-w-lg mx-auto select-none"
      style={{ height: 360 }}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 420 340"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        <defs>
          <radialGradient id="hub-g" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#8251ec" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </radialGradient>
          <radialGradient id="org-g" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#2590e0" />
            <stop offset="100%" stopColor="#8b5cf6" />
          </radialGradient>
          <radialGradient id="cre-g" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#22c990" />
            <stop offset="100%" stopColor="#0e6b4a" />
          </radialGradient>
          <radialGradient id="aud-g" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#f04050" />
            <stop offset="100%" stopColor="#b01c28" />
          </radialGradient>
          <linearGradient
            id="line-org"
            x1="210"
            y1="160"
            x2="210"
            y2="50"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#8251ec" stopOpacity="0.8" />
            <stop offset="1" stopColor="#8b5cf6" stopOpacity="0.4" />
          </linearGradient>
          <linearGradient
            id="line-cre"
            x1="210"
            y1="160"
            x2="75"
            y2="295"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#8251ec" stopOpacity="0.6" />
            <stop offset="1" stopColor="#1cac78" stopOpacity="0.8" />
          </linearGradient>
          <linearGradient
            id="line-aud"
            x1="210"
            y1="160"
            x2="345"
            y2="295"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#8251ec" stopOpacity="0.6" />
            <stop offset="1" stopColor="#ec4899" stopOpacity="0.8" />
          </linearGradient>
          <filter id="glow-blue">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          {/* Clip the logo image to a circle */}
          <clipPath id="hub-clip">
            <circle cx="210" cy="160" r="36" />
          </clipPath>
          <filter id="hub-glow">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feFlood floodColor="#8251ec" floodOpacity="0.6" result="color" />
            <feComposite in="color" in2="blur" operator="in" result="glow" />
            <feMerge>
              <feMergeNode in="glow" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Hidden Motion Paths for GSAP Chain Flow */}
          {/* Leg 1: Creator submits project -> BoxOfficeZone -> Organizer gets it */}
          <path id="chain-path-1" d="M75 295 L210 160 L210 48" fill="none" />
          {/* Leg 2: Organizer lists festival -> BoxOfficeZone -> Audience sees it */}
          <path id="chain-path-2" d="M210 48 L210 160 L345 295" fill="none" />
          {/* Leg 3: Audience books ticket -> BoxOfficeZone -> Organizer gets ticket sales */}
          <path id="chain-path-3" d="M345 295 L210 160 L210 48" fill="none" />
          {/* Leg 4: Organizer/BoxOfficeZone -> Creator gets reward */}
          <path id="chain-path-4" d="M210 48 L210 160 L75 295" fill="none" />
        </defs>

        {/* Connection paths (Solid Background Spokes) */}
        <path
          d="M210 48 L210 160"
          stroke="url(#line-org)"
          strokeWidth="1.5"
          opacity="0.15"
        />
        <path
          d="M75 295 L210 160"
          stroke="url(#line-cre)"
          strokeWidth="1.5"
          opacity="0.15"
        />
        <path
          d="M345 295 L210 160"
          stroke="url(#line-aud)"
          strokeWidth="1.5"
          opacity="0.15"
        />

        {/* Connection paths (Single-Segment Flow Overlays) */}
        <path
          className="conn-flow-1"
          d="M210 48 L210 160"
          stroke="url(#line-org)"
          strokeWidth="1.5"
          strokeDasharray="6 6"
          opacity="0.6"
          filter="url(#glow-blue)"
        />
        <path
          className="conn-flow-2"
          d="M75 295 L210 160"
          stroke="url(#line-cre)"
          strokeWidth="1.5"
          strokeDasharray="6 6"
          opacity="0.6"
          filter="url(#glow-blue)"
        />
        <path
          className="conn-flow-3"
          d="M345 295 L210 160"
          stroke="url(#line-aud)"
          strokeWidth="1.5"
          strokeDasharray="6 6"
          opacity="0.6"
          filter="url(#glow-blue)"
        />

        {/* Moving energy dots */}
        <circle
          className="orbit-dot-1"
          r="4.5"
          fill="#22c990"
          filter="url(#glow-blue)"
          style={{ opacity: 0, transform: "translate(75px, 295px)" }}
        />
        <circle
          className="orbit-dot-2"
          r="4.5"
          fill="#2590e0"
          filter="url(#glow-blue)"
          style={{ opacity: 0, transform: "translate(210px, 48px)" }}
        />
        <circle
          className="orbit-dot-3"
          r="4.5"
          fill="#f04050"
          filter="url(#glow-blue)"
          style={{ opacity: 0, transform: "translate(345px, 295px)" }}
        />
        <circle
          className="orbit-dot-4"
          r="4.5"
          fill="#2590e0"
          filter="url(#glow-blue)"
          style={{ opacity: 0, transform: "translate(210px, 48px)" }}
        />

        {/* Hub rings */}
        <circle
          className="hub-ring-2"
          cx="210"
          cy="160"
          r="70"
          stroke="rgba(1,119,207,0.08)"
          strokeWidth="1"
          fill="none"
        />
        <circle
          className="hub-ring-1"
          cx="210"
          cy="160"
          r="55"
          stroke="rgba(1,119,207,0.15)"
          strokeWidth="1"
          fill="none"
        />

        {/* CENTER HUB — BoxOfficeZone logo */}
        {/* Outer glow halo */}
        <circle
          className="node-hub"
          cx="210"
          cy="160"
          r="50"
          fill="rgba(1,119,207,0.08)"
          stroke="rgba(1,119,207,0.2)"
          strokeWidth="1"
        />
        {/* Main hub circle */}
        <circle cx="210" cy="160" r="42" fill="url(#hub-g)" />
        <circle
          cx="210"
          cy="160"
          r="42"
          stroke="rgba(1,119,207,0.6)"
          strokeWidth="2"
        />
        {/* Inner white ring so logo sits on a clean white disk */}
        <circle cx="210" cy="160" r="36" fill="white" opacity="0.12" />
        {/* BOZ logo image clipped to circle */}
        <image
          href="/Boxofficezoneicon.png"
          x="174"
          y="124"
          width="72"
          height="72"
          clipPath="url(#hub-clip)"
          preserveAspectRatio="xMidYMid meet"
          style={{ filter: "drop-shadow(0 0 4px rgba(255,255,255,0.4))" }}
        />
        {/* Subtle bottom label */}
        <text
          x="210"
          y="214"
          textAnchor="middle"
          className="fill-slate-500 dark:fill-white/55"
          fontSize="7"
          fontWeight="600"
          fontFamily="sans-serif"
          letterSpacing="0.12em"
        >
          BoxOfficeZone
        </text>

        {/* ─── ORGANIZER NODE — top ─── Assignment/clipboard icon */}
        <g className="node-org">
          <circle cx="210" cy="48" r="30" fill="url(#org-g)" />
          <circle
            cx="210"
            cy="48"
            r="30"
            stroke="rgba(1,119,207,0.5)"
            strokeWidth="1.5"
          />
          <g transform="translate(198 37) scale(1)" fill="white" opacity="0.95">
            <path d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z" />
          </g>
        </g>
        <text
          x="210"
          y="92"
          textAnchor="middle"
          fill="#8251ec"
          fontSize="8.5"
          fontWeight="700"
          fontFamily="sans-serif"
          letterSpacing="0.08em"
        >
          {t.ecosystem.organizer}
        </text>

        {/* CREATOR NODE — bottom-left: Single person icon */}
        <g className="node-cre">
          <circle cx="75" cy="295" r="30" fill="url(#cre-g)" />
          <circle
            cx="75"
            cy="295"
            r="30"
            stroke="rgba(28,172,120,0.5)"
            strokeWidth="1.5"
          />
          <g transform="translate(64 283) scale(1)" fill="white" opacity="0.95">
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
          </g>
        </g>
        <text
          x="75"
          y="338"
          textAnchor="middle"
          fill="#1cac78"
          fontSize="8.5"
          fontWeight="700"
          fontFamily="sans-serif"
          letterSpacing="0.08em"
        >
          {t.ecosystem.creator}
        </text>

        {/* AUDIENCE NODE — bottom-right: Group of people icon */}
        <g className="node-aud">
          <circle cx="345" cy="295" r="30" fill="url(#aud-g)" />
          <circle
            cx="345"
            cy="295"
            r="30"
            stroke="rgba(226,38,53,0.5)"
            strokeWidth="1.5"
          />
          <g
            transform="translate(334 283) scale(1)"
            fill="white"
            opacity="0.95"
          >
            <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
          </g>
        </g>
        <text
          x="345"
          y="338"
          textAnchor="middle"
          fill="#ec4899"
          fontSize="8.5"
          fontWeight="700"
          fontFamily="sans-serif"
          letterSpacing="0.08em"
        >
          {t.ecosystem.audience}
        </text>
      </svg>
    </div>
  );
}

/* ════════════════════════════════════════════
   INTERACTIVE QUICK ROLE FLOW — Instant Clarity
════════════════════════════════════════════ */
function InteractiveRoleFlow() {
  const t = usePageDict(pageDictionaries);
  const [activeKey, setActiveKey] = useState<"organizer" | "creator" | "audience">("creator");

  const roles = [
    {
      key: "organizer" as const,
      role: t.stories.organizer.role,
      chapter: t.stories.organizer.chapter,
      headline: t.stories.organizer.headline,
      narrative: t.stories.organizer.narrative,
      steps: t.stories.organizer.steps,
      color: "#8251ec",
      glow: "rgba(130, 81, 236, 0.22)",
      Icon: Icon.Building,
      ctaHref: "/festivals",
      ctaLabel: t.hero.ctaStart,
    },
    {
      key: "creator" as const,
      role: t.stories.creator.role,
      chapter: t.stories.creator.chapter,
      headline: t.stories.creator.headline,
      narrative: t.stories.creator.narrative,
      steps: t.stories.creator.steps,
      color: "#1cac78",
      glow: "rgba(28, 172, 120, 0.22)",
      Icon: Icon.Film,
      ctaHref: "/projects/upload",
      ctaLabel: t.hero.ctaSubmit,
    },
    {
      key: "audience" as const,
      role: t.stories.audience.role,
      chapter: t.stories.audience.chapter,
      headline: t.stories.audience.headline,
      narrative: t.stories.audience.narrative,
      steps: t.stories.audience.steps,
      color: "#ec4899",
      glow: "rgba(226, 38, 53, 0.22)",
      Icon: Icon.Ticket,
      ctaHref: "/tickets",
      ctaLabel: t.stories.audience.steps[2] ?? "Buy Tickets",
    },
  ];

  const active = roles.find((r) => r.key === activeKey) ?? roles[1];

  const jumpToChapter = (key: string) => {
    const el = document.getElementById(`chapter-${key}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const stepIcons = [Icon.Settings, Icon.Globe, Icon.Ticket, Icon.Trophy];

  return (
    <section className="relative py-16 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="glass rounded-3xl p-6 sm:p-10 lg:p-12 border border-violet-400/20 relative overflow-hidden">
          <div
            className="pointer-events-none absolute -right-24 -top-24 w-80 h-80 rounded-full blur-3xl transition-colors duration-500"
            style={{ background: active.glow }}
          />
          <div
            className="pointer-events-none absolute -left-24 -bottom-24 w-72 h-72 rounded-full blur-3xl opacity-50 bg-fuchsia-500/15"
          />

          {/* Centered Header flanked by floating 3D tilted glass icon tiles */}
          <div className="relative z-10 flex items-center justify-center gap-6 mb-8 text-center">
            <div className="hidden lg:flex w-14 h-14 rounded-2xl -rotate-12 items-center justify-center bg-linear-to-br from-violet-500/20 to-indigo-500/10 border border-violet-400/30 shadow-[0_14px_30px_rgba(124,58,237,0.22)] backdrop-blur-xl text-violet-500 dark:text-violet-300 shrink-0">
              <Icon.Film className="w-6 h-6" />
            </div>

            <div className="max-w-2xl">
              <div className="section-label mb-3 justify-center mx-auto">
                {t.ecosystem.organizer} · {t.ecosystem.creator} · {t.ecosystem.audience}
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-snug">
                {t.stories.subtitle}
              </h2>
            </div>

            <div className="hidden lg:flex w-14 h-14 rounded-2xl rotate-12 items-center justify-center bg-linear-to-br from-fuchsia-500/20 to-pink-500/10 border border-pink-400/30 shadow-[0_14px_30px_rgba(236,72,153,0.2)] backdrop-blur-xl text-pink-500 dark:text-pink-300 shrink-0">
              <Icon.Trophy className="w-6 h-6" />
            </div>
          </div>

          {/* Centered Segmented Frosted Role Switcher */}
          <div className="relative z-10 flex justify-center mb-10">
            <div className="inline-flex flex-wrap justify-center gap-1.5 p-1.5 rounded-full bg-slate-100/90 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/15 backdrop-blur-2xl shadow-inner">
              {roles.map((r) => {
                const isActive = r.key === activeKey;
                return (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => setActiveKey(r.key)}
                    className={`relative flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold transition-all duration-300 cursor-pointer ${
                      isActive
                        ? "text-white shadow-lg"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/5"
                    }`}
                    style={
                      isActive
                        ? { background: `linear-gradient(120deg, ${r.color}, #7c3aed)`, boxShadow: `0 8px 26px ${r.glow}` }
                        : undefined
                    }
                  >
                    {isActive && (
                      <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] shrink-0" />
                    )}
                    <r.Icon className="w-4 h-4 shrink-0" />
                    <span>{r.role}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={active.key}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10"
            >
              <div className="text-center max-w-2xl mx-auto mb-9">
                <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-2">
                  {active.headline}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {active.narrative}
                </p>
              </div>

              {/* 4-Step Connected Futuristic Glass Pipeline */}
              <div className="relative">
                <div
                  aria-hidden
                  className="hidden lg:block pointer-events-none absolute top-1/2 left-10 right-10 -translate-y-1/2 h-[2px] rounded-full bg-linear-to-r from-violet-500/35 via-fuchsia-400/55 to-emerald-400/40 shadow-[0_0_16px_rgba(139,92,246,0.45)]"
                />
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
                  {active.steps.map((stepLabel, idx) => {
                    const StepIcon = stepIcons[idx % stepIcons.length];
                    return (
                      <div
                        key={stepLabel}
                        className="relative rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-white/14 bg-white/80 dark:bg-[#0e1226]/85 backdrop-blur-2xl shadow-[0_14px_34px_rgba(10,12,28,0.12)] dark:shadow-[0_18px_44px_rgba(2,4,22,0.5)] transition-all duration-300 hover:-translate-y-1 hover:border-violet-400/45 group overflow-hidden flex flex-col justify-between min-h-[188px]"
                      >
                        <span
                          aria-hidden
                          className="pointer-events-none select-none absolute top-2 right-4 font-mono text-5xl font-black tracking-tighter text-slate-900/[0.06] dark:text-white/[0.06] group-hover:text-violet-400/15 transition-colors"
                        >
                          0{idx + 1}
                        </span>

                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <span
                              className="inline-flex items-center justify-center w-10 h-10 rounded-xl text-white shadow-md"
                              style={{ background: `linear-gradient(135deg, ${active.color}, #6d28d9)`, boxShadow: `0 8px 20px ${active.glow}` }}
                            >
                              <StepIcon className="w-4.5 h-4.5" />
                            </span>
                            {idx < active.steps.length - 1 && (
                              <Icon.Arrow className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 group-hover:text-accent transition-colors hidden lg:block" />
                            )}
                          </div>
                          <div className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white leading-snug pr-6">
                            {stepLabel}
                          </div>
                        </div>

                        {/* Embedded tactical glass UI progress preview strip */}
                        <div className="mt-5 pt-3 border-t border-slate-200/70 dark:border-white/10">
                          <div className="flex items-center gap-1.5 mb-2">
                            <span className="h-1.5 flex-1 rounded-full bg-slate-200/90 dark:bg-white/10 overflow-hidden">
                              <span
                                className="block h-full rounded-full transition-all duration-500"
                                style={{
                                  width: `${Math.min(100, (idx + 1) * 25)}%`,
                                  background: `linear-gradient(90deg, ${active.color}, #1cac78)`,
                                }}
                              />
                            </span>
                            <span className="text-[10px] font-mono font-bold text-slate-400 dark:text-slate-500">
                              0{idx + 1}/0{active.steps.length}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom frosted action & chapter strip */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:px-6 bg-slate-100/75 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 backdrop-blur-xl">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                  <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200">{active.role}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => jumpToChapter(active.key)}
                    className="btn-ghost px-4 py-2 text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>{active.chapter}</span>
                    <Icon.ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  {active.key === "organizer" ? (
                    <button type="button" className="btn-red px-5 py-2 text-xs inline-flex items-center gap-1.5"
                      onClick={() => openAuthModal({ mode: "signup", role: "organizer" })}>
                      <span>{active.ctaLabel}</span>
                      <Icon.Arrow className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                  <Link href={active.ctaHref} className="btn-red px-5 py-2 text-xs inline-flex items-center gap-1.5">
                    <span>{active.ctaLabel}</span>
                    <Icon.Arrow className="w-3.5 h-3.5" />
                  </Link>
                  )}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════
   STORYTELLING SCROLL — GSAP ScrollTrigger
════════════════════════════════════════════ */
function StoryScrollSection() {
  const t = usePageDict(pageDictionaries);
  const containerRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);

  const stories = [
    {
      chapter: t.stories.organizer.chapter,
      role: t.stories.organizer.role,
      headline: t.stories.organizer.headline,
      narrative: t.stories.organizer.narrative,
      color: "#8251ec",
      accent: "rgba(1,119,207,0.15)",
      Icon: Icon.Building,
      steps: t.stories.organizer.steps,
      visual: "organizer",
    },
    {
      chapter: t.stories.creator.chapter,
      role: t.stories.creator.role,
      headline: t.stories.creator.headline,
      narrative: t.stories.creator.narrative,
      color: "#1cac78",
      accent: "rgba(28,172,120,0.15)",
      Icon: Icon.Film,
      steps: t.stories.creator.steps,
      visual: "creator",
    },
    {
      chapter: t.stories.audience.chapter,
      role: t.stories.audience.role,
      headline: t.stories.audience.headline,
      narrative: t.stories.audience.narrative,
      color: "#ec4899",
      accent: "rgba(226,38,53,0.15)",
      Icon: Icon.Ticket,
      steps: t.stories.audience.steps,
      visual: "audience",
    },
  ];

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      panelRefs.current.forEach((panel, i) => {
        if (!panel) return;
        gsap.fromTo(
          panel,
          { opacity: 0, y: 60, scale: 0.97 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: {
              trigger: panel,
              start: "top 75%",
              end: "top 35%",
              toggleActions: "play none none reverse",
            },
          },
        );
        // Animate step items inside each panel
        const stepItems = panel.querySelectorAll(".story-step");
        gsap.fromTo(
          stepItems,
          { opacity: 0, x: -20 },
          {
            opacity: 1,
            x: 0,
            duration: 0.5,
            stagger: 0.1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: panel,
              start: "top 65%",
              toggleActions: "play none none reverse",
            },
          },
        );
      });

      // Line drawing animation for connection lines
      const lines = containerRef.current?.querySelectorAll(".story-connector");
      lines?.forEach((line) => {
        gsap.fromTo(
          line,
          { scaleY: 0, transformOrigin: "top center" },
          {
            scaleY: 1,
            duration: 0.8,
            ease: "power2.inOut",
            scrollTrigger: {
              trigger: line,
              start: "top 80%",
              toggleActions: "play none none reverse",
            },
          },
        );
      });
    }, containerRef);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={containerRef} className="relative py-24 overflow-hidden">
      <div
        className="orb w-125 h-125 bg-red -top-24 -right-48"
        style={{ opacity: 0.05 }}
      />

      <div className="max-w-6xl mx-auto px-6 lg:px-8">
        <div className="text-center mb-20">
          <div className="section-label mb-5 justify-center mx-auto">
            {t.stories.sectionLabel}
          </div>
          <h2 className="font-serif text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-5">
            {t.stories.heading}{" "}
            <span className="text-gradient">{t.stories.headingHighlight}</span>
          </h2>
          <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto text-base leading-relaxed">
            {t.stories.subtitle}
          </p>
        </div>

        <div className="relative">
          {/* Vertical timeline spine */}
          <div className="absolute left-8 md:left-1/2 top-0 bottom-0 w-px bg-linear-to-b from-transparent via-slate-200 dark:via-slate-700 to-transparent hidden md:block" />

          <div className="space-y-20">
            {stories.map((story, i) => {
              const isEven = i % 2 === 0;
              return (
                <div key={story.chapter} id={`chapter-${story.visual}`} className="scroll-mt-24">
                  {/* Timeline node */}
                  <div
                    className="hidden md:flex absolute left-1/2 -translate-x-1/2"
                    style={{ top: `${i * 33.3 + 5}%` }}
                  >
                    <div
                      className="w-5 h-5 rounded-full border-2 flex items-center justify-center"
                      style={{
                        borderColor: story.color,
                        background: story.accent,
                      }}
                    >
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ background: story.color }}
                      />
                    </div>
                  </div>

                  <div
                    ref={(el) => {
                      panelRefs.current[i] = el;
                    }}
                    className={`grid md:grid-cols-2 gap-8 md:gap-16 items-center ${!isEven ? "md:[direction:rtl]" : ""}`}
                  >
                    {/* Text side */}
                    <div className={!isEven ? "md:[direction:ltr]" : ""}>
                      {/* Chapter label */}
                      <div
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest mb-4 border"
                        style={{
                          color: story.color,
                          background: story.accent,
                          borderColor: `${story.color}30`,
                        }}
                      >
                        <story.Icon className="w-3 h-3" />
                        {story.chapter} — {story.role}
                      </div>
                      <h3 className="font-serif text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mb-4 leading-tight">
                        {story.headline}
                      </h3>
                      <p className="text-slate-600 dark:text-slate-400 text-base leading-relaxed mb-8">
                        {story.narrative}
                      </p>
                      {/* Step list */}
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        {story.steps.map((step, si) => (
                          <div
                            key={step}
                            className="story-step glass rounded-xl px-3.5 py-2.5 flex items-center gap-3 border border-slate-200/70 dark:border-white/10"
                          >
                            <div
                              className="w-6 h-6 rounded-lg flex items-center justify-center text-white text-[10px] font-bold shrink-0 shadow-sm"
                              style={{ background: story.color }}
                            >
                              {si + 1}
                            </div>
                            <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200">
                              {step}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Visual side */}
                    <div className={!isEven ? "md:[direction:ltr]" : ""}>
                      <StoryVisual
                        type={story.visual}
                        color={story.color}
                        accent={story.accent}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════
   STORY VISUALS — rich SVG illustrations
════════════════════════════════════════════ */
function StoryVisual({
  type,
  color,
  accent,
}: {
  type: string;
  color: string;
  accent: string;
}) {
  const t = usePageDict(pageDictionaries);
  const v = t.stories.visuals;
  if (type === "organizer") {
    return (
      <motion.div
        className="glass rounded-lg p-6 relative overflow-hidden"
        initial={{ opacity: 0, scale: 0.95 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <div
          className="absolute inset-0 bg-linear-to-br pointer-events-none rounded-lg"
          style={{ background: `${accent}` }}
        />
        {/* Dashboard mockup */}
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {v.organizer.dashboardTitle}
              </span>
            </div>
            <span className="text-[10px] text-emerald-500 font-semibold">
              ● {v.organizer.live}
            </span>
          </div>
          {/* Stats row */}
          <div className="grid grid-cols-3 gap-2 mb-4">
            {[
              {
                label: v.organizer.stats.submissions,
                val: "1,247",
                icon: Icon.Inbox,
              },
              {
                label: v.organizer.stats.categories,
                val: "12",
                icon: Icon.Settings,
              },
              {
                label: v.organizer.stats.countries,
                val: "67",
                icon: Icon.Globe,
              },
            ].map(({ label, val, icon: Ic }) => (
              <div key={label} className="glass rounded-lg p-3 text-center">
                <Ic className="w-4 h-4 mx-auto mb-1 text-slate-500" />
                <div className="text-lg font-bold text-gradient">{val}</div>
                <div className="text-[9px] text-slate-500 uppercase tracking-wide">
                  {label}
                </div>
              </div>
            ))}
          </div>
          {/* Jury progress */}
          <div className="mb-3">
            <div className="flex justify-between text-xs text-slate-500 mb-1">
              <span>{v.organizer.juryProgress}</span>
              <span className="font-semibold" style={{ color }}>
                82%
              </span>
            </div>
            <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{
                  background: `linear-gradient(90deg, ${color}, #1cac78)`,
                }}
                initial={{ width: 0 }}
                whileInView={{ width: "82%" }}
                viewport={{ once: true }}
                transition={{ duration: 1.2, ease: "easeOut", delay: 0.3 }}
              />
            </div>
          </div>
          {/* Recent submission */}
          <div className="space-y-1.5">
            {v.organizer.submissionItems.map((item, i) => (
              <div
                key={item}
                className="flex items-center gap-2 text-xs py-1.5 px-2.5 rounded-lg bg-white/60 dark:bg-slate-900/40"
              >
                <div
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ background: ["#f59e0b", "#10b981", "#8251ec"][i] }}
                />
                <span className="text-slate-600 dark:text-slate-400">
                  {item}
                </span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    );
  }

  if (type === "creator") {
    return (
      <motion.div
        className="glass rounded-lg p-6 relative overflow-hidden"
        initial={{ opacity: 0, x: 30 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        <div
          className="absolute inset-0 rounded-lg pointer-events-none"
          style={{ background: accent }}
        />
        <div className="relative z-10">
          {/* Project card */}
          <div className="flex items-start gap-3 mb-5 pb-4 border-b border-slate-200/50 dark:border-slate-700/50">
            <div className="w-14 h-14 rounded-lg bg-linear-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800 shrink-0 flex items-center justify-center">
              <Icon.Film className="w-6 h-6 text-slate-500" />
            </div>
            <div className="flex-1">
              <div className="font-bold text-slate-900 dark:text-white text-sm">
                {v.creator.projectTitle}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {v.creator.projectFormat}
              </div>
              <div className="flex gap-1.5 mt-2">
                {v.creator.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-[9px] px-1.5 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 text-slate-500"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
          {/* Submission tracker */}
          <div
            className="text-[10px] font-bold uppercase tracking-widest mb-3 flex items-center gap-2"
            style={{ color }}
          >
            <div
              className="w-1.5 h-1.5 rounded-full animate-pulse"
              style={{ background: color }}
            />
            {v.creator.statusLabel}
          </div>
          {[
            {
              festival: v.creator.entries[0].festival,
              status: v.creator.entries[0].status,
              dot: "#f59e0b",
            },
            {
              festival: v.creator.entries[1].festival,
              status: v.creator.entries[1].status,
              dot: "#10b981",
            },
            {
              festival: v.creator.entries[2].festival,
              status: v.creator.entries[2].status,
              dot: "#8251ec",
            },
          ].map(({ festival, status, dot }) => (
            <div
              key={festival}
              className="flex items-center justify-between py-2 px-2.5 rounded-lg mb-1.5 bg-white/60 dark:bg-slate-900/40"
            >
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {festival}
              </span>
              <div className="flex items-center gap-1.5">
                <div
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: dot }}
                />
                <span className="text-[10px] font-bold text-slate-500">
                  {status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    );
  }

  // audience
  return (
    <motion.div
      className="relative flex justify-center"
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Ticket Card */}
      <motion.div
        className="glass rounded-lg p-6 w-72 border relative overflow-hidden shadow-xl"
        style={{ borderColor: `${color}30` }}
        // animate={{ y: [0, -10, 0], rotate: [-0.5, 0.5, -0.5] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      >
        <div
          className="absolute inset-0 rounded-lg pointer-events-none"
          style={{ background: accent }}
        />
        <div className="relative z-10">
          <div className="flex items-start justify-between mb-5">
            <div>
              <div
                className="text-[9px] font-bold uppercase tracking-widest mb-1"
                style={{ color }}
              >
                {v.audience.vipTicket}
              </div>
              <div className="font-bold text-slate-900 dark:text-white text-base leading-tight">
                {v.audience.eventNameLine1}
                <br />
                {v.audience.eventNameLine2}
              </div>
            </div>
            <div
              className="w-11 h-11 rounded-lg flex items-center justify-center shadow-lg"
              style={{ background: color }}
            >
              <Icon.Film className="w-5 h-5 text-white" />
            </div>
          </div>
          {/* Ticket perforation */}
          <div className="relative flex items-center my-4">
            <div className="absolute -left-7 w-5 h-5 rounded-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700" />
            <div className="flex-1 border-t border-dashed border-slate-300 dark:border-slate-600" />
            <div className="absolute -right-7 w-5 h-5 rounded-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700" />
          </div>
          <div className="grid grid-cols-3 gap-2 text-center mb-4">
            {[
              { key: "date", lbl: v.audience.dateLabel, val: "Jun 12" },
              { key: "venue", lbl: v.audience.venueLabel, val: "NYC" },
              { key: "seat", lbl: v.audience.seatLabel, val: "A-14" },
            ].map(({ key, lbl, val }) => (
              <div key={key}>
                <div className="text-[9px] text-slate-500 uppercase tracking-wide mb-0.5">
                  {lbl}
                </div>
                <div
                  className="text-xs font-bold text-slate-900 dark:text-white"
                  style={key === "seat" ? { color } : {}}
                >
                  {val}
                </div>
              </div>
            ))}
          </div>
          {/* QR grid */}
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-slate-100 dark:bg-slate-800 rounded-lg p-1.5 grid grid-cols-4 gap-0.5">
              {[1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1].map((v, i) => (
                <div
                  key={i}
                  className={`rounded-sm ${v ? "bg-slate-900 dark:bg-white" : ""}`}
                />
              ))}
            </div>
            <div>
              <div className="text-[9px] text-slate-400 mb-1">
                {v.audience.scanToEnter}
              </div>
              <div className="text-xs font-mono font-bold text-slate-900 dark:text-white">
                BOZ-2026-TFF
              </div>
              <div className="flex items-center gap-1 mt-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[9px] text-emerald-600 dark:text-emerald-400 font-bold">
                  {v.audience.validConfirmed}
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ════════════════════════════════════════════
   DISCOVERY NETWORK — GSAP neural network
════════════════════════════════════════════ */
function DiscoveryNetwork() {
  const t = usePageDict(pageDictionaries);
  const netRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const nodes = netRef.current?.querySelectorAll(".net-node");
      nodes?.forEach((node, i) => {
        gsap.to(node, {
          opacity: 0.7,
          scale: 1.4,
          duration: 1.5 + i * 0.2,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: i * 0.3,
          transformOrigin: "center center",
        });
      });
    }, netRef);
    return () => ctx.revert();
  }, []);

  const discoveryFeatures = [
    {
      Icon: Icon.Cpu,
      title: t.discovery.features[0].title,
      desc: t.discovery.features[0].desc,
      color: "#8251ec",
    },
    {
      Icon: Icon.TrendingUp,
      title: t.discovery.features[1].title,
      desc: t.discovery.features[1].desc,
      color: "#1cac78",
    },
    {
      Icon: Icon.Globe,
      title: t.discovery.features[2].title,
      desc: t.discovery.features[2].desc,
      color: "#8b5cf6",
    },
    {
      Icon: Icon.Zap,
      title: t.discovery.features[3].title,
      desc: t.discovery.features[3].desc,
      color: "#ec4899",
    },
  ];

  return (
    <section className="relative py-24 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none" ref={netRef}>
        <svg
          className="w-full h-full opacity-[0.04]"
          viewBox="0 0 1200 500"
          preserveAspectRatio="xMidYMid slice"
        >
          {[
            [100, 100, 400, 200],
            [400, 200, 700, 100],
            [700, 100, 1000, 200],
            [400, 200, 500, 350],
            [500, 350, 800, 300],
            [800, 300, 1000, 200],
            [200, 350, 400, 200],
            [700, 100, 600, 300],
          ].map(([x1, y1, x2, y2], i) => (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#8251ec"
              strokeWidth="1"
            />
          ))}
          {[
            [100, 100],
            [400, 200],
            [700, 100],
            [1000, 200],
            [500, 350],
            [800, 300],
            [200, 350],
            [600, 300],
          ].map(([x, y], i) => (
            <circle
              key={i}
              className="net-node"
              cx={x}
              cy={y}
              r="5"
              fill="#8251ec"
              opacity="0.3"
            />
          ))}
        </svg>
      </div>
      <div
        className="orb w-150 h-150 bg-red -top-24 left-1/2 -translate-x-1/2"
        style={{ opacity: 0.04 }}
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <div className="section-label mb-5 justify-center mx-auto">
            {t.discovery.sectionLabel}
          </div>
          <h2 className="font-serif text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-5">
            {t.discovery.heading}{" "}
            <span className="text-gradient">
              {t.discovery.headingHighlight}
            </span>
          </h2>
          <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto text-base leading-relaxed">
            {t.discovery.subtitle}
          </p>
        </motion.div>

        {/* Marquee chips */}
        <div className="marquee-wrap mb-12">
          <div className="marquee-track">
            {[...t.discovery.categories, ...t.discovery.categories].map(
              (cat, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border glass whitespace-nowrap text-slate-600 dark:text-slate-300"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-red/50" />
                  {cat}
                </span>
              ),
            )}
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {discoveryFeatures.map(({ Icon: Ic, title, desc, color }, i) => (
            <motion.div
              key={title}
              className="glass rounded-lg p-6 card-hover group relative overflow-hidden"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{
                duration: 0.5,
                delay: i * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={{ y: -6, transition: { duration: 0.25 } }}
            >
              <div
                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-400 rounded-lg pointer-events-none"
                style={{
                  background: `radial-gradient(circle at 50% 0%, ${color}10, transparent 60%)`,
                }}
              />
              <div
                className="w-12 h-12 rounded-lg flex items-center justify-center mb-4 border transition-all duration-300 group-hover:scale-110"
                style={{ background: `${color}12`, borderColor: `${color}25` }}
              >
                <Ic className="w-5 h-5" style={{ color }} />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white mb-2 group-hover:text-red transition-colors">
                {title}
              </h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                {desc}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════
   PREMIUM SECTION — Framer Motion
════════════════════════════════════════════ */
const premiumBadgeMeta = [
  {
    Icon: Icon.Check,
    bg: "from-blue-500/15 to-blue-600/5",
    border: "border-blue-500/25",
    color: "#3b82f6",
  },
  {
    Icon: Icon.Star,
    bg: "from-purple-500/15 to-purple-600/5",
    border: "border-purple-500/25",
    color: "#a855f7",
  },
  {
    Icon: Icon.Zap,
    bg: "from-amber-500/15 to-amber-600/5",
    border: "border-amber-500/25",
    color: "#f59e0b",
  },
  {
    Icon: Icon.TrendingUp,
    bg: "from-emerald-500/15 to-emerald-600/5",
    border: "border-emerald-500/25",
    color: "#10b981",
  },
  {
    Icon: Icon.Trophy,
    bg: "from-red/15 to-red/5",
    border: "border-red/25",
    color: "#ec4899",
  },
];

const premiumFeatureMeta = [
  { Icon: Icon.TrendingUp, color: "#8251ec" },
  { Icon: Icon.Layout, color: "#a855f7" },
  { Icon: Icon.BarChart, color: "#1cac78" },
  { Icon: Icon.Infinity, color: "#f59e0b" },
  { Icon: Icon.Globe, color: "#ec4899" },
  { Icon: Icon.Headphones, color: "#8b5cf6" },
];

function PremiumSection() {
  const t = usePageDict(pageDictionaries);
  const rankRef = useRef<HTMLDivElement>(null);

  const badgeLabels = [
    t.premium.badges.verified,
    t.premium.badges.premium,
    t.premium.badges.pro,
    t.premium.badges.sponsored,
    t.premium.badges.awardQualifier,
  ];
  const premiumBadges = premiumBadgeMeta.map((meta, i) => ({
    ...meta,
    label: badgeLabels[i],
  }));
  const premiumFeatures = premiumFeatureMeta.map((meta, i) => ({
    ...meta,
    title: t.premium.features[i].title,
    desc: t.premium.features[i].desc,
  }));

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const rows = rankRef.current?.querySelectorAll(".rank-row");
      rows?.forEach((row, i) => {
        gsap.fromTo(
          row,
          { opacity: 0, x: -30 },
          {
            opacity: 1,
            x: 0,
            duration: 0.6,
            ease: "power2.out",
            delay: i * 0.1,
            scrollTrigger: {
              trigger: rankRef.current,
              start: "top 70%",
              toggleActions: "play none none reverse",
            },
          },
        );
      });
    }, rankRef);
    return () => ctx.revert();
  }, []);

  return (
    <section className="relative py-24 overflow-hidden">
      <div
        className="orb w-125 h-125 bg-red top-0 -right-48"
        style={{ opacity: 0.06 }}
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <div className="section-label mb-5 justify-center mx-auto">
            {t.premium.sectionLabel}
          </div>
          <h2 className="font-serif text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-5">
            {t.premium.heading}{" "}
            <span className="text-gradient">{t.premium.headingHighlight}</span>{" "}
            {t.premium.headingSuffix}
          </h2>
          <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            {t.premium.subtitle}
          </p>
        </motion.div>

        {/* Badge row */}
        <motion.div
          className="flex flex-wrap justify-center gap-3 mb-16"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.1 } },
          }}
        >
          {premiumBadges.map(({ label, Icon: Ic, bg, border, color }) => (
            <motion.div
              key={label}
              variants={{
                hidden: { opacity: 0, scale: 0.8 },
                visible: {
                  opacity: 1,
                  scale: 1,
                  transition: { type: "spring", stiffness: 200, damping: 18 },
                },
              }}
              whileHover={{ scale: 1.06, boxShadow: `0 0 20px ${color}30` }}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-full border bg-linear-to-r ${bg} ${border} font-bold text-sm cursor-default`}
              style={{ color }}
            >
              <Ic className="w-4 h-4" />
              {label}
            </motion.div>
          ))}
        </motion.div>

        {/* Feature grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-16">
          {premiumFeatures.map(({ Icon: Ic, title, desc, color }, i) => (
            <motion.div
              key={title}
              className="glass-red rounded-lg p-6 group relative overflow-hidden cursor-default"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{
                duration: 0.5,
                delay: i * 0.07,
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={{ y: -5, transition: { duration: 0.2 } }}
            >
              <div className="absolute inset-0 bg-linear-to-br from-red/5 to-transparent pointer-events-none rounded-lg" />
              <div
                className="w-12 h-12 rounded-lg flex items-center justify-center mb-4 border transition-all duration-300 group-hover:scale-110"
                style={{ background: `${color}15`, borderColor: `${color}25` }}
              >
                <Ic className="w-5 h-5" style={{ color }} />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white mb-2 group-hover:text-red transition-colors">
                {title}
              </h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                {desc}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Ranking visual */}
        <div ref={rankRef} className="glass rounded-lg p-8 max-w-xl mx-auto">
          <div className="text-xs font-bold uppercase tracking-widest text-red mb-6 flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-red animate-pulse" />
            {t.premium.rankingTitle}
          </div>
          <div className="space-y-3">
            {[
              {
                rank: "01",
                name: t.premium.ranking[0].name,
                badge: t.premium.ranking[0].badge,
                color: "#f59e0b",
                width: "100%",
              },
              {
                rank: "02",
                name: t.premium.ranking[1].name,
                badge: t.premium.ranking[1].badge,
                color: "#a855f7",
                width: "83%",
              },
              {
                rank: "03",
                name: t.premium.ranking[2].name,
                badge: t.premium.ranking[2].badge,
                color: "#3b82f6",
                width: "66%",
              },
              {
                rank: "04",
                name: t.premium.ranking[3].name,
                badge: t.premium.ranking[3].badge,
                color: "#94a3b8",
                width: "50%",
              },
            ].map(({ rank, name, badge, color, width }) => (
              <div key={name} className="rank-row flex items-center gap-3">
                <span className="text-sm font-bold text-slate-400 w-6 shrink-0">
                  {rank}
                </span>
                <div className="flex-1 relative h-10">
                  <div
                    className="absolute inset-y-0 left-0 glass rounded-lg"
                    style={{ width }}
                  />
                  <div className="absolute inset-0 flex items-center px-3">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
                      {name}
                    </span>
                  </div>
                </div>
                <span
                  className="text-[10px] font-bold px-2.5 py-1 rounded-full border whitespace-nowrap shrink-0"
                  style={{
                    color,
                    borderColor: `${color}40`,
                    background: `${color}15`,
                  }}
                >
                  {badge}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════
   TRUST SECTION
════════════════════════════════════════════ */
const trustPointMeta = [
  { Icon: Icon.Check, color: "#10b981" },
  { Icon: Icon.Lock, color: "#8251ec" },
  { Icon: Icon.Scale, color: "#a855f7" },
  { Icon: Icon.CreditCard, color: "#f59e0b" },
  { Icon: Icon.Bell, color: "#ec4899" },
  { Icon: Icon.Shield, color: "#1cac78" },
];

function TrustSection() {
  const t = usePageDict(pageDictionaries);
  const shieldRef = useRef<SVGSVGElement>(null);
  const trustPoints = trustPointMeta.map((meta, i) => ({
    ...meta,
    label: t.trust.points[i],
  }));

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      // Pulse rings
      gsap.to(".shield-ring-1", {
        scale: 1.15,
        opacity: 0,
        duration: 2,
        repeat: -1,
        ease: "power1.out",
        transformOrigin: "50% 50%",
      });
      gsap.to(".shield-ring-2", {
        scale: 1.25,
        opacity: 0,
        duration: 2,
        repeat: -1,
        ease: "power1.out",
        transformOrigin: "50% 50%",
        delay: 0.5,
      });
      gsap.to(".shield-ring-3", {
        scale: 1.4,
        opacity: 0,
        duration: 2,
        repeat: -1,
        ease: "power1.out",
        transformOrigin: "50% 50%",
        delay: 1,
      });
    }, shieldRef);
    return () => ctx.revert();
  }, []);

  return (
    <section className="relative py-24 overflow-hidden">
      <div
        className="orb w-100 h-100 bg-red -bottom-24 -left-24"
        style={{ opacity: 0.05 }}
      />

      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <motion.div
          className="text-center mb-16"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <div className="section-label mb-5 justify-center mx-auto">
            {t.trust.sectionLabel}
          </div>
          <h2 className="font-serif text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-5">
            {t.trust.headingPart1}{" "}
            <span className="text-gradient">{t.trust.headingHighlight1}</span>.{" "}
            {t.trust.headingPart2}{" "}
            <span className="text-gradient">{t.trust.headingHighlight2}</span>.
          </h2>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-16 items-center mb-16">
          {/* Left */}
          <div>
            {/* Animated shield */}
            <div className="flex justify-center mb-10">
              <svg ref={shieldRef} viewBox="0 0 160 160" className="w-36 h-36">
                <circle
                  className="shield-ring-3"
                  cx="80"
                  cy="80"
                  r="72"
                  fill="none"
                  stroke="rgba(1,119,207,0.2)"
                  strokeWidth="1"
                />
                <circle
                  className="shield-ring-2"
                  cx="80"
                  cy="80"
                  r="60"
                  fill="none"
                  stroke="rgba(1,119,207,0.3)"
                  strokeWidth="1"
                />
                <circle
                  className="shield-ring-1"
                  cx="80"
                  cy="80"
                  r="50"
                  fill="none"
                  stroke="rgba(1,119,207,0.4)"
                  strokeWidth="1"
                />
                <circle cx="80" cy="80" r="44" fill="url(#shield-bg)" />
                <circle
                  cx="80"
                  cy="80"
                  r="44"
                  stroke="rgba(1,119,207,0.4)"
                  strokeWidth="1.5"
                  fill="none"
                />
                {/* Shield icon */}
                <path
                  d="M80 50 L102 59 L102 74 C102 88 92 98 80 104 C68 98 58 88 58 74 L58 59 Z"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M72 79 L77 84 L89 72"
                  stroke="white"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <defs>
                  <radialGradient id="shield-bg" cx="50%" cy="40%" r="60%">
                    <stop offset="0%" stopColor="#8251ec" />
                    <stop offset="100%" stopColor="#8b5cf6" />
                  </radialGradient>
                </defs>
              </svg>
            </div>
            {/* Trust points */}
            <div className="grid grid-cols-2 gap-3">
              {trustPoints.map(({ Icon: Ic, label, color }, i) => (
                <motion.div
                  key={label}
                  className="glass rounded-lg p-3.5 flex items-center gap-2.5 card-hover"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-20px" }}
                  transition={{ duration: 0.4, delay: i * 0.07 }}
                  whileHover={{ scale: 1.03, transition: { duration: 0.2 } }}
                >
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                    style={{ background: `${color}15` }}
                  >
                    <Ic className="w-3.5 h-3.5" style={{ color }} />
                  </div>
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {label}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Right — stats + testimonial */}
          <div>
            <div className="grid grid-cols-2 gap-4 mb-8">
              {[
                {
                  end: 12000,
                  suffix: "+",
                  label: t.trust.stats.activeFestivals,
                },
                { end: 2000000, suffix: "+", label: t.trust.stats.creators },
                { end: 130, suffix: "+", label: t.trust.stats.countries },
                { end: 98, suffix: "%", label: t.trust.stats.satisfaction },
              ].map(({ end, suffix, label }, i) => (
                <motion.div
                  key={label}
                  className="glass-red rounded-lg p-6 text-center"
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.5,
                    delay: i * 0.1,
                    type: "spring",
                    stiffness: 120,
                    damping: 20,
                  }}
                  whileHover={{ scale: 1.04, transition: { duration: 0.2 } }}
                >
                  <div className="text-3xl font-serif font-bold text-gradient mb-1">
                    <AnimatedCounter end={end} suffix={suffix} />
                  </div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    {label}
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Testimonial */}
            <motion.div
              className="glass rounded-lg p-6"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              <div className="flex items-center gap-3 mb-4">
                <img
                  src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=60&h=60&q=80"
                  alt="Marcus Reid"
                  className="w-10 h-10 rounded-full object-cover border-2 border-red/20"
                />
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {t.trust.testimonial.name}
                  </div>
                  <div className="text-xs text-red">
                    {t.trust.testimonial.title}
                  </div>
                </div>
                <div className="ml-auto flex gap-0.5">
                  {Array(5)
                    .fill(0)
                    .map((_, i) => (
                      <Icon.Star key={i} className="w-3 h-3 text-amber-400" />
                    ))}
                </div>
              </div>
              <blockquote className="text-slate-600 dark:text-slate-400 text-sm italic leading-relaxed">
                &ldquo;{t.trust.testimonial.quote}&rdquo;
              </blockquote>
            </motion.div>
          </div>
        </div>

        {/* Live feed */}
        <motion.div
          className="glass rounded-lg p-6 max-w-xl mx-auto"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="text-xs font-bold uppercase tracking-widest text-red mb-4 flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-red animate-pulse" />
            {t.trust.liveActivity.title}
          </div>
          <div className="space-y-2.5">
            {[
              {
                Icon: Icon.Film,
                text: t.trust.liveActivity.items[0].text,
                time: t.trust.liveActivity.items[0].time,
                color: "#8251ec",
              },
              {
                Icon: Icon.Trophy,
                text: t.trust.liveActivity.items[1].text,
                time: t.trust.liveActivity.items[1].time,
                color: "#f59e0b",
              },
              {
                Icon: Icon.Ticket,
                text: t.trust.liveActivity.items[2].text,
                time: t.trust.liveActivity.items[2].time,
                color: "#ec4899",
              },
              {
                Icon: Icon.Mail,
                text: t.trust.liveActivity.items[3].text,
                time: t.trust.liveActivity.items[3].time,
                color: "#10b981",
              },
            ].map(({ Icon: Ic, text, time, color }) => (
              <div
                key={text}
                className="flex items-center gap-3 py-2 border-b border-slate-100 dark:border-slate-800/50 last:border-0"
              >
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: `${color}15` }}
                >
                  <Ic className="w-3.5 h-3.5" style={{ color }} />
                </div>
                <span className="text-sm text-slate-700 dark:text-slate-300 flex-1">
                  {text}
                </span>
                <span className="text-[10px] text-slate-400 whitespace-nowrap">
                  {time}
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════
   HERO SECTION
════════════════════════════════════════════ */
function HeroSection() {
  const t = usePageDict(pageDictionaries);
  const heroRef = useRef<HTMLElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      // Cinematic reveal for headline words
      const words = headlineRef.current?.querySelectorAll(".hero-word");
      if (words) {
        gsap.fromTo(
          words,
          { opacity: 0, y: 50, skewY: 2 },
          {
            opacity: 1,
            y: 0,
            skewY: 0,
            duration: 0.9,
            stagger: 0.1,
            ease: "power3.out",
            delay: 0.3,
          },
        );
      }
    }, heroRef);
    return () => ctx.revert();
  }, []);

  const activityCards = [
    {
      Icon: Icon.Globe,
      label: t.hero.activity.festivalPublished,
      color: "#8251ec",
      bg: "rgba(1,119,207,0.12)",
      border: "rgba(1,119,207,0.25)",
    },
    {
      Icon: Icon.Film,
      label: t.hero.activity.projectSubmitted,
      color: "#1cac78",
      bg: "rgba(28,172,120,0.12)",
      border: "rgba(28,172,120,0.25)",
    },
    {
      Icon: Icon.Mail,
      label: t.hero.activity.invitationSent,
      color: "#a855f7",
      bg: "rgba(168,85,247,0.12)",
      border: "rgba(168,85,247,0.25)",
    },
    {
      Icon: Icon.Ticket,
      label: t.hero.activity.ticketsSold,
      color: "#ec4899",
      bg: "rgba(226,38,53,0.12)",
      border: "rgba(226,38,53,0.25)",
    },
    {
      Icon: Icon.Trophy,
      label: t.hero.activity.winnerAnnounced,
      color: "#f59e0b",
      bg: "rgba(245,158,11,0.12)",
      border: "rgba(245,158,11,0.25)",
    },
  ];

  return (
    <section
      ref={heroRef}
      className="relative min-h-screen flex flex-col justify-center overflow-hidden"
    >
      <div className="absolute inset-0 z-0 bg-transparent transition-colors duration-300">
        <img
          src="https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1920&q=80"
          alt=""
          onError={(e) => { e.currentTarget.style.display = "none"; }}
          className="w-full h-full object-cover opacity-[0.04] dark:opacity-20 transition-opacity duration-300"
        />
        <div className="absolute inset-0 bg-linear-to-b from-slate-50/80 via-slate-50/60 to-slate-50/90 dark:from-black/80 dark:via-black/60 dark:to-black/90 transition-all duration-300" />
      </div>

      {/* Glow orbs */}
      <div className="orb w-150 h-150 bg-red -top-64 -left-64 opacity-[0.03] dark:opacity-07" />
      <div
        className="orb w-125 h-125 bg-red bottom-0 -right-64 opacity-[0.02] dark:opacity-05"
        style={{ animationDelay: "-6s" }}
      />

      {/* Neural net BG */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.08] dark:opacity-[0.06] text-violet-400 transition-opacity duration-300"
        preserveAspectRatio="xMidYMid slice"
      >
        {[
          [5, 15, 35, 45],
          [35, 45, 65, 25],
          [65, 25, 90, 50],
          [20, 65, 50, 75],
          [50, 75, 80, 60],
          [35, 45, 50, 75],
          [65, 25, 80, 60],
        ].map(([x1, y1, x2, y2], i) => (
          <line
            key={i}
            x1={`${x1}%`}
            y1={`${y1}%`}
            x2={`${x2}%`}
            y2={`${y2}%`}
            stroke="currentColor"
            strokeWidth="1"
          />
        ))}
        {[
          [5, 15],
          [35, 45],
          [65, 25],
          [90, 50],
          [20, 65],
          [50, 75],
          [80, 60],
        ].map(([x, y], i) => (
          <circle
            key={i}
            cx={`${x}%`}
            cy={`${y}%`}
            r="3"
            fill="currentColor"
            opacity="0.4"
          >
            <animate
              attributeName="opacity"
              values="0.2;0.8;0.2"
              dur={`${2 + i * 0.4}s`}
              repeatCount="indefinite"
            />
          </circle>
        ))}
      </svg>

      <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 pt-24 pb-16">
        <div className="text-center mb-14">
          {/* <motion.div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/15 bg-white/5 text-white/60 text-[11px] font-bold uppercase tracking-widest mb-8"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div className="w-1.5 h-1.5 rounded-full bg-red animate-pulse" />
            The Complete Creative Ecosystem
          </motion.div> */}

          <h1
            ref={headlineRef}
            className="font-serif text-3xl md:text-5xl lg:text-6xl font-extrabold leading-[1.16] mb-6 pb-1"
          >
            {t.hero.headlineLine1.split(" ").map((word, i) => (
              <span
                key={i}
                className="hero-word inline-block mr-[0.25em] text-slate-900 dark:text-white transition-colors duration-300"
              >
                {word}
              </span>
            ))}
            <br />
            {t.hero.headlineWord2.split("").map((c, i) => (
              <span
                key={i}
                className="hero-word inline-block bg-linear-to-br from-slate-800 to-slate-950 dark:from-white dark:to-blue-100 bg-clip-text text-transparent"
              >
                {c === " " ? "\u00A0" : c}
              </span>
            ))}
            <span className="hero-word inline-block font-sans font-normal text-slate-900 dark:text-white mx-[0.2em] transition-colors duration-300">
              {t.hero.headlineAmp}
            </span>
            {t.hero.headlineLine3.split(" ").map((word, i) => (
              <span
                key={i}
                className="hero-word inline-block mr-[0.25em] text-slate-900 dark:text-white transition-colors duration-300"
              >
                {word}
              </span>
            ))}
            <br />
            {t.hero.headlineLine4.split("").map((c, i) => (
              <span
                key={i}
                className="hero-word inline-block bg-linear-to-r from-[#7c3aed] via-[#a855f7] to-[#f472b6] bg-clip-text text-transparent"
              >
                {c}
              </span>
            ))}
          </h1>

          <motion.p
            className="text-slate-600 dark:text-slate-300 text-base md:text-lg leading-relaxed max-w-3xl mx-auto mb-10 transition-colors duration-300"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.9 }}
          >
            {t.hero.subtitle}
          </motion.p>

          <motion.div
            className="flex flex-wrap justify-center gap-4 mb-14"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 1.1 }}
          >
            <button
              type="button"
              onClick={() => openAuthModal({ mode: "signup", role: "organizer" })}
              className="btn-red px-8 py-4 text-[15px] inline-block shadow-xl shadow-red/20"
            >
              {t.hero.ctaStart}
            </button>
            <Link
              href="/projects/upload"
              className="inline-block px-8 py-4 rounded-xl text-[15px] font-semibold border border-slate-300 dark:border-white/20 bg-white/50 dark:bg-white/[0.04] backdrop-blur-md text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-all"
            >
              {t.hero.ctaSubmit}
            </Link>
          </motion.div>
        </div>

        {/* Ecosystem SVG hub */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <EcosystemHub />
        </motion.div>

        {/* Floating activity cards */}
        <motion.div
          className="flex flex-wrap justify-center gap-3 mt-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 1.3 }}
        >
          {activityCards.map(({ Icon: Ic, label, color, bg, border }, i) => (
            <motion.div
              key={label}
              className="glass border rounded-lg px-4 py-2.5 flex items-center gap-2.5 text-sm font-semibold shadow-sm transition-all"
              style={{ borderColor: border, background: bg, color }}
            >
              <Ic className="w-4 h-4 shrink-0" />
              <span className="text-slate-800 dark:text-white/90 transition-colors duration-300">
                {label}
              </span>
            </motion.div>
          ))}
        </motion.div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-32 bg-linear-to-t from-white dark:from-black to-transparent pointer-events-none z-10" />
      {/* Scroll hint */}
      <motion.div
        className="absolute bottom-0 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 z-20 text-slate-400 dark:text-slate-300 transition-colors duration-300"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <span className="text-[10px] font-semibold uppercase tracking-widest">
          {t.hero.scroll}
        </span>
        <Icon.ChevronDown className="w-4 h-4" />
      </motion.div>
    </section>
  );
}

/* ════════════════════════════════════════════
   FINAL CTA
════════════════════════════════════════════ */
function FinalCTA() {
  const t = usePageDict(pageDictionaries);
  const ctaRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      // Particle field
      const particles = ctaRef.current?.querySelectorAll(".cta-particle");
      particles?.forEach((p, i) => {
        gsap.to(p, {
          x: `random(-60, 60)`,
          y: `random(-60, 60)`,
          opacity: `random(0.3, 0.9)`,
          scale: `random(0.5, 2)`,
          duration: `random(4, 8)`,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: i * 0.2,
        });
      });
    }, ctaRef);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={ctaRef}
      className="relative py-32 overflow-hidden has-dark-hero"
    >
      <div className="absolute inset-0 bg-slate-950">
        <img
          src="https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1920&q=80"
          alt="Cinema"
          className="w-full h-full object-cover opacity-15"
        />
        <div className="absolute inset-0 bg-linear-to-b from-black via-slate-950/95 to-black" />
      </div>

      {/* Particles */}
      <div className="absolute inset-0 pointer-events-none">
        {Array(18)
          .fill(0)
          .map((_, i) => (
            <div
              key={i}
              className="cta-particle absolute rounded-full"
              style={{
                width: `${2 + (i % 3)}px`,
                height: `${2 + (i % 3)}px`,
                left: `${(i * 5.5) % 100}%`,
                top: `${(i * 7.3) % 100}%`,
                background:
                  i % 3 === 0 ? "#8251ec" : i % 3 === 1 ? "#1cac78" : "#e22635",
                opacity: 0.3,
              }}
            />
          ))}
      </div>

      {/* CTA network background */}
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.07] pointer-events-none">
        <svg viewBox="0 0 800 400" className="w-full max-w-5xl">
          {[
            [100, 200, 400, 200],
            [400, 200, 700, 200],
            [100, 200, 250, 100],
            [250, 100, 400, 200],
            [400, 200, 550, 100],
            [550, 100, 700, 200],
            [100, 200, 250, 300],
            [250, 300, 400, 200],
            [400, 200, 550, 300],
            [550, 300, 700, 200],
          ].map(([x1, y1, x2, y2], i) => (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#8251ec"
              strokeWidth="1"
              strokeDasharray="6 5"
            />
          ))}
          {[
            [100, 200],
            [250, 100],
            [250, 300],
            [400, 200],
            [550, 100],
            [550, 300],
            [700, 200],
          ].map(([cx, cy], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={i === 3 ? 14 : 7}
              fill="#8251ec"
              fillOpacity={i === 3 ? 0.9 : 0.5}
            >
              <animate
                attributeName="r"
                values={`${i === 3 ? 12 : 5};${i === 3 ? 16 : 9};${i === 3 ? 12 : 5}`}
                dur={`${2 + i * 0.3}s`}
                repeatCount="indefinite"
              />
            </circle>
          ))}
        </svg>
      </div>

      <div
        className="orb w-150 h-150 bg-red top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{ opacity: 0.05 }}
      />

      <div className="relative z-10 max-w-4xl mx-auto px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/15 bg-white/5 text-white/50 text-[11px] font-bold uppercase tracking-widest mb-8">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Begin Your Journey
          </div> */}
          <h2 className="font-serif text-4xl md:text-6xl lg:text-7xl font-bold text-white leading-[1.05] mb-6">
            {t.cta.headingLaunch}{" "}
            <span
              style={{
                background: "linear-gradient(135deg, var(--brand), #1cac78)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              {t.cta.headingDiscover}
            </span>
            <br />
            {t.cta.headingBuild}{" "}
            <span
              style={{
                background: "linear-gradient(135deg, #ffffff, #dbeafe)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              {t.cta.headingCommunities}
            </span>
          </h2>
          <p className="text-white/45 text-lg md:text-xl leading-relaxed max-w-2xl mx-auto mb-12">
            {t.cta.subtitle}
          </p>
        </motion.div>

        <motion.div
          className="flex flex-wrap justify-center gap-4 mb-16"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.2 }}
        >
          <button
            type="button"
            onClick={() => openAuthModal({ mode: "signup", role: "organizer" })}
            className="btn-red px-8 py-4 text-[15px] inline-block shadow-2xl shadow-red/25"
          >
            {t.cta.buttons.createFestival}
          </button>
          <Link
            href="/projects/upload"
            className="inline-block px-8 py-4 rounded-xl text-[15px] font-semibold border border-white/20 bg-white/[0.04] backdrop-blur-md text-white hover:bg-white/10 hover:border-white/35 transition-all duration-300"
          >
            {t.cta.buttons.uploadProject}
          </Link>
          <Link
            href="/festivals"
            className="inline-block px-8 py-4 rounded-xl text-[15px] font-semibold border border-white/10 text-white/75 hover:bg-white/5 transition-all duration-300"
          >
            {t.cta.buttons.exploreFestivals}
          </Link>
        </motion.div>

        <motion.div
          className="flex flex-wrap justify-center gap-12"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.4 }}
        >
          {[
            { val: "12,000+", label: t.cta.stats.activeFestivals },
            { val: "2M+", label: t.cta.stats.registeredCreators },
            { val: "130+", label: t.cta.stats.countries },
          ].map(({ val, label }) => (
            <div key={label} className="text-center">
              <div
                className="text-2xl font-bold"
                style={{
                  background: "linear-gradient(135deg, #ffffff, #dbeafe)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                {val}
              </div>
              <div className="text-xs text-white/35 uppercase tracking-widest mt-1">
                {label}
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

/* ════════════════════════════════════════════
   ROOT EXPORT
════════════════════════════════════════════ */
export default function HowItWorksClient() {
  // Mount reveal observer for legacy .reveal elements
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) e.target.classList.add("visible");
        }),
      { threshold: 0.1 },
    );
    document.querySelectorAll(".reveal").forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  return (
    <main className="how-it-works editorial relative overflow-x-hidden">
      <HeroSection />
      <InteractiveRoleFlow />
      <StoryScrollSection />
      <DiscoveryNetwork />
      <PremiumSection />
      <TrustSection />
      <FinalCTA />
    </main>
  );
}
