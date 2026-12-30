"use client";

import { useEffect } from "react";

/**
 * Handles page-level effects that only apply to the landing page:
 * – Scroll-reveal animations (.reveal → .visible)
 * – Top cinematic scroll-progress bar (--scroll-progress)
 */
export default function LandingPageClient() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("reveal-ready");

    // ── Smooth scroll-progress hairline ────────────────────────
    let rafId = 0;
    const updateScroll = () => {
      rafId = 0;
      const maxScroll = Math.max(1, root.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      root.style.setProperty("--scroll-progress", progress.toFixed(4));
    };
    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateScroll);
    };
    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    // ── Scroll-reveal (cards stay visible once entered) ────────
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("visible");
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -32px 0px" }
    );

    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

    // Several homepage sections render their reveal elements after an async fetch.
    const mutationObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => {
          if (!(node instanceof Element)) return;
          if (node.matches(".reveal")) observer.observe(node);
          node.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
        });
      }
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      root.classList.remove("reveal-ready");
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, []);

  return <div className="scroll-progress" aria-hidden="true" />;
}
