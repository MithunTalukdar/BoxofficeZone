# BoxOfficeZone — Design & Architecture Guide

Welcome to the **BoxOfficeZone (BOZ)** codebase. This document is designed to serve as a comprehensive blueprint for developers and AI agents to understand the project structure, the custom design system, and patterns to build new pages that match the visual style, interactive feel, and thematic structure of the application.

---

## 1. Core Branding & Theme Mapping System

> [!IMPORTANT]  
> **THE "RED IS NAVY" PARADIGM**  
> BoxOfficeZone underwent a major branding evolution from a red theme to a modern **Navy & Crimson** aesthetic. To preserve backwards-compatibility and avoid breaking changes in class names, the Tailwind theme has been strategically remapped.
> * **Standard Tailwind red color classes (`bg-red`, `text-red`, `btn-red`) render as Primary Navy Blue (`#0177cf`).**
> * Do **NOT** assume `text-red` means standard red. It is **Navy Blue**.

### Color Palette Map

| Component Token | Tailwind Class / Alias | Hex / Value (Light) | Hex / Value (Dark) | Design Role |
| :--- | :--- | :--- | :--- | :--- |
| **Primary Navy** | `--color-red`, `--color-primary` | `#0177cf` (`oklch(0.52 0.17 245)`) | `#60a5fa` (Auto-mapped) | Primary CTAs, active links, branding badges |
| **Crimson** | `--color-secondary` | `#e22635` (`oklch(0.50 0.22 22)`) | `#e22635` | Secondary CTAs, accent lines, special tags |
| **Emerald Green** | `--color-tertiary` | `#1cac78` (`oklch(0.64 0.14 163)`) | `#1cac78` | Highlight banners, success states, green badges |
| **Primary Text** | `text-slate-900` | `#1a2744` | `#f8fafc` (Auto-mapped) | Headings, main copy |
| **Secondary Text** | `text-slate-600` / `text-gray-600` | `#5c6b8c` | `#94a3b8` (Auto-mapped) | Subheadings, dates, descriptive text |
| **Base Background** | `bg-white` / `bg-slate-50` | `#ffffff` | `#000000` (Auto-mapped) | Page backdrop, panel backdrops |

---

## 2. Global Styling & Tailwind v4 Custom Tokens

