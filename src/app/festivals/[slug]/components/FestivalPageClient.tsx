"use client";

import { useState, useEffect, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import type { Festival } from "@/lib/data";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useUser } from "@/context/UserContext";
import { openAuthModal } from "@/lib/auth-modal-events";
import { BuyTicketGateModal, useBuyTicketGuard, SubmitProjectGateModal } from "@/components/BuyTicketGateModal";
import FestivalHero from "./FestivalHero";
import SubmitToFestivalModal from "./SubmitToFestivalModal";
import FestivalNav from "./FestivalNav";
import FestivalAbout from "./FestivalAbout";
import FestivalDates from "./FestivalDates";
import FestivalCategories from "./FestivalCategories";
import FestivalResult from "./FestivalResult";
import FestivalVotingResult from "./FestivalVotingResult";
import FestivalProspective from "./FestivalProspective";
import FestivalAttachments from "./FestivalAttachments";
import FestivalAccreditation from "./FestivalAccreditation";
import FestivalAwards from "./FestivalAwards";
import FestivalRules from "./FestivalRules";
import FestivalGallery from "./FestivalGallery";
import FestivalReviews from "./FestivalReviews";
import FestivalOrganizers from "./FestivalOrganizers";
import FestivalNews from "./FestivalNews";
import FestivalContact from "./FestivalContact";
import FestivalStatus from "./FestivalStatus";
import FestivalSponsors from "./FestivalSponsors";
import DonateFloatingButton from "./DonateFloatingButton";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";

const TAB_IDS = [
  "about",
  "gallery",
  "dates",
  "categories",
  "result",
  "news",
  "sponsors",
  "accreditation",
  "awards",
  "rules",
  "reviews",
  "organizers",
  "contact",
  // "status",
] as const;

