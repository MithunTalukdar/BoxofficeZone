"use client";

import { useState, useEffect, useMemo } from "react";
import { creator } from "@/lib/creators";
import { useUser } from "@/context/UserContext";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/creators";
import ProfileHero from "./ProfileHero";
import ProfileStats from "./ProfileStats";
import ProfileNav from "./ProfileNav";
import ProfileAbout from "./ProfileAbout";
import TrackRecord from "./TrackRecord";
import ProfileGallery from "./ProfileGallery";
import ProjectsList from "./ProjectsList";
import ProfileAwards from "./ProfileAwards";
import ProfileContact from "./ProfileContact";
import ProfileLinks from "./ProfileLinks";
import ProfileNews from "./ProfileNews";
import ProfileAttachments from "./ProfileAttachments";
import ProfilePersonalDetails from "./ProfilePersonalDetails";
import ProfileEducation from "./ProfileEducation";
import ProfileRecognition from "./ProfileRecognition";

export default function ProfilePageClient({ creator: initialCreator }: { creator: creator }) {
  const t = usePageDict(pageDictionaries);
  const { user } = useUser();
  const [creator] = useState<creator>(initialCreator);

  const TABS = [
    { id: "about", label: t.nav.about },
    { id: "gallery", label: t.nav.gallery },
    { id: "projects", label: t.nav.projects },
    { id: "track-record", label: t.nav.trackRecord },
    { id: "awards", label: t.nav.awards },
    { id: "recognition", label: t.nav.recognition },
    { id: "news", label: t.nav.news },
    { id: "personal", label: t.nav.personal },
    { id: "education", label: t.nav.education },
    { id: "contact", label: t.nav.contact },
  ];

  const isOwnProfile = useMemo(() => {
    if (!user) return false;
    if (user.role !== "creator") return true;

    return creator.email === user.email;
  }, [user, creator]);

  useEffect(() => {
    if (user?.role === "creator" && !isOwnProfile) {
      window.location.href = "/";
    }
  }, [user, isOwnProfile]);

  const [activeTab, setActiveTab] = useState("about");

  const hasPersonalDetails = useMemo(() => {
    if (!creator.personalDetails) return false;
    return Object.values(creator.personalDetails).some(val => val !== undefined && val !== "");
  }, [creator.personalDetails]);

  const hasEducation = useMemo(() => {
    return creator.education && creator.education.length > 0;
  }, [creator.education]);

  const tabs = useMemo(() => {
    return TABS.filter((tab) => {
      if (tab.id === "gallery") return creator.gallery && creator.gallery.length > 0;
      if (tab.id === "projects") return creator.projects && creator.projects.length > 0;
      if (tab.id === "personal") return hasPersonalDetails;
      if (tab.id === "contact") return !!(creator.companyName || creator.address || creator.email || creator.phone);
      // We check if the creator has any project with awards
      if (tab.id === "awards") {
        if (creator.showAwards === false) return false;
        return creator.projects.some((p) => p.awards && p.awards.length > 0);
      }
      if (tab.id === "track-record") {
        if (creator.showTrackRecord === false) return false;
        return creator.projects.some((p) => p.awards && p.awards.length > 0);
      }
      if (tab.id === "education") return hasEducation;
      if (tab.id === "recognition") return creator.accreditations && creator.accreditations.length > 0;
      if (tab.id === "news") return creator.news && creator.news.length > 0;
      return true;
    });
  }, [creator, hasEducation, hasPersonalDetails]);

  // Keep active tab in sync while scrolling
  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    tabs.forEach(({ id }) => {
      const el = document.getElementById(`section-${id}`);
      if (!el) return;
      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setActiveTab(id);
          }
        },
        { rootMargin: "-30% 0px -60% 0px" }
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, [tabs]);

  const scrollTo = (id: string) => {
    const el = document.getElementById(`section-${id}`);
    if (el) {
      const offset = 140; // sticky header + nav offset height
      const top = el.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: "smooth" });
      setActiveTab(id);
    }
  };

  // Deep link from elsewhere (e.g. the project page's "Contact Creator"
  // button, which navigates here with ?contact=1) — jump straight to the
  // contact section once the page has mounted.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("contact") === "1") {
      const frame = requestAnimationFrame(() => {
        scrollTo("contact");
        params.delete("contact");
        const qs = params.toString();
        window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : ""));
      });
      return () => cancelAnimationFrame(frame);
    }
  }, []);

  if (user?.role === "creator" && !isOwnProfile) {
    return null;
  }

  // Some sections are shown side by side, so keep both their nav items lit up
  // whenever either one is the section currently in view.
  const LINKED_TAB_GROUPS = [
    ["projects", "track-record"],
    ["awards", "recognition", "news"],
  ];
  const linkedGroup = LINKED_TAB_GROUPS.find((group) => group.includes(activeTab));
  const activeTabs = linkedGroup ?? activeTab;

  return (
    <div className="min-h-screen bg-white dark:bg-black">
      {/* Hero banner + profile row */}
      <ProfileHero creator={creator} onContactClick={() => scrollTo("contact")} />

      {/* Sticky navigation */}
      <ProfileNav tabs={tabs} activeTab={activeTabs} onTabClick={scrollTo} />

      {/* Page body content sections */}
      <main className="editorial max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Section: About */}
        <section id="section-about" className="scroll-mt-36">
          <ProfileAbout creator={creator} />
        </section>

        {/* Section: Gallery */}
        {creator.gallery && creator.gallery.length > 0 && (
          <section id="section-gallery" className="scroll-mt-36">
            <ProfileGallery creator={creator} />
          </section>
        )}

        {/* Grid for Projects & Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-6">
            {creator.projects && creator.projects.length > 0 && (
              <section id="section-projects" className="scroll-mt-36 space-y-6">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9  flex items-center justify-center text-primary shrink-0">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.069A1 1 0 0121 8.87V15.13a1 1 0 01-1.447.9L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <h2 className="font-sans tracking-tight text-2xl md:text-2xl text-slate-900 dark:text-white flex items-baseline gap-2">
                    <span>{t.projects.sectionTitle}</span>
                    <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                      ({creator.projects.length} {creator.projects.length === 1 ? t.projects.project : t.projects.projectsPlural})
                    </span>
                  </h2>
                </div>
                <ProjectsList creator={creator} />
              </section>
            )}
            {/* Section: Awards */}
            {creator.showAwards !== false && creator.projects.some((p) => p.awards && p.awards.length > 0) && (
              <section id="section-awards" className="scroll-mt-36">
                <ProfileAwards creator={creator} />
              </section>
            )}
            {/* Section: Recognition */}
            {creator.accreditations && creator.accreditations.length > 0 && (
              <section id="section-recognition" className="scroll-mt-36">
                <ProfileRecognition creator={creator} />
              </section>
            )}
            {hasPersonalDetails && (
              <section id="section-personal" className="scroll-mt-36">
                <ProfilePersonalDetails creator={creator} />
              </section>
            )}
            {hasEducation && (
              <section id="section-education" className="scroll-mt-36">
                <ProfileEducation creator={creator} />
              </section>
            )}
          </div>

          <div className="lg:col-span-4 space-y-5">
            {creator.showTrackRecord !== false && (
              <section id="section-track-record" className="scroll-mt-36">
                <TrackRecord creator={creator} />
              </section>
            )}
            <ProfileLinks creator={creator} />
            <section id="section-news" className="scroll-mt-36">
              <ProfileNews creator={creator} />
            </section>
            <ProfileAttachments creator={creator} />
            <ProfileStats creator={creator} />
          </div>
        </div>



        {/* Organization & Contact section */}
        <section id="section-contact" className="scroll-mt-36 mt-8">
          <ProfileContact creator={creator} />
        </section>
      </main>
    </div>
  );
}
