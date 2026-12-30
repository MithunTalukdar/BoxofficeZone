"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const EXCLUDED_PATH_RE =
  /^\/(admin|creator-dashboard|organizer-dashboard|judge-dashboard|reset-password|account\/recover)(\/|$)|\/login(\/|$)/;

const SKIP_ANCESTOR_SELECTOR =
  ".cine-reveal, nav, footer, aside, table, form, [role='dialog'], [role='menu'], [role='listbox'], .swiper-slide, .cinema-filmstrip-shell, .partners-marquee-shell, .marquee-wrap, [aria-hidden='true']";

const TARGET_SELECTOR =
  "main h1, main h2, main .section-label, main .cine-caption, section h1, section h2, section .section-label";

export default function GlobalCinematicCaptions() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    const isExcluded = EXCLUDED_PATH_RE.test(pathname ?? "");
    if (isExcluded) {
      root.classList.remove("cine-ready");
      return;
    }

    root.classList.add("cine-ready");

    // Track explicit .cine-reveal blocks (Home + any page that opts in)
    const cineBlockObserver = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("visible");
          } else if (
            e.boundingClientRect.top > window.innerHeight * 0.92 ||
            e.boundingClientRect.bottom < 0
          ) {
            e.target.classList.remove("visible");
          }
        }
      },
      { threshold: 0.16, rootMargin: "0px 0px -44px 0px" }
    );

    // Track auto-tagged page headings/captions across every public route
    const autoObserver = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("cine-auto-visible");
          } else if (
            e.boundingClientRect.top > window.innerHeight * 0.92 ||
            e.boundingClientRect.bottom < 0
          ) {
            e.target.classList.remove("cine-auto-visible");
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -36px 0px" }
    );

    const observedBlocks = new WeakSet<Element>();
    const observedAuto = new WeakSet<Element>();

    const tagCandidate = (el: Element) => {
      if (observedAuto.has(el)) return;
      if (el.closest(SKIP_ANCESTOR_SELECTOR)) return;
      // Avoid animating clickable card/nav links
      if (el.closest("a, button, label")) return;

      const isLabel = el.classList.contains("section-label");
      const isCaption = el.classList.contains("cine-caption");
      if (!isLabel && !isCaption) {
        const fontSize = parseFloat(getComputedStyle(el).fontSize || "0");
        if (Number.isFinite(fontSize) && fontSize < 20) return;
      }

      observedAuto.add(el);
      el.setAttribute("data-cine-auto", isLabel ? "kicker" : "heading");

      const rect = el.getBoundingClientRect();
      const inViewNow = rect.top < window.innerHeight * 0.96 && rect.bottom > 0;
      if (inViewNow) {
        // Trigger entrance flash on next paint rather than flashing invisible
        requestAnimationFrame(() => el.classList.add("cine-auto-visible"));
      }
      autoObserver.observe(el);
    };

    const scan = (scope: ParentNode = document) => {
      if (scope instanceof Element && scope.matches(".cine-reveal") && !observedBlocks.has(scope)) {
        observedBlocks.add(scope);
        cineBlockObserver.observe(scope);
      }
      scope.querySelectorAll(".cine-reveal").forEach((el) => {
        if (observedBlocks.has(el)) return;
        observedBlocks.add(el);
        cineBlockObserver.observe(el);
      });

      if (scope instanceof Element && scope.matches(TARGET_SELECTOR)) {
        tagCandidate(scope);
      }
      scope.querySelectorAll(TARGET_SELECTOR).forEach(tagCandidate);
    };

    // Defer initial DOM tagging until after React finishes hydrating {children}
    // so no hydration mismatch ever fires on SSR headings.
    let disposed = false;
    let initTimer: ReturnType<typeof setTimeout> | null = null;
    let scanRaf = 0;

    const mutationObserver = new MutationObserver(() => {
      if (disposed || scanRaf) return;
      scanRaf = requestAnimationFrame(() => {
        scanRaf = 0;
        if (!disposed) scan(document);
      });
    });

    initTimer = setTimeout(() => {
      if (disposed) return;
      scan(document);
      mutationObserver.observe(document.body, { childList: true, subtree: true });
    }, 60);

    return () => {
      disposed = true;
      if (initTimer !== null) clearTimeout(initTimer);
      if (scanRaf) cancelAnimationFrame(scanRaf);
      cineBlockObserver.disconnect();
      autoObserver.disconnect();
      mutationObserver.disconnect();
      root.classList.remove("cine-ready");
    };
  }, [pathname]);

  return null;
}