export default function FestivalPageClient({ fest }: { fest: Festival }) {
  const t = usePageDict(pageDictionaries).nav;
  const TABS = useMemo(() => {
    const labels: Record<(typeof TAB_IDS)[number], string> = {
      about: t.about,
      gallery: t.gallery,
      dates: t.datesDeadlines,
      categories: t.categoriesFees,
      result: t.result,
      news: t.news,
      sponsors: t.sponsors,
      accreditation: t.accreditation,
      awards: t.awardsPrizes,
      rules: t.rulesRegulations,
      reviews: t.reviewsRatings,
      organizers: t.organizers,
      contact: t.contact,
    };
    return TAB_IDS.map((id) => ({ id: id as string, label: labels[id] }));
  }, [t]);
  const { user } = useUser();
  // Only the organizer who owns this festival — not organizers in general —
  // gets the "create a deadline" empty state below instead of the public
  // Submissions Closed notice.
  const isOwnerViewer = user?.role === "organizer" && !!fest.organizerId && user.id === fest.organizerId;
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState("about");
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [presetCategoryKey, setPresetCategoryKey] = useState<string | undefined>(undefined);
  const [presetProjectId, setPresetProjectId] = useState<string | undefined>(undefined);
  const [submitGateOpen, setSubmitGateOpen] = useState(false);

  const openSubmitModal = (categoryKey?: string) => {
    if (user?.role === "organizer") {
      setSubmitGateOpen(true);
      return;
    }
    if (!user) {
      openAuthModal({ mode: "signup", role: "creator" });
      return;
    }
    setPresetCategoryKey(categoryKey);
    setSubmitModalOpen(true);
  };

  // A "Submit Now" button clicked from outside this page (festival listing
  // cards, homepage showcases, or an "Invite to Submit" email/notification
  // with a specific project attached) links here with ?submit=1 (and
  // optionally &projectId=...) — auto-open the modal once the page loads,
  // then strip the params so it doesn't reopen on back/forward navigation.
  useEffect(() => {
    if (searchParams.get("submit") !== "1") return;
    const frame = requestAnimationFrame(() => {
      setPresetProjectId(searchParams.get("projectId") ?? undefined);
      openSubmitModal();
      const next = new URLSearchParams(searchParams.toString());
      next.delete("submit");
      next.delete("projectId");
      router.replace("/festivals/" + (fest.slug ?? fest.id) + (next.size ? "?" + next : ""), { scroll: false });
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const tabs = useMemo(() => {
    return TABS.filter(tab => {
      if (tab.id === "categories") return !fest.submissionDeadlinePassed;
      if (tab.id === "sponsors") return fest.sponsors && fest.sponsors.length > 0;
      if (tab.id === "accreditation") return fest.accreditations && fest.accreditations.length > 0;
      if (tab.id === "gallery") return fest.gallery && fest.gallery.length > 0;
      if (tab.id === "result") return !!fest.result;
      if (tab.id === "reviews") return fest.reviews && fest.reviews.length > 0;
      if (tab.id === "organizers") return fest.organizers && fest.organizers.length > 0;
      if (tab.id === "news") return fest.news && fest.news.length > 0;
      if (tab.id === "status") return fest.statusUpdates && fest.statusUpdates.length > 0;
      return true;
    });
  }, [fest]);

  // IntersectionObserver — keep active tab in sync while scrolling.
  //
  // One observer for every section, tracking which are currently inside the
  // band and picking the topmost of them in document order. The previous
  // version gave each section its own observer and set the tab from whichever
  // callback happened to fire last, which is not a defined order — and
  // because Dates & Deadlines and the sidebar sections (Categories, Result,
  // News, Attachments) sit side by side in one grid row, several of them are
  // in the band at once and the highlight would flip to whichever won the
  // race. Entries that leave are also removed now; before, a section only ever
  // set the tab and never released it, so the highlight could stay on a
  // section scrolled well past — including while reading a section that has no
  // tab of its own, like Event at a Glance.
  useEffect(() => {
    const visible = new Set<string>();
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id.replace(/^section-/, "");
          if (entry.isIntersecting) visible.add(id);
          else visible.delete(id);
        }
        // `tabs` is in document order, so the first match is the highest
        // section still in the band.
        const next = tabs.find(({ id }) => visible.has(id));
        if (next) setActiveTab(next.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    tabs.forEach(({ id }) => {
      const el = document.getElementById(`section-${id}`);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [tabs]);

  const booking = useBuyTicketGuard();
  const { hero } = usePageDict(pageDictionaries);
  const scrollTo = (id: string) => {
    const el = document.getElementById(`section-${id}`);
    if (el) {
      const offset = 144;
      const top = el.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: "smooth" });
      setActiveTab(id);
    }
  };

  return (
    <div className="has-dark-hero">
      <Navbar />

      {/* Hero */}
      <FestivalHero fest={fest} onSubmitClick={() => openSubmitModal()} />

      <SubmitToFestivalModal
        open={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
        fest={fest}
        presetCategoryKey={presetCategoryKey}
        presetProjectId={presetProjectId}
      />

      <SubmitProjectGateModal open={submitGateOpen} onClose={() => setSubmitGateOpen(false)} />

      {/* Sticky nav */}
      <BuyTicketGateModal open={booking.gateOpen} onClose={() => booking.setGateOpen(false)} />
      <FestivalNav
        action={fest.hasTickets && (
          <a className="btn-red shrink-0 text-xs px-4 py-3" href={`/festivals/checkout?slug=${fest.slug ?? fest.id}`} onClick={booking.guardBuyClick}>
            {hero.buyTickets}
          </a>
        )}
        tabs={tabs}
        activeTab={activeTab}
        onTabClick={scrollTo}
      />

      {/* Page body */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        <section id="section-about">
          <FestivalAbout fest={fest} />
        </section>

        {fest.gallery && fest.gallery.length > 0 && (
          <section id="section-gallery">
            <FestivalGallery fest={fest} />
          </section>
        )}

        {/* <div className="divider" /> */}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <section id="section-dates" className="lg:col-span-8">
            <FestivalDates fest={fest} />
          </section>

          <div className="lg:col-span-4 space-y-5">
            <section id="section-categories">
              {fest.submissionDeadlinePassed && isOwnerViewer && !fest.eventHasStarted ? (
                <div className="glass rounded-lg p-6 border border-amber-200/60 dark:border-amber-900/40 bg-amber-50/50 dark:bg-amber-950/10 flex items-start gap-3.5">
                  <svg className="w-7 h-7 text-amber-600 dark:text-amber-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="9" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v5m0 3h.01" />
                  </svg>
                  <div>
                    <p className="text-sm font-bold text-amber-700 dark:text-amber-400">No submissions right now</p>
                    <p className="text-xs text-amber-600/80 dark:text-amber-400/80 mt-1 leading-relaxed">
                      Your submission deadlines have closed, but the festival hasn&apos;t started yet — add a new deadline to keep accepting entries.
                    </p>
                    <a
                      href="/organizer-dashboard?section=manage-festivals&tab=deadlines"
                      className="inline-block mt-3 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-md px-3 py-1.5 transition-colors"
                    >
                      Create New Deadline
                    </a>
                  </div>
                </div>
              ) : fest.submissionDeadlinePassed ? (
                <div className="glass rounded-lg p-6 border border-red-200/60 dark:border-red-900/40 bg-red-50/50 dark:bg-red-950/10 flex items-start gap-3.5">
                  <svg className="w-7 h-7 text-red-600 dark:text-red-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="9" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.5 9.5l5 5m0-5l-5 5" />
                  </svg>
                  <div>
                    <p className="text-sm font-bold text-red-700 dark:text-red-400">Submissions Closed</p>
                    <p className="text-xs text-red-600/80 dark:text-red-400/80 mt-1 leading-relaxed">
                      The submission deadline has passed — this festival is no longer accepting new entries.
                    </p>
                  </div>
                </div>
              ) : (
                <FestivalCategories fest={fest} onSubmitCategory={(key) => openSubmitModal(key)} />
              )}
            </section>

            {fest.result && (
              <section id="section-result">
                <FestivalResult fest={fest} compact />
              </section>
            )}

            {fest.votingStartAt && fest.showVoting !== false && (
              <section id="section-voting-result">
                <FestivalVotingResult fest={fest} compact />
              </section>
            )}

            {fest.news && fest.news.length > 0 && (
              <section id="section-news">
                <FestivalNews fest={fest} />
              </section>
            )}

            {fest.attachments && fest.attachments.length > 0 && (
              <section id="section-attachments">
                <FestivalAttachments fest={fest} />
              </section>
            )}
          </div>
        </div>

        {/* <div className="divider" /> */}

        {fest.sponsors && fest.sponsors.length > 0 && (
          <section id="section-sponsors">
            <FestivalSponsors fest={fest} />
          </section>
        )}

        {fest.accreditations && fest.accreditations.length > 0 && (
          <section id="section-accreditation">
            <FestivalAccreditation fest={fest} />
          </section>
        )}

        <section id="section-awards">
          <FestivalAwards fest={fest} />
        </section>

        {fest.prospective && Object.values(fest.prospective).some((v) => v && v.trim()) && (
          <section id="section-prospective">
            <FestivalProspective fest={fest} />
          </section>
        )}

        {/* <div className="divider" /> */}

        <section id="section-rules">
          <FestivalRules fest={fest} />
        </section>


        {fest.reviews && fest.reviews.length > 0 && (
          <>
            {/* <div className="divider" /> */}
            <section id="section-reviews">
              <FestivalReviews fest={fest} isOrganizerViewer={user?.role === "organizer"} />
            </section>
          </>
        )}

        {fest.organizers && fest.organizers.length > 0 && (
          <section id="section-organizers">
            <FestivalOrganizers fest={fest} />
          </section>
        )}

        {/* <div className="divider" /> */}

        <section id="section-contact">
          <FestivalContact fest={fest} />
        </section>

        {fest.statusUpdates && fest.statusUpdates.length > 0 && (
          <>
            {/* <div className="divider" /> */}
            <section id="section-status">
              <FestivalStatus fest={fest} />
            </section>
          </>
        )}
      </main>

      {fest.acceptDonation && <DonateFloatingButton fest={fest} />}

      <Footer />
    </div>
  );
}
