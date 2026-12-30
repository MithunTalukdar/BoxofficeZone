import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, GraduationCap, Megaphone, Palette, Film, ShoppingBag, Headphones } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Platform Services — BoxOfficeZone",
  description:
    "Explore BoxOfficeZone services for creators, submitters and festival organizers: Workshops & Master Classes, Marketing Campaigns, Design Services, Project Marketplace and DCP standards.",
};

const SERVICE_CARDS = [
  {
    href: "/workshops",
    icon: GraduationCap,
    eyebrow: "Training & Mentorship",
    title: "Workshops & Master Classes",
    description:
      "Join live online, physical, hybrid, or 1-to-1 sessions led by verified industry instructors, or host your own workshop and issue verified certificates.",
    cta: "Browse Workshops",
    accent: "from-violet-500/20 to-fuchsia-500/10 border-violet-500/30",
    iconColor: "text-violet-600 dark:text-violet-300",
  },
  {
    href: "/marketing",
    icon: Megaphone,
    eyebrow: "Visibility & Growth",
    title: "Marketing Services",
    description:
      "Boost festival submissions and creator visibility with homepage features, spotlight placements, sponsored listings, and curated outreach campaigns.",
    cta: "Explore Marketing",
    accent: "from-cyan-500/20 to-blue-500/10 border-cyan-500/30",
    iconColor: "text-cyan-600 dark:text-cyan-300",
  },
  {
    href: "/creative-services",
    icon: Palette,
    eyebrow: "Identity & Assets",
    title: "Design Services",
    description:
      "Commission festival identities, promotional posters, laurels, certificates, banners, trailers, and social kits built by BoxOfficeZone designers.",
    cta: "View Design Services",
    accent: "from-fuchsia-500/20 to-pink-500/10 border-fuchsia-500/30",
    iconColor: "text-fuchsia-600 dark:text-fuchsia-300",
  },
  {
    href: "/projects",
    icon: ShoppingBag,
    eyebrow: "Marketplace",
    title: "Buy & License Projects",
    description:
      "Discover curated independent projects from creators and submitters ready for festival showcases, programming, and future distribution inquiries.",
    cta: "Buy Projects",
    accent: "from-emerald-500/20 to-teal-500/10 border-emerald-500/30",
    iconColor: "text-emerald-600 dark:text-emerald-300",
  },
  {
    href: "/dcp-required",
    icon: Film,
    eyebrow: "Exhibition Guide",
    title: "DCP Technical Standards",
    description:
      "Review theatrical Digital Cinema Package specifications, KDM encryption basics, and pre-delivery checklists for physical festival screenings.",
    cta: "Read DCP Guide",
    accent: "from-amber-500/20 to-orange-500/10 border-amber-500/30",
    iconColor: "text-amber-600 dark:text-amber-300",
  },
  {
    href: "/contact",
    icon: Headphones,
    eyebrow: "Dedicated Help",
    title: "Support & Advisory",
    description:
      "Need help configuring a festival, custom service bundle, or enterprise onboarding? Reach our support desk Monday–Saturday (10:00 a.m.–6:00 p.m. IST).",
    cta: "Contact Support",
    accent: "from-slate-500/15 to-indigo-500/10 border-slate-300/60 dark:border-white/15",
    iconColor: "text-slate-700 dark:text-slate-200",
  },
] as const;

export default function ServicesPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-50 dark:bg-[#070a18] text-slate-900 dark:text-white pt-28 pb-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-12">
          <header className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-violet-700 dark:text-violet-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
              BoxOfficeZone Ecosystem
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08]">
              Services built for{" "}
              <span className="text-gradient">Creators &amp; Organizers</span>
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              From workshops and visual branding to targeted promotion and exhibition standards, everything you need to grow your event or creative project lives in one place.
            </p>
          </header>

          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.href}
                  href={card.href}
                  className={`group rounded-3xl border bg-gradient-to-br ${card.accent} bg-white/80 dark:bg-slate-950/60 backdrop-blur-xl p-7 flex flex-col justify-between gap-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_24px_56px_-20px_rgba(109,40,217,0.3)]`}
                >
                  <div className="space-y-4">
                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-white/[0.06] shadow-sm">
                      <Icon className={`h-6 w-6 ${card.iconColor}`} />
                    </div>
                    <div>
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                        {card.eyebrow}
                      </p>
                      <h2 className="mt-1.5 text-xl font-black tracking-tight text-slate-900 dark:text-white group-hover:text-violet-700 dark:group-hover:text-cyan-300 transition-colors">
                        {card.title}
                      </h2>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {card.description}
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-cyan-300 group-hover:gap-2.5 transition-all">
                    {card.cta} <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              );
            })}
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
