"use client";

import BrandMark from "@/components/BrandMark";
import { accountEntry } from "@/lib/workspace-theme";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ThemeToggle from "./ThemeToggle";
import AuthModal from "./AuthModal";
import { useUser, type User } from "../context/UserContext";
import { useCart } from "../context/CartContext";
import OffersModal from "./OffersModal";
import CreateFirstFestivalModal, { type FirstFestivalDetails } from "./CreateFirstFestivalModal";
import { authClient } from "@/lib/auth-client";
import { BLANK_AVATAR, BLANK_LOGO } from "@/lib/avatar";
import { useOrganizerFestivalIdentity } from "@/lib/useOrganizerFestivalIdentity";
import { MembershipBadge } from "@/components/MembershipBadge";
import { useLanguage } from "@/context/LanguageContext";
import { locales } from "@/lib/i18n";
import { OPEN_AUTH_MODAL_EVENT, type OpenAuthModalDetail } from "@/lib/auth-modal-events";
import type { NavSettings } from "@/lib/nav-settings";
import { currencyForLocale } from "@/lib/display-currency";

// Shared across Navbar mounts so page navigations don't refetch or flicker.
let navSettingsCache: NavSettings | null = null;

// Navbar
// Never display a previous account's response while a role or session changes.
function useNavbarData<T>(user: User | null, endpoint: string, refresh?: string) {
  const [result, setResult] = useState<{ user: User; endpoint: string; data: T } | null>(null);
  useEffect(() => {
    if (!user) return;
    let controller: AbortController | undefined;
    const load = () => {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      fetch(endpoint, { signal, cache: "no-store" })
        .then((response) => response.ok ? response.json() : null)
        .then((json) => {
          if (!signal.aborted) setResult(json?.data ? { user, endpoint, data: json.data } : null);
        })
        .catch(() => { if (!signal.aborted) setResult(null); });
    };
    load();
    if (refresh) window.addEventListener(refresh, load);
    return () => {
      controller?.abort();
      if (refresh) window.removeEventListener(refresh, load);
    };
  }, [user, endpoint, refresh]);

  return result && result.user === user && result.endpoint === endpoint ? result.data : null;
}