All core styling utilities are defined in [src/app/globals.css](file:///e:/Repos/boxofficezone/boxofficezone-next/src/app/globals.css) using **Tailwind CSS v4**'s `@theme inline` structure. 

### Custom Core CSS Utilities

To keep page themes consistent, always utilize the following predefined CSS classes:

```css
/* ── Glassmorphism (Premium dynamic cards) ── */
.glass {
  background: rgba(255, 255, 255, 0.80);
  border: 1px solid rgba(1, 119, 207, 0.15);
  backdrop-filter: blur(20px);
  box-shadow: 0 4px 24px rgba(1, 119, 207, 0.08);
}
.dark .glass {
  background: rgba(0, 0, 0, 0.80) !important;
  border-color: rgba(1, 119, 207, 0.25) !important;
}

/* ── Primary Navy Gradient Button (with animated light flare) ── */
.btn-red {
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #0177cf, #014a80);
  color: #ffffff;
  font-weight: 700;
  border-radius: 6px;
  transition: transform 0.2s, box-shadow 0.2s;
}
.btn-red:hover::after {
  transform: translateX(100%); /* Triggers beautiful scanning reflection */
}

/* ── Secondary Crimson Button ── */
.btn-crimson {
  background: linear-gradient(135deg, #e22635, #b01c28);
  color: #ffffff;
  font-weight: 700;
  border-radius: 6px;
  transition: transform 0.2s, box-shadow 0.2s;
}
.btn-crimson:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 40px rgba(226, 38, 53, 0.35);
}

/* ── Outlined Ghost Button ── */
.btn-ghost {
  background: transparent;
  border: 1px solid rgba(1, 119, 207, 0.40);
  color: #0177cf;
  font-weight: 600;
  border-radius: 6px;
  transition: all 0.2s;
}

/* ── Gradient Text ── */
.text-gradient {
  background: linear-gradient(135deg, #0177cf 0%, #014a80 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
.text-gradient-crimson {
  background: linear-gradient(135deg, #e22635 0%, #b01c28 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* ── Section Eyebrow ── */
.section-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  color: #0177cf;
}
```

### Premium Visual Aesthetics (The "Wow" Factor)

* **Ambient Glow Orbs**: Insert absolute-positioned `.orb` elements with `bg-red` (navy blue) or `bg-accent` to create floating background blurs that animate via custom keyframes:
  ```tsx
  <div className="orb w-150 h-150 bg-red -top-25 -left-50 opacity-10 pointer-events-none" />
  ```
* **Card Lifting Transition**: Add `.card-hover` to any grid card to enable a subtle upward 6px shift with an indigo-tinted shadow glow.
* **Subtle Dot-Grid Texture**: Injected automatically onto the `body::before` pseudo-element. Avoid overlaying full opaque banners that cover this texture unless required by design.

---

## 3. Project File Architecture

The project is structured around **Next.js 16 (App Router)** and **Tailwind CSS v4**:

```
boxofficezone-next/
├── src/
│   ├── app/                    # Routing layer
│   │   ├── buy-and-sell/       # Buy and Sell module (Tickets, Merch)
│   │   ├── creative-services/  # Services for designers & organizers
│   │   ├── creators/           # Creator community lists & portfolios
│   │   ├── festivals/          # Festival directories & showcases
│   │   ├── marketing/          # Grow With BOZ page
│   │   ├── globals.css         # Global styles, variables & Tailwind configs
│   │   ├── layout.tsx          # Root theme providers, script injectors
│   │   └── page.tsx            # Main Landing page
│   ├── components/             # Reusable UI elements (Navbar, Footer, Hero)
│   ├── context/                # Theme/Auth providers (UserContext.tsx)
│   └── lib/                    # Mock databases and dataset handlers
│       ├── creators.ts         # Creators database
│       ├── data.ts             # Festivals database
│       └── ticketData.ts       # Tickets database
└── tailwind.config.ts          # Minimalistic extension mapping config
```

### Client vs Server Separation Pattern

To leverage Server Components while retaining premium high-fidelity interactions, pages are organized using a **Delegation Pattern**:
1. `page.tsx` acts as a clean, lightweight server component. It handles page metadata and asynchronous server fetching.
2. It immediately renders and delegates the interface structure to a client-side component (e.g. `CreativeServicesClient.tsx`).
3. The client component handles state, hooks, GSAP, Framer Motion, and interactive logic.

---

## 4. Premium Dynamics & Animation Guidelines

To sustain a state-of-the-art interactive experience, BoxOfficeZone utilizes two animation libraries:
1. **Framer Motion**: Used for declarative entry, hover states, toggles, and modal layouts.
2. **GSAP (GreenSock) + ScrollTrigger**: Used for heavy, highly precise scroll-based orchestrations (such as scroll-pin accordions).

### GSAP Usage Policy

Always verify whether a window object exists before registering GSAP plugins, as server-side execution will break. Keep standard cleanups in mind:

```tsx
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

// Inside your client component:
useEffect(() => {
  const ctx = gsap.context(() => {
    // Write your GSAP animations here
    gsap.fromTo(".animate-item", 
      { opacity: 0, y: 30 },
      { opacity: 1, y: 0, scrollTrigger: ".trigger-container" }
    );
  });
  return () => ctx.revert(); // Essential cleanup
}, []);
```

---

## 5. Next.js 16/15 Key Technical Rules

> [!WARNING]  
> **NEXT.JS UPGRADE RULES**  
> This project operates on Next.js 16. The router and cookie-state operations have strict rules:
> 1. **Params are Async**: In server layouts and page dynamic components, `params` and `searchParams` **MUST** be awaited before accessing properties:
>    ```tsx
>    export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
>      const { slug } = await params;
>      // ...
>    }
>    ```
> 2. **Cookies & Headers are Async**: In API routes or server layouts, always await cookie extraction:
>    ```tsx
>    const cookieStore = await cookies();
>    const theme = cookieStore.get("theme")?.value;
>    ```

---

## 6. Page Template Blueprint (Quick Start)

When creating a new page in the system, copy the following structure to match the theme flawlessly:

### Step A: Create `src/app/my-page/page.tsx` (Server Component)

```tsx
import { Metadata } from "next";
import MyPageClient from "./MyPageClient";

export const metadata: Metadata = {
  title: "My Feature Page — BoxOfficeZone",
  description: "A premium feature workspace on BoxOfficeZone.",
};

export default function MyPage() {
  return <MyPageClient />;
}
```

### Step B: Create `src/app/my-page/MyPageClient.tsx` (Client Component)

```tsx
"use client";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { motion } from "framer-motion";

export default function MyPageClient() {
  return (
    <>
      <Navbar />
      
      <main className="relative min-h-screen bg-white dark:bg-black transition-colors duration-300 overflow-hidden">
        
        {/* Subtle Ambient Orb */}
        <div className="orb w-120 h-120 bg-red top-0 left-0 opacity-10 pointer-events-none" />

        {/* Hero Section */}
        <section className="relative pt-32 pb-20 max-w-7xl mx-auto px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            {/* Section Eyebrow Label */}
            <div className="section-label mb-4 justify-center mx-auto">
              Introducing Feature
            </div>
            
            {/* Brand Serif Heading */}
            <h1 className="font-serif text-5xl md:text-6xl font-bold text-slate-900 dark:text-white mb-6">
              Create Without <span className="text-gradient">Limits.</span>
            </h1>
            
            {/* Descriptive Body */}
            <p className="text-slate-600 dark:text-slate-400 text-lg max-w-2xl mx-auto mb-10">
              Discover the new visual canvas built specifically for professional creators and festival curators.
            </p>

            {/* CTAs matching the brand gradients */}
            <div className="flex gap-4 justify-center">
              <button className="btn-red px-8 py-3.5 text-sm font-bold shadow-lg shadow-blue-500/10">
                Get Started
              </button>
              <button className="btn-ghost px-8 py-3.5 text-sm font-bold">
                Learn More
              </button>
            </div>
          </motion.div>
        </section>

        {/* Content Section (Glass Card Grid) */}
        <section className="py-20 max-w-7xl mx-auto px-6 lg:px-8 relative z-10">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="glass rounded-lg p-8 card-hover">
              <h3 className="font-serif text-2xl font-bold text-slate-900 dark:text-white mb-3">
                For Organizers
              </h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm">
                Custom visual identities and dedicated responsive festival hubs built from scratch.
              </p>
            </div>
            
            <div className="glass-red rounded-lg p-8 card-hover">
              <h3 className="font-serif text-2xl font-bold text-slate-900 dark:text-white mb-3">
                For Creators
              </h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm">
                Cinematic key art, award-ready laurels, and state-of-the-art interactive profiles.
              </p>
            </div>
          </div>
        </section>

      </main>
      
      <Footer />
    </>
  );
}
```

---

*This guide guarantees perfect synergy across BoxOfficeZone's features. Always respect the "Red is Navy" paradigm, rely on the automatic dark mode token mappings, and prioritize visual fluid motion.*
