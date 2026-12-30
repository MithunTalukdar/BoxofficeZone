"use client";

import Link from "next/link";
import { creator } from "@/lib/creators";
import { projectData } from "@/lib/data";
import { MembershipBadge } from "@/components/MembershipBadge";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/creators";


function IconCheck() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function IconPin() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
    </svg>
  );
}
function IconGlobe() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
    </svg>
  );
}
function IconCalendar() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}
function IconAward() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </svg>
  );
}
function IconInvite() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
    </svg>
  );
}
function IconShare() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  );
}

interface ProfileHeroProps {
  creator: creator;
  onContactClick?: () => void;
}

export default function ProfileHero({ creator, onContactClick }: ProfileHeroProps) {
  const t = usePageDict(pageDictionaries);
  const matchedProject = projectData.find((p) => p.creatorUsername === creator.username);
  const membership = matchedProject?.membership || creator.membership || (creator.isProMember ? "Pro" : null);

  const handleShare = async () => {
    const shareData = {
      title: `${creator.name} ${t.hero.shareFallbackTitleSuffix}`,
      text: t.hero.shareFallbackText.replace("{name}", creator.name),
      url: window.location.href,
    };
    if (navigator.share) {
      await navigator.share(shareData);
    } else {
      await navigator.clipboard.writeText(window.location.href);
      alert(t.hero.profileLinkCopied);
    }
  }; return (
    <div className="relative w-full overflow-hidden" style={{ minHeight: 360 }}>
      {/* Cover image */}
      <div
        className="absolute inset-0 bg-center bg-cover scale-105 bg-gradient-to-br from-slate-800 via-indigo-950/60 to-slate-950"
        style={creator.bannerImage ? { backgroundImage: `url(${creator.bannerImage})` } : undefined}
      />
      {/* Overlays */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-900/40 via-slate-900/65 to-slate-950/98" />
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/50 via-transparent to-slate-950/50" />

      {/* Content */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-33 pb-10">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-slate-400 mb-6">
          <Link href="/" className="hover:text-white transition-colors">{t.hero.breadcrumbHome}</Link>
          <span className="text-slate-600">/</span>
          <Link href="/creators" className="hover:text-white transition-colors">{t.hero.breadcrumbCreators}</Link>
          <span className="text-slate-600">/</span>
          <span className="text-slate-300 truncate max-w-xs">{creator.name}</span>
        </nav>

        <div className="flex flex-col md:flex-row gap-8 items-start">
          {/* Logo */}
          <div className="relative shrink-0">
            <div className="w-28 h-28 md:w-45 md:h-45 rounded-lg overflow-hidden border-2 border-white/20 shadow-2xl bg-slate-800">
              {creator.profileImage ? (
                <img
                  src={creator.profileImage}
                  alt={`${creator.name} profile`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-950 via-slate-900 to-violet-950 text-white text-4xl md:text-6xl font-serif font-bold select-none">
                  {(creator.name || "C").trim().charAt(0).toUpperCase()}
                </div>
              )}
            </div>
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            {/* Badges row */}
            <div className="flex flex-wrap items-center gap-2 mb-1">
              {creator.isVerified && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500 text-white shadow-lg">
                  <IconCheck /> {t.hero.verified}
                </span>
              )}
              {membership && (
                <MembershipBadge membership={membership} size="lg" />
              )}
            </div>

            {/* Title */}
            <h1 className="font-serif tracking-tight text-3xl md:text-4xl lg:text-4xl font-bold text-white leading-tight mb-1">
              {creator.name}
            </h1>
            {creator.designation && (
              <p className="text-slate-300 text-sm font-medium tracking-wide mb-2">
                {creator.designation}
              </p>
            )}

            {/* Meta row */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-300 mb-4">
              <span className="flex items-center gap-1.5">
                <IconPin />
                {creator.city}, {creator.country}
              </span>
              {(() => {
                if (creator.showLanguagesOnBanner === false) return null;
                const langs = (creator.languages && creator.languages.length > 0
                  ? creator.languages
                  : creator.language ? [creator.language] : []
                ).slice(0, 3);
                if (langs.length === 0) return null;
                return (
                  <>
                    <span className="text-slate-600">•</span>
                    <span className="flex items-center gap-1.5">
                      <IconGlobe />
                      {langs.join(", ")}
                    </span>
                  </>
                );
              })()}
              <span className="text-slate-600">•</span>
              <span className="flex items-center gap-1.5">
                <IconCalendar />
                {t.hero.memberSince} {creator.memberSince}
              </span>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                id="invite-creator-btn"
                onClick={onContactClick}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold text-white btn-red shadow-lg transition-all duration-200"
              >
                <IconInvite /> {t.hero.contactCreator}
              </button>
              <button
                id="share-profile-btn"
                onClick={handleShare}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-300 bg-white/10 hover:bg-white/20 border border-white/15 transition-all duration-200"
                title={t.hero.shareTooltip}
              >
                <IconShare />
                <span>{t.hero.share}</span>
              </button>

              {/* Socials */}
              {/* <div className="flex items-center gap-2">
                {(creator.socialLinks ?? []).map((link) => (
                  <a
                    key={link.platform}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={link.platform}
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-300 bg-white/10 hover:bg-white/20 border border-white/15 transition-all duration-200"
                  >
                    <PlatformIcon platform={link.platform} />
                  </a>
                ))}
              </div> */}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