export default function Navbar({ activeSection }: { activeSection?: string }) {
  const { locale, setLocale, t } = useLanguage();
  const activeLocale = locales.find((l) => l.code === locale) ?? locales[0];
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authRole, setAuthRole] = useState<"creator" | "organizer" | undefined>(undefined);
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const langToggleRef = useRef<HTMLDivElement>(null);
  const joinDropdownRef = useRef<HTMLDivElement>(null);

  // Admin-controlled: public "Projects" link visibility, and whether the
  // organizer navbar's slot shows Festivals (default) or Projects. The
  // Projects link stays hidden until the settings load so a disabled link
  // never flashes.
  const [navSettings, setNavSettings] = useState<NavSettings | null>(navSettingsCache);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/public/nav-settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (cancelled || !json?.data) return;
        navSettingsCache = json.data;
        setNavSettings(json.data);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);
  const showProjectsLink = navSettings?.showProjectsNavLink === true;
  const organizerShowsProjects = navSettings?.organizerNavProjectsSlot === "projects";

  const openAuth = (mode: "login" | "signup", role?: "creator" | "organizer") => {
    setAuthMode(mode);
    setAuthRole(role);
    setAuthOpen(true);
    setIsJoinOpen(false);
  };

  // Lets any page (e.g. Buy & Sell's "Create Your Event") open this same
  // modal pre-set to a role, without lifting auth state out of the Navbar.
  useEffect(() => {
    const onOpenAuthModal = (e: Event) => {
      const detail = (e as CustomEvent<OpenAuthModalDetail>).detail;
      if (detail) openAuth(detail.mode, detail.role);
    };
    window.addEventListener(OPEN_AUTH_MODAL_EVENT, onOpenAuthModal);
    return () => window.removeEventListener(OPEN_AUTH_MODAL_EVENT, onOpenAuthModal);
  }, []);

  // User State
  const { user, setUser } = useUser();
  const [showFirstFestivalModal, setShowFirstFestivalModal] = useState(false);
  // Resume the role selected in this tab after the provider authenticates.
  useEffect(() => {
    if (!user) return;
    const url = new URL(window.location.href);
    const role = url.searchParams.get("completeSignIn");
    if ((role !== "organizer" && role !== "creator") || sessionStorage.getItem("boz-social-role") !== role) return;
    sessionStorage.removeItem("boz-social-role");
    url.searchParams.delete("completeSignIn");
    window.history.replaceState(window.history.state, "", url);
    if (role === "organizer" && !user.hasOrganizerAccount) {
      queueMicrotask(() => setShowFirstFestivalModal(true));
      return;
    }
    void fetch("/api/v1/account/role", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    }).then((res) => window.location.replace(res.ok ? "/" + role + "-dashboard" : "/account"))
      .catch(() => window.location.replace("/account"));
  }, [user]);

  const { itemCount: cartItemCount } = useCart();
  const profile = useNavbarData<{ username?: string; profileImage?: string }>(
    user?.role === "creator" ? user : null, "/api/v1/creator/profile",
  );
  const creatorUsername = profile?.username;
  const creatorProfileImage = profile?.profileImage;
  const loggedInCreator = creatorUsername ? { username: creatorUsername } : null;

  // Prefer the creator's own uploaded profile picture (Manage Profile) over
  // the bare auth-provider avatar, so the same face shows everywhere.
  const personAvatarUrl = creatorProfileImage
    || (user?.image && !user.image.includes("default-avatar.png") ? user.image : null)
    || BLANK_AVATAR;

  // In festival (organizer) mode the account is shown as its festival: the
  // festival's name and logo, not the person's. The logo stays blank until
  // one is added in Manage Festival. Accounts with no festival of their own
  // (e.g. Team & Roles members) keep the person's name/photo.
  const isOrganizerView = user?.role === "organizer";
  const { identity: festivalIdentity, loaded: festivalIdentityLoaded } = useOrganizerFestivalIdentity(isOrganizerView);
  const showAsFestival = isOrganizerView && (!festivalIdentityLoaded || !!festivalIdentity);
  const avatarUrl = showAsFestival ? festivalIdentity?.logo || BLANK_LOGO : personAvatarUrl;
  // Empty while the festival lookup is in flight, so the person's name never
  // flashes before the festival name.
  const displayName = showAsFestival
    ? festivalIdentity?.name || (festivalIdentityLoaded ? user?.name ?? "" : "")
    : user?.name ?? "";
  const organizerFestivalSlug = festivalIdentity?.slug ?? null;

  type NavNotification = { id: string; title: string; text: string; date: string; read: boolean };
  const pathname = usePathname();
  const inboxAudience = pathname === "/organizer-dashboard" ? "organizer" : pathname === "/creator-dashboard" ? "creator" : user?.role;
  const inboxEndpoint = "/api/v1/notifications?audience=" + inboxAudience;
  const notifications = useNavbarData<NavNotification[]>(user, inboxEndpoint, "inboxUpdated") ?? [];
  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  type MembershipStatus = { membership?: "Pro" | "Premium"; daysRemaining: number | null };
  const organizerMembership = useNavbarData<MembershipStatus>(isOrganizerView ? user : null, "/api/v1/organizer/membership");

  // Same unified credit ledger the Plans & Subscription page itself reads
  // from (src/lib/server/inviteCredits.ts via /api/v1/organizer/invites) —
  // shown as a quick "N Credits left" readout next to that same menu item.
  type InviteCreditQuota = { totalRemaining: number };
  const inviteCreditQuota = useNavbarData<InviteCreditQuota>(isOrganizerView ? user : null, "/api/v1/organizer/invites");

  // The profile badge shows isAdmin's "Admin"/"Super Admin" first; failing
  // that, a Team & Roles staff member (judge, screening manager, etc.) gets
  // their own assigned role name instead. The plain organizer owner — who is
  // neither — gets no badge.
  const acting = useNavbarData<{ type: string; roleName?: string }>(user?.isAdmin ? null : user, "/api/v1/account/context");
  const teamRoleName = acting?.type === "organizer-team" ? acting.roleName : null;

  // "View Festival" in the profile dropdown opens the organizer's actual live
  // public festival page (organizerFestivalSlug, from the festival identity
  // lookup above), not an internal dashboard section.

  type WishlistPreviewItem = { id: string; title: string; subtitle: string; tag: string };
  type Favorite = {
    id: string | number; title?: string; name?: string; category?: string; country?: string;
    membership?: string; location?: string; deadline?: string; badge?: string;
  };
  const wishlistHref = isOrganizerView ? "/organizer-dashboard?section=wishlist" : "/creator-dashboard?section=wishlist";
  const wishlist = useNavbarData<{ favorites?: Favorite[] }>(user,
    isOrganizerView ? "/api/v1/organizer/wishlist" : "/api/v1/wishlist", "wishlistUpdated");
  const wishlistItems: WishlistPreviewItem[] = (wishlist?.favorites ?? []).map((favorite) => ({
    id: String(favorite.id),
    title: (isOrganizerView ? favorite.title : favorite.name) ?? "",
    subtitle: [favorite.category, isOrganizerView ? favorite.country : favorite.location].filter(Boolean).join(" • "),
    tag: (isOrganizerView ? favorite.membership : favorite.deadline || favorite.badge) ?? "",
  }));

  const markAllNotificationsRead = () => {
    fetch(inboxEndpoint, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    })
      .then((response) => { if (response.ok) window.dispatchEvent(new Event("inboxUpdated")); })
      .catch(() => {});
  };

  // Dropdown States
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isOffersOpen, setIsOffersOpen] = useState(false);
  const [isOffersModalOpen, setIsOffersModalOpen] = useState(false);
  const [isFestivalsDropdownOpen, setIsFestivalsDropdownOpen] = useState(false);
  const [isProjectsDropdownOpen, setIsProjectsDropdownOpen] = useState(false);

  // Loading States
  const [isCreatingOrganizer, setIsCreatingOrganizer] = useState(false);

  // Dropdown Refs
  const profileDropdownRef = useRef<HTMLDivElement>(null);
  const notifDropdownRef = useRef<HTMLDivElement>(null);
  const wishlistDropdownRef = useRef<HTMLDivElement>(null);
  const offersDropdownRef = useRef<HTMLDivElement>(null);
  const festivalsDropdownRef = useRef<HTMLDivElement>(null);
  const projectsDropdownRef = useRef<HTMLDivElement>(null);

  const handleLogout = async () => {
    await authClient.signOut();
    setUser(null);
    if (/^\/(organizer|creator)-dashboard(\/|$)/.test(window.location.pathname)) {
      window.location.replace("/");
    } else {
      window.location.reload();
    }
  };

  const handleRoleAction = async () => {
    if (!user) return;
    const nextRole = user.role === "creator" ? "organizer" : "creator";
    const isFirstTimeOrganizer = nextRole === "organizer" && !user.hasOrganizerAccount;

    if (isFirstTimeOrganizer) {
      setShowFirstFestivalModal(true);
      return;
    }

    try {
      const res = await fetch("/api/v1/account/role", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      if (!res.ok) throw new Error("Failed to switch account mode");
      window.location.reload();
    } catch {
      // Role switch failed silently — user stays on their current role.
    }
  };

  const handleCreateFirstFestival = async (details: FirstFestivalDetails) => {
    setIsCreatingOrganizer(true);
    try {
      const roleRes = await fetch("/api/v1/account/role", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "organizer" }),
      });
      if (!roleRes.ok) throw new Error("Failed to switch account mode");

      const festivalRes = await fetch("/api/v1/organizer/festivals/mine", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: details.name,
          location: [details.city, details.country].filter(Boolean).join(", "),
          currency: details.currency,
          contactPhone: details.phone,
        }),
      });
      if (!festivalRes.ok) throw new Error("Failed to create festival");

      window.location.href = "/organizer-dashboard";
    } catch (err) {
      // Keep the modal open — it shows the error and lets the user retry.
      setIsCreatingOrganizer(false);
      throw err;
    }
  };

  useEffect(() => {
    // ── Click-outside closes all dropdowns ─────────────────────
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        langToggleRef.current &&
        !langToggleRef.current.contains(target)
      ) {
        setIsLangOpen(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(target)) {
        setIsProfileOpen(false);
      }
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(target)) {
        setIsNotifOpen(false);
      }
      if (wishlistDropdownRef.current && !wishlistDropdownRef.current.contains(target)) {
        setIsWishlistOpen(false);
      }
      if (offersDropdownRef.current && !offersDropdownRef.current.contains(target)) {
        setIsOffersOpen(false);
      }
      if (festivalsDropdownRef.current && !festivalsDropdownRef.current.contains(target)) {
        setIsFestivalsDropdownOpen(false);
      }
      if (projectsDropdownRef.current && !projectsDropdownRef.current.contains(target)) {
        setIsProjectsDropdownOpen(false);
      }
      if (joinDropdownRef.current && !joinDropdownRef.current.contains(target)) {
        setIsJoinOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);

    // ── Sticky nav backdrop on scroll ──────────────────────────
    const nav = document.getElementById("navbar");
    const handleScroll = () => {
      if (!nav) return;
      if (window.scrollY > 8 || nav.dataset.solid === "1") {
        nav.classList.add("nav-scrolled");
      } else {
        nav.classList.remove("nav-scrolled");
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll(); // run once on mount

    // ── Mobile menu toggle ─────────────────────────────────────
    const menuBtn = document.getElementById("menu-btn");
    const mobileMenu = document.getElementById("mobile-menu");

    const handleMenuToggle = () => {
      mobileMenu?.classList.toggle("hidden");
      menuBtn?.setAttribute("aria-expanded", String(!mobileMenu?.classList.contains("hidden")));
      if (mobileMenu?.classList.contains("hidden")) {
        document.body.style.overflow = "";
      } else {
        document.body.style.overflow = "hidden";
      }
    };
    menuBtn?.addEventListener("click", handleMenuToggle);

    // ── Close mobile menu on any link click ────────────────────
    const closeMenu = () => {
      mobileMenu?.classList.add("hidden");
      menuBtn?.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
    };
    const desktopMenu = window.matchMedia("(min-width: 1280px)");
    const onResize = () => {
      if (desktopMenu.matches && !mobileMenu?.classList.contains("hidden")) closeMenu();
    };
    desktopMenu.addEventListener("change", onResize);
    const escapeMenu = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !mobileMenu?.classList.contains("hidden")) {
        closeMenu();
        menuBtn?.focus();
      }
    };
    document.addEventListener("keydown", escapeMenu);
    const handleMenuClick = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest("a, button")) closeMenu();
    };
    mobileMenu?.addEventListener("click", handleMenuClick);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleScroll);
      menuBtn?.removeEventListener("click", handleMenuToggle);
      desktopMenu.removeEventListener("change", onResize);
      document.removeEventListener("keydown", escapeMenu);
      if (!mobileMenu?.classList.contains("hidden")) closeMenu();
      mobileMenu?.removeEventListener("click", handleMenuClick);
    };
  }, []);

  // Dashboards sit on a flat white/black page, so the header gets its solid background from the start
  // instead of showing the page-level gradient through a transparent bar until the first scroll.
  // Section links on the current dashboard only change client-side state.
  const dashboardLink = (href: string) => ({
    href,
    "aria-current": href.split("?")[0] === pathname && activeSection === (href.split("?section=")[1] ?? "dashboard")
      ? "page" as const : undefined,
    prefetch: false as const,
    onNavigate(event: { preventDefault: () => void }) {
      setIsProfileOpen(false);
      setIsWishlistOpen(false);
      if (href.split("?")[0] !== pathname) return;
      event.preventDefault();
      if (href !== pathname + window.location.search) {
        window.history.pushState(null, "", href);
      }
    },
  });

  useEffect(() => {
    const nav = document.getElementById("navbar");
    if (!nav) return;
    const onDashboard = /^\/(organizer|creator)-dashboard(\/|$)/.test(pathname ?? "");
    nav.dataset.solid = onDashboard ? "1" : "0";
    if (onDashboard) nav.classList.add("nav-scrolled");
    else if (window.scrollY <= 8) nav.classList.remove("nav-scrolled");
  }, [pathname]);

  return (
    <>
      <nav
        id="navbar"
        data-home={pathname === "/" || undefined}
        className="fixed top-0 left-0 w-full z-50 pt-2 sm:pt-2.5 px-3 sm:px-6 pointer-events-none transition-all duration-500"
      >
        <div className="nav-capsule pointer-events-auto max-w-7xl mx-auto px-4 sm:px-6 rounded-full">
          <div className="flex items-center justify-between h-14 sm:h-15">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3 group shrink-0">
              <BrandMark className="h-8 w-auto drop-shadow-md group-hover:scale-105 transition-transform" />
              <span className="text-nav-contrast text-slate-900 dark:text-white font-bold text-xl tracking-tight brand-wordmark">
                BoxOffice<span className="text-gradient">Zone</span>
              </span>
              {user && pathname === "/creator-dashboard" && <span className="hub-brand-tag">Creator Hub <b>Live</b></span>}
            </Link>

            {/* Center links */}
            <div className="hidden xl:flex items-center gap-6 2xl:gap-7 text-[14px] font-medium text-slate-600 dark:text-slate-300 xl:ml-8">
              {user && user.role === "creator" ? (
                <>
                  <Link
                    {...dashboardLink("/creator-dashboard")}
                    className="text-nav-contrast nav-link hover:text-red transition-colors"
                  >
                    {t("nav.dashboard")}
                  </Link>

                  {/* FESTIVALS Dropdown */}
                  <div ref={festivalsDropdownRef} className="relative">
                    <Link
                      href="/festivals"
                      aria-current={pathname.startsWith("/festivals") ? "page" : undefined}
                      className="text-nav-contrast nav-link hover:text-red transition-colors flex items-center gap-1 cursor-pointer font-medium"
                    >
                      {t("nav.festivals")}
                    </Link>
                  </div>

                  {/* MY PROJECTS Dropdown */}
                  <div ref={projectsDropdownRef} className="relative">
                    <Link
                      {...dashboardLink("/creator-dashboard?section=my-projects")}
                      className="text-nav-contrast nav-link hover:text-red transition-colors flex items-center gap-1 cursor-pointer font-medium"
                    >
                      {t("nav.myProjects")}
                    </Link>
                  </div>

                  {/* OFFERS Section */}
                  <div ref={offersDropdownRef} className="relative">
                    <button
                      onClick={() => setIsOffersModalOpen(true)}
                      className="text-nav-contrast nav-link hover:text-red transition-colors flex items-center gap-1 cursor-pointer font-medium"
                    >
                      {t("nav.offers")}
                      <span className="bg-red text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded-full animate-pulse">{t("nav.offersNew")}</span>
                    </button>
                  </div>
                  {!accountEntry.test(pathname) && (
                    <button className="nav-link hub-assistant" onClick={() => window.dispatchEvent(new Event("open-festival-chat"))}>AI Assistant</button>
                  )}
                </>
              ) : user && user.role === "organizer" ? (
                <>
                  <Link {...dashboardLink("/organizer-dashboard")} className="text-nav-contrast nav-link hover:text-red transition-colors">{t("nav.dashboard")}</Link>
                  {organizerShowsProjects ? (
                    showProjectsLink && <Link href="/projects" aria-current={pathname === "/projects" ? "page" : undefined} className="text-nav-contrast nav-link hover:text-red transition-colors">{t("nav.projects")}</Link>
                  ) : (
                    <Link href="/festivals" aria-current={pathname === "/festivals" ? "page" : undefined} className="text-nav-contrast nav-link hover:text-red transition-colors">{t("nav.festivals")}</Link>
                  )}
                  <Link {...dashboardLink("/organizer-dashboard?section=my-festivals")} className="text-nav-contrast nav-link hover:text-red transition-colors">{t("nav.myFestival")}</Link>
                  <Link {...dashboardLink("/organizer-dashboard?section=submissions")} className="text-nav-contrast nav-link hover:text-red transition-colors">{t("nav.mySubmissions")}</Link>
                  <Link {...dashboardLink("/organizer-dashboard?section=my-tickets")} className="text-nav-contrast nav-link hover:text-red transition-colors">{t("nav.myTickets")}</Link>
                </>
              ) : (
                <>
                  <Link
                    href="/how-it-works"
                    aria-current={pathname === "/how-it-works" ? "page" : undefined}
                    className="text-nav-contrast nav-link hover:text-red transition-colors"
                  >
                    {t("nav.howItWorks")}
                  </Link>
                  <Link
                    href="/festivals"
                    aria-current={pathname === "/festivals" ? "page" : undefined}
                    className="text-nav-contrast nav-link hover:text-red transition-colors"
                  >
                    {t("nav.festivals")}
                  </Link>
                  {showProjectsLink && (
                    <Link
                      href="/projects"
                      aria-current={pathname === "/projects" ? "page" : undefined}
                      className="text-nav-contrast nav-link hover:text-red transition-colors"
                    >
                      {t("nav.projects")}
                    </Link>
                  )}
                  <Link
                    href="/tickets"
                    aria-current={pathname === "/tickets" ? "page" : undefined}
                    className="text-nav-contrast nav-link hover:text-red transition-colors"
                  >
                    {t("nav.tickets")}
                  </Link>
                  <Link
                    href="/projects/upload"
                    aria-current={pathname === "/projects/upload" ? "page" : undefined}
                    className="text-nav-contrast nav-link hover:text-red transition-colors flex items-center gap-2"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M12 4v16m8-8H4"
                      ></path>
                    </svg>
                    {t("nav.addProject")}
                  </Link>
                </>
              )}
            </div>

            {/* Right Side */}
            <div className="flex items-center gap-4 sm:gap-6">
              <div className="hidden xl:flex items-center gap-6">
                {user ? (
                  <>
                    {/* Logged In Utilities Container */}
                    <div className="flex items-center gap-5">
                      {!accountEntry.test(pathname) && <ThemeToggle />}
                      {/* LANGUAGE Option */}
                      <div ref={langToggleRef} className="relative">
                        <button
                          onClick={() => setIsLangOpen(!isLangOpen)}
                          className="text-nav-contrast flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-.778.099-1.533.284-2.253" />
                          </svg>
                          <span className="text-xs font-bold">{activeLocale.code.split("-")[0].toUpperCase()}</span>
                          <svg className="w-3 h-3 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                        {isLangOpen && (
                          <div className="absolute top-full right-0 mt-1.5 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl p-1 z-50 flex flex-col gap-0.5 max-h-60 overflow-y-auto">
                            {locales.map((lang) => (
                              <button
                                key={lang.code}
                                onClick={() => { setLocale(lang.code); setIsLangOpen(false); }}
                                className={`w-full flex items-center justify-between gap-2 text-left px-2.5 py-1.5 text-xs rounded-md font-semibold transition-colors ${lang.code === locale ? "bg-red/10 text-red" : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
                              >
                                <span>{lang.native}</span>
                                <span className="text-[10px] font-bold opacity-60">{currencyForLocale(lang.code)}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>


                      {/* WISHLIST Submissions */}
                      <div ref={wishlistDropdownRef} className="relative">
                        <button
                          onClick={() => setIsWishlistOpen(!isWishlistOpen)}
                          className="relative p-2 text-slate-600 dark:text-slate-300 hover:text-red hover:bg-slate-100 dark:hover:bg-slate-800/80 rounded-lg transition-colors cursor-pointer"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                          </svg>
                          {wishlistItems.length > 0 && (
                            <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-red text-white text-[9px] font-black rounded-full flex items-center justify-center shadow">
                              {wishlistItems.length}
                            </span>
                          )}
                        </button>
                        {isWishlistOpen && (
                          <div className="absolute top-full right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-2xl p-4 z-50 animate-fadeIn text-left">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 border-b border-slate-100 dark:border-slate-800/60 pb-2">{t("nav.wishlist")} ({wishlistItems.length})</h4>
                            <div className="space-y-3 mb-4">
                              {wishlistItems.length === 0 ? (
                                <p className="text-xs text-slate-400 text-center py-3">{t("nav.nothingSaved")}</p>
                              ) : (
                                wishlistItems.slice(0, 5).map((item) => (
                                  <div key={item.id} className="flex justify-between items-start gap-2">
                                    <div className="min-w-0">
                                      <span className="text-xs font-bold text-slate-950 dark:text-white block truncate">{item.title}</span>
                                      {item.subtitle && <span className="text-[10px] text-slate-500">{item.subtitle}</span>}
                                    </div>
                                    {item.tag && <span className="text-[10px] font-bold text-slate-400 uppercase shrink-0">{item.tag}</span>}
                                  </div>
                                ))
                              )}
                            </div>
                            <Link {...dashboardLink(wishlistHref)} className="w-full btn-red py-2.5 rounded-lg text-xs font-bold text-center block">
                              {t("nav.viewAll")}
                            </Link>
                          </div>
                        )}
                      </div>

                      {/* SUBMISSION CART */}
                      {user.role === "creator" && cartItemCount > 0 && (
                        <Link prefetch={false}
                          href="/cart"
                          className="relative p-2 text-slate-600 dark:text-slate-300 hover:text-red hover:bg-slate-100 dark:hover:bg-slate-800/80 rounded-lg transition-colors cursor-pointer"
                          title={t("nav.submissionCart")}
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
                          </svg>
                          <span className="absolute top-0.5 right-0.5 w-4 h-4 bg-red text-white text-[9px] font-black rounded-full flex items-center justify-center shadow">
                            {cartItemCount}
                          </span>
                        </Link>
                      )}

                      {/* NOTIFICATION ICON */}
                      <div ref={notifDropdownRef} className="relative">
                        <button
                          onClick={() => setIsNotifOpen(!isNotifOpen)}
                          className="relative p-2 text-slate-600 dark:text-slate-300 hover:text-red hover:bg-slate-100 dark:hover:bg-slate-800/80 rounded-lg transition-colors cursor-pointer"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                          </svg>
                          {unreadNotifCount > 0 && (
                            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red rounded-full shadow"></span>
                          )}
                        </button>
                        {isNotifOpen && (
                          <div className="absolute top-full right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-2xl p-4 z-50 animate-fadeIn text-left font-normal">
                            <div className="flex justify-between items-center mb-3 border-b border-slate-100 dark:border-slate-800/60 pb-2 font-bold">
                              <span className="text-xs text-slate-400 uppercase tracking-wider">{t("nav.recentNotifications")}</span>
                              {unreadNotifCount > 0 && (
                                <button onClick={markAllNotificationsRead} className="text-[10px] text-red font-semibold hover:underline">{t("nav.markRead")}</button>
                              )}
                            </div>
                            {notifications.length === 0 ? (
                              <p className="text-xs text-slate-400 text-center py-4">{t("nav.noNotifications")}</p>
                            ) : (
                              <div className="space-y-2 max-h-80 overflow-y-auto">
                                {notifications.slice(0, 5).map((n) => (
                                  <div key={n.id} className={`flex gap-2.5 p-2.5 bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800/80 rounded-lg transition-colors duration-200 ${!n.read ? "border-l-2 border-red" : ""}`}>
                                    <svg className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                                    </svg>
                                    <div>
                                      <p className="text-xs text-slate-800 dark:text-slate-200 leading-snug"><strong>{n.title}</strong> {n.text}</p>
                                      <span className="text-[9px] text-slate-400 block mt-0.5">{n.date}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* PROFILE IMAGE Menu */}
                      <div ref={profileDropdownRef} className="relative">
                        <button
                          onClick={() => setIsProfileOpen(!isProfileOpen)}
                          className="hub-user flex items-center gap-2.5 p-1 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <img
                            src={avatarUrl}
                            alt={displayName}
                            className={`w-8 h-8 rounded-full shadow-sm border border-slate-250 dark:border-slate-600 shrink-0 ${showAsFestival ? "object-contain bg-white" : "object-cover"}`}
                          />
                          <span title={displayName} className="text-xs font-bold text-slate-800 dark:text-slate-200 pr-2.5 hidden sm:block max-w-[160px] truncate">
                            {displayName}
                          </span>
                        </button>
                        {isProfileOpen && (
                          <div className="relative">
                            <div className="absolute top-full right-0 mt-2 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-2xl p-3 z-50 animate-fadeIn text-left font-normal">
                              {/* Automatic account registration visual overlay */}
                              {isCreatingOrganizer && (
                                <div className="absolute inset-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm rounded-lg flex flex-col items-center justify-center z-50 animate-fadeIn">
                                  <svg className="animate-spin h-6 w-6 text-red mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                  </svg>
                                  <span className="text-[10px] font-bold text-slate-800 dark:text-slate-200">{t("nav.registeringOrganizer")}</span>
                                </div>
                              )}

                              {/* Profile Header */}
                              <div className="pb-3 border-b border-slate-100 dark:border-slate-800/60 mb-2.5">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                  {user.role === "creator" ? t("nav.creatorProfile") : t("nav.organizerProfile")}
                                </span>
                                <div className="flex items-center gap-1.5 flex-wrap mt-0.5 min-w-0">
                                  <span title={displayName} className="text-sm font-extrabold text-slate-950 dark:text-white truncate max-w-full">{displayName}</span>
                                  {(user?.isAdmin || teamRoleName) && (
                                    <span className="inline-flex items-center text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-primary/10 text-accent dark:text-blue-400 border border-primary/20">
                                      {user?.isAdmin ? (user.isSuperAdmin ? "Super Admin" : "Admin") : teamRoleName}
                                    </span>
                                  )}
                                </div>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">{user.email}</span>
                                {user.role === "organizer" && (organizerMembership || (inviteCreditQuota && inviteCreditQuota.totalRemaining > 0)) && (
                                  <div className="flex items-center gap-1.5 flex-wrap mt-2">
                                    {organizerMembership?.daysRemaining !== null && organizerMembership?.daysRemaining !== undefined && (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-accent dark:text-blue-400">
                                        <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                        {organizerMembership.daysRemaining} {organizerMembership.daysRemaining === 1 ? "day" : "days"} left
                                      </span>
                                    )}
                                    {inviteCreditQuota && inviteCreditQuota.totalRemaining > 0 && (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#1cac78]/10 text-[#1cac78]">
                                        {inviteCreditQuota.totalRemaining} Credits left
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Dropdown Menu Items */}
                              <div className="space-y-1">
                                {user?.isAdmin && (
                                  <Link prefetch={false} href="/admin" className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-accent hover:bg-primary/8 rounded-lg transition-colors">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                                    {t("nav.adminConsole")}
                                  </Link>
                                )}
                                {user && user.role === "organizer" ? (
                                  <>
                                    <Link prefetch={false}
                                      href={organizerFestivalSlug ? `/festivals/${organizerFestivalSlug}` : "/organizer-dashboard?section=manage-festivals"}
                                      {...(organizerFestivalSlug ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                    >
                                      <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                                      {t("nav.viewFestival")}
                                    </Link>
                                    <Link {...dashboardLink("/organizer-dashboard?section=my-tickets")} className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors">
                                      <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" /></svg>
                                      {t("nav.viewTickets")}
                                    </Link>
                                    <Link {...dashboardLink("/organizer-dashboard?section=manage-festivals")} className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors">
                                      <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                                      {t("nav.manageFestival")}
                                    </Link>
                                    <Link {...dashboardLink("/organizer-dashboard?section=manage-tickets")} className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors">
                                      <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" /></svg>
                                      {t("nav.manageTickets")}
                                    </Link>
                                    <Link {...dashboardLink("/organizer-dashboard?section=manage-judges")} className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors">
                                      <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                      {t("nav.manageJudges")}
                                    </Link>
                                    <Link {...dashboardLink("/organizer-dashboard?section=upgrade")} className="flex items-center justify-between gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors">
                                      <span className="flex items-center gap-2.5">
                                        <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /></svg>
                                        {t("nav.plansSubscription")}
                                      </span>
                                      {organizerMembership && (
                                        <MembershipBadge membership={organizerMembership.membership ?? "Free"} size="sm" className="shrink-0" />
                                      )}
                                    </Link>
                                    <Link {...dashboardLink("/organizer-dashboard?section=support")} className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors">
                                      <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                                      {t("nav.support")}
                                    </Link>
                                  </>
                                ) : (
                                  <>
                                    <Link prefetch={false}
                                      href={user && loggedInCreator ? `/creators/${loggedInCreator.username}` : "/creator-dashboard?section=edit-profile"}
                                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                    >
                                      <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                                      {t("nav.viewProfile")}
                                    </Link>
                                    <Link {...dashboardLink("/creator-dashboard?section=edit-profile")} className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors">
                                      <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                                      {t("nav.manageProfile")}
                                    </Link>
                                    <Link {...dashboardLink("/creator-dashboard?section=create-project")} className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors">
                                      <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                                      {t("nav.manageProject")}
                                    </Link>
                                    <Link {...dashboardLink("/creator-dashboard?section=upgrade")} className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors">
                                      <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /></svg>
                                      {t("nav.plansSubscription")}
                                    </Link>
                                    <Link {...dashboardLink("/creator-dashboard?section=support")} className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors">
                                      <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                                      {t("nav.support")}
                                    </Link>
                                  </>
                                )}

                                {user?.hasJudgeAccess && (
                                  <Link prefetch={false} href="/judge-dashboard" className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors">
                                    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                                    {t("nav.judgeDashboard")}
                                  </Link>
                                )}

                                {/* Switch view role */}
                                <button
                                  onClick={handleRoleAction}
                                  className="flex items-center justify-between w-full px-3 py-2 text-xs font-bold text-accent dark:text-blue-400 hover:bg-primary/5 rounded-lg transition-colors text-left"
                                >
                                  <div className="flex items-center gap-2.5">
                                    <svg className="w-4 h-4 text-accent dark:text-blue-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 00-3.7-3.7 48.656 48.656 0 00-7.324 0 4.006 4.006 0 00-3.7 3.7c-.017.22-.032.441-.046.662M19.5 12l3-3m-3 3l-3-3m-12 3c0 1.232.046 2.453.138 3.662a4.006 4.006 0 003.7 3.7 48.656 48.656 0 007.324 0 4.006 4.006 0 003.7-3.7c.017-.22.032-.441.046-.662M4.5 12l3 3m-3-3l-3 3" />
                                    </svg>
                                    <span>{user.role === "creator" && !user.hasOrganizerAccount ? t("nav.beOrganizer") : t("nav.switchAccount")}</span>
                                  </div>
                                  <span className="bg-primary/10 text-[9px] px-1.5 py-0.5 rounded font-black uppercase">{t("nav.role")}</span>
                                </button>

                                <div className="border-t border-slate-100 dark:border-slate-800/60 my-2"></div>

                                {/* Color Mode Toggle */}
                                <div className="flex items-center justify-between px-3 py-2">
                                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{t("nav.colorMode")}</span>
                                  <ThemeToggle />
                                </div>

                                <div className="border-t border-slate-100 dark:border-slate-800/60 my-2"></div>

                                {/* Logout */}
                                <button
                                  onClick={handleLogout}
                                  className="flex items-center gap-2.5 w-full px-3 py-2 text-xs font-extrabold text-red hover:bg-red/5 rounded-lg transition-colors text-left"
                                >
                                  <svg className="w-4 h-4 text-red" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                  </svg>
                                  {t("nav.logout")}
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Utilities (Theme & Lang) */}
                    <div className="border-nav-contrast flex items-center gap-3 pr-5 border-r border-slate-200 dark:border-slate-800">
                      <Link
                        href="/festivals"
                        aria-label={t("nav.festivals")}
                        className="text-nav-contrast flex items-center justify-center w-8.5 h-8.5 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                      </Link>
                      <div className="text-nav-contrast flex items-center">
                        <ThemeToggle />
                      </div>

                      <div
                        ref={langToggleRef}
                        className="relative cursor-pointer z-50"
                      >
                        <button
                          type="button"
                          onClick={() => setIsLangOpen((prev) => !prev)}
                          aria-expanded={isLangOpen}
                          className="text-nav-contrast flex items-center gap-1.5 rounded-full px-2 text-[14px] font-medium text-slate-600 dark:text-slate-300 hover:text-red transition duration-200 ease-out transform hover: hover:bg-slate-100 dark:hover:bg-slate-900 py-2"
                        >
                          {activeLocale.code.split("-")[0].toUpperCase()}{" "}
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M19 9l-7 7-7-7"
                            ></path>
                          </svg>
                        </button>
                        <div
                          className={`absolute top-full right-0 pt-1 w-55 transition-all duration-200 ${isLangOpen ? "opacity-100 visible" : "opacity-0 invisible"}`}
                        >
                          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl p-1.5 flex flex-col gap-0.5 max-h-60 overflow-y-auto">
                            {locales.map((lang) => (
                              <button
                                key={lang.code}
                                onClick={() => { setLocale(lang.code); setIsLangOpen(false); }}
                                className={`w-full flex items-center justify-between gap-2 text-left px-3 py-2 text-sm rounded-lg font-medium transition-colors ${lang.code === locale ? "bg-red/10 text-red" : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80"}`}
                              >
                                <span>{lang.native}</span>
                                <span className="text-[10px] font-bold opacity-60">{currencyForLocale(lang.code)}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Auth & CTA */}
                    <div className="flex items-center gap-5">
                      <button
                        onClick={() => openAuth("login")}
                        className="text-nav-contrast text-[14px] font-medium text-slate-600 dark:text-slate-300 hover:text-red hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors cursor-pointer px-3 py-1.5 rounded-lg"
                      >
                        {t("nav.signIn")}
                      </button>

                      <div ref={joinDropdownRef} className="relative">
                        <button
                          onClick={() => setIsJoinOpen((prev) => !prev)}
                          aria-expanded={isJoinOpen}
                          className="btn-red px-5 py-2.5 text-[14px] font-semibold flex items-center gap-2 rounded-full shadow-lg shadow-red/20 hover:shadow-red/40 transition-all"
                        >
                          {t("nav.join")}
                          <svg className={`w-4 h-4 transition-transform ${isJoinOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                        <div className={`absolute top-full right-0 pt-2 w-64 transition-all duration-200 ${isJoinOpen ? "opacity-100 visible" : "opacity-0 invisible"}`}>
                          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl p-1.5 flex flex-col gap-0.5">
                            <button
                              onClick={() => openAuth("signup", "creator")}
                              className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
                            >
                              <span className="block font-semibold text-sm text-slate-900 dark:text-white">{t("nav.submitWork")}</span>
                              <span className="block text-xs text-slate-500 dark:text-slate-400">{t("nav.submitWorkDesc")}</span>
                            </button>
                            <button
                              onClick={() => openAuth("signup", "organizer")}
                              className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors"
                            >
                              <span className="block font-semibold text-sm text-slate-900 dark:text-white">{t("nav.manageFestivals")}</span>
                              <span className="block text-xs text-slate-500 dark:text-slate-400">{t("nav.manageFestivalsDesc")}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Mobile toggle */}
              <div className="flex items-center gap-4 xl:hidden">
                <div className="text-nav-contrast flex items-center">
                  <ThemeToggle />
                </div>
                <button
                  id="menu-btn"
                  aria-expanded="false"
                  aria-controls="mobile-menu"
                  className="flex flex-col gap-1.5 p-2"
                  aria-label="Menu"
                >
                  <span className="bg-nav-contrast w-6 h-0.5 bg-slate-900 dark:bg-slate-100 transition-all"></span>
                  <span className="bg-nav-contrast w-6 h-0.5 bg-slate-900 dark:bg-slate-100 transition-all"></span>
                  <span className="w-4 h-0.5 bg-red transition-all"></span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        <div
          id="mobile-menu"
          className="hidden xl:hidden pointer-events-auto mx-auto max-w-7xl mt-2 rounded-2xl border border-slate-200/80 dark:border-violet-400/20 bg-white/95 dark:bg-[#0d1022]/95 backdrop-blur-2xl shadow-2xl max-h-[calc(100vh-88px)] overflow-y-auto"
        >
          <div className="px-6 py-6 flex flex-col gap-4 text-[15px] font-medium text-slate-600 dark:text-slate-300">
            {user ? (
              <>
                {/* Mobile User Header */}
                <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <img src={avatarUrl} className={`w-10 h-10 rounded-full shadow border border-slate-200 dark:border-slate-700 shrink-0 ${showAsFestival ? "object-contain bg-white" : "object-cover"}`} alt="" />
                    <div className="min-w-0">
                      <span title={displayName} className="block font-bold text-slate-900 dark:text-white truncate">{displayName}</span>
                      <span className="inline-flex mt-1 text-[9px] font-black uppercase bg-primary/15 text-accent dark:text-blue-400 px-1.5 py-0.5 rounded">
                        {user.role === "creator" ? t("nav.submitterView") : t("nav.organizerView")}
                      </span>
                      {user.role === "organizer" && organizerMembership && (
                        <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                          <MembershipBadge membership={organizerMembership.membership ?? "Free"} size="sm" />
                          {organizerMembership.daysRemaining !== null && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-accent dark:text-blue-400">
                              <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                              {organizerMembership.daysRemaining} {organizerMembership.daysRemaining === 1 ? "day" : "days"} left
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {user.role === "creator" ? (
                  <>
                    <Link {...dashboardLink("/creator-dashboard")} className="hover:text-red transition-colors py-1">{t("nav.dashboard")}</Link>
                    <Link prefetch={false} href={loggedInCreator ? `/creators/${loggedInCreator.username}` : "/creator-dashboard?section=edit-profile"} className="hover:text-red transition-colors py-1">{t("nav.viewProfile")}</Link>
                    <Link {...dashboardLink("/creator-dashboard?section=edit-profile")} className="hover:text-red transition-colors py-1">{t("nav.manageProfile")}</Link>
                    <Link href="/festivals" className="hover:text-red transition-colors py-1">{t("nav.browseFestivals")}</Link>
                    <Link {...dashboardLink("/creator-dashboard?section=my-projects")} className="hover:text-red transition-colors py-1">{t("nav.myProjects")}</Link>
                    <button
                      onClick={() => setIsOffersModalOpen(true)}
                      className="w-full text-left hover:text-red transition-colors py-1 flex items-center justify-between cursor-pointer font-medium"
                    >
                      <span>{t("nav.offersCoupons")}</span>
                      <span className="bg-red text-white text-[9px] px-1.5 py-0.5 rounded font-black">{t("nav.offersNew")}</span>
                    </button>
                    <Link {...dashboardLink(wishlistHref)} className="hover:text-red transition-colors py-1 flex items-center justify-between">
                      <span>{t("nav.wishlist")}</span>
                      <span className="bg-red/10 text-red text-[10px] px-1.5 py-0.5 rounded font-black">{wishlistItems.length} {t("nav.items")}</span>
                    </Link>
                  </>
                ) : (
                  <>
                    <Link {...dashboardLink("/organizer-dashboard")} className="hover:text-red transition-colors py-1">{t("nav.dashboard")}</Link>
                    {organizerShowsProjects ? (
                      showProjectsLink && <Link href="/projects" className="hover:text-red transition-colors py-1">{t("nav.projects")}</Link>
                    ) : (
                      <Link href="/festivals" className="hover:text-red transition-colors py-1">{t("nav.festivals")}</Link>
                    )}
                    <Link {...dashboardLink("/organizer-dashboard?section=my-festivals")} className="hover:text-red transition-colors py-1">{t("nav.myFestival")}</Link>
                    <Link {...dashboardLink("/organizer-dashboard?section=submissions")} className="hover:text-red transition-colors py-1">{t("nav.mySubmissions")}</Link>
                    <Link {...dashboardLink("/organizer-dashboard?section=my-tickets")} className="hover:text-red transition-colors py-1">{t("nav.myTickets")}</Link>
                    <Link {...dashboardLink(wishlistHref)} className="hover:text-red transition-colors py-1 flex items-center justify-between">
                      <span>{t("nav.wishlist")}</span>
                      <span className="bg-red/10 text-red text-[10px] px-1.5 py-0.5 rounded font-black">{wishlistItems.length} {t("nav.items")}</span>
                    </Link>
                  </>
                )}

                {user.hasJudgeAccess && (
                  <Link prefetch={false} href="/judge-dashboard" className="hover:text-red transition-colors py-1">{t("nav.judgeDashboard")}</Link>
                )}

                <div className="border-t border-slate-200 dark:border-slate-800 my-2"></div>

                <button
                  onClick={handleRoleAction}
                  className="block w-full text-left py-1 text-accent hover:underline"
                >
                  {user.role === "creator" && !user.hasOrganizerAccount ? t("nav.beOrganizer") : t("nav.switchAccount")}
                </button>

                <button
                  onClick={handleLogout}
                  className="block w-full text-left py-1 text-red hover:underline font-bold"
                >
                  {t("nav.logout")}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/how-it-works"
                  className="hover:text-red transition-colors py-1"
                >
                  {t("nav.howItWorks")}
                </Link>
                <Link
                  href="/festivals"
                  className="hover:text-red transition-colors py-1"
                >
                  {t("nav.festivals")}
                </Link>
                {showProjectsLink && (
                  <Link
                    href="/projects"
                    className="hover:text-red transition-colors py-1"
                  >
                    {t("nav.projects")}
                  </Link>
                )}
                <Link
                  href="/tickets"
                  className="hover:text-red transition-colors py-1"
                >
                  {t("nav.buyTickets")}
                </Link>
                <Link
                  href="/projects/upload"
                  className="hover:text-red transition-colors py-1 flex items-center gap-2"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 4v16m8-8H4"
                    ></path>
                  </svg>
                  {t("nav.addProject")}
                </Link>

                <div className="border-t border-slate-200 dark:border-slate-800 my-2"></div>

                <div className="flex items-center justify-between py-1">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {t("nav.language")}
                  </span>
                  <select
                    value={locale}
                    onChange={(e) => setLocale(e.target.value)}
                    className="bg-transparent border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-sm outline-none focus:border-red dark:bg-slate-900 font-medium"
                  >
                    {locales.map((lang) => (
                      <option key={lang.code} value={lang.code}>{lang.native} ({currencyForLocale(lang.code)})</option>
                    ))}
                  </select>
                </div>

                <div className="border-t border-slate-200 dark:border-slate-800 my-2"></div>

                <div className="flex flex-col gap-3">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {t("nav.joinHeading")}
                  </span>
                  <button
                    onClick={() => openAuth("signup", "creator")}
                    className="block w-full text-left p-3 bg-white dark:bg-slate-800/50 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors border border-slate-100 dark:border-slate-800"
                  >
                    <span className="block font-semibold text-slate-900 dark:text-white mb-0.5">
                      {t("nav.submitWork")}
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">
                      {t("nav.submitWorkDesc")}
                    </span>
                  </button>
                  <button
                    onClick={() => openAuth("signup", "organizer")}
                    className="block w-full text-left p-3 bg-white dark:bg-slate-800/50 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors border border-slate-100 dark:border-slate-800"
                  >
                    <span className="block font-semibold text-slate-900 dark:text-white mb-0.5">
                      {t("nav.manageFestivals")}
                    </span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">
                      {t("nav.manageFestivalsDesc")}
                    </span>
                  </button>
                </div>

                <div className="pt-4">
                  <button
                    onClick={() => openAuth("login")}
                    className="btn-ghost w-full px-4 py-3 text-[14px] text-center font-semibold rounded-lg border border-slate-200 dark:border-slate-700"
                  >
                    {t("nav.signIn")}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </nav>
      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        initialMode={authMode}
        initialRole={authRole}
        onRequireOrganizerSetup={() => setShowFirstFestivalModal(true)}
      />
      {isOffersModalOpen && (
        <OffersModal
          key={user?.role ?? "guest"}
          isOpen
          audience={isOrganizerView ? "organizer" : user ? "creator" : "guest"}
          onClose={() => setIsOffersModalOpen(false)}
        />
      )}
      <CreateFirstFestivalModal
        isOpen={showFirstFestivalModal}
        onClose={() => setShowFirstFestivalModal(false)}
        onSubmit={handleCreateFirstFestival}
        submitting={isCreatingOrganizer}
      />
    </>
  );
}
