"use client";

import BrandMark from "@/components/BrandMark";
import { useMobileSidebar } from "@/hooks/useMobileSidebar";
import { lazy, Suspense, useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { SkeletonList } from "./components/Skeleton";
import { WorkspaceAccessLoader } from "@/components/dashboard/WorkspaceAccessLoader";
import { useUser } from "@/context/UserContext";
import { AdminNavSection } from "./components/types";
import ADMIN_NAV_GROUPS, { ADMIN_NAV_ITEMS_FLAT } from "./components/navConfig";
import AdminDashboardPanel from "./components/AdminDashboardPanel";
import AdminDeadlineWaiversPanel, { DEADLINE_WAIVERS_UPDATED_EVENT } from "./components/AdminDeadlineWaiversPanel";
import AdminCommandPalette from "./components/AdminCommandPalette";
import { SUPPORT_TICKETS_UPDATED_EVENT } from "@/lib/support-tickets-client";
import { VERIFICATIONS_UPDATED_EVENT } from "./components/AdminVerificationsPanel";
import { URL_REQUESTS_UPDATED_EVENT } from "./components/AdminUrlChangeRequestsPanel";

const AdminAnalyticsPanel = lazy(() => import("./components/AdminAnalyticsPanel"));
const AdminUsersPanel = lazy(() => import("./components/AdminUsersPanel"));
const AdminCreatorsPanel = lazy(() => import("./components/AdminCreatorsPanel"));
const AdminVerificationsPanel = lazy(() => import("./components/AdminVerificationsPanel"));
const AdminUrlChangeRequestsPanel = lazy(() => import("./components/AdminUrlChangeRequestsPanel"));
const AdminFeaturedContentPanel = lazy(() => import("./components/AdminFeaturedContentPanel"));
const AdminHomeManagementPanel = lazy(() => import("./components/AdminHomeManagementPanel"));
const AdminCategoryPagesPanel = lazy(() => import("./components/AdminCategoryPagesPanel"));
const AdminNewsPanel = lazy(() => import("./components/AdminNewsPanel"));
const AdminAccreditationTypesPanel = lazy(() => import("./components/AdminAccreditationTypesPanel"));
const AdminMembershipBadgesPanel = lazy(() => import("./components/AdminMembershipBadgesPanel"));
const AdminEventTaxonomyPanel = lazy(() => import("./components/AdminEventTaxonomyPanel"));
const AdminProjectTaxonomyPanel = lazy(() => import("./components/AdminProjectTaxonomyPanel"));
const AdminFestivalsPanel = lazy(() => import("./components/AdminFestivalsPanel"));
const AdminWorkshopsPanel = lazy(() => import("./components/AdminWorkshopsPanel"));
const AdminSponsorshipsPanel = lazy(() => import("./components/AdminSponsorshipsPanel"));
const AdminTransactionsPanel = lazy(() => import("./components/AdminTransactionsPanel"));
const AdminPayoutsPanel = lazy(() => import("./components/AdminPayoutsPanel"));
const AdminCreatorPayoutsPanel = lazy(() => import("./components/AdminCreatorPayoutsPanel"));
const AdminTicketsPanel = lazy(() => import("./components/AdminTicketsPanel"));
const AdminSubmissionsPanel = lazy(() => import("./components/AdminSubmissionsPanel"));
const AdminDonationsPanel = lazy(() => import("./components/AdminDonationsPanel"));
const AdminReviewsPanel = lazy(() => import("./components/AdminReviewsPanel"));
const AdminVideoStoragePanel = lazy(() => import("./components/AdminVideoStoragePanel"));
const AdminReviewCriteriaPanel = lazy(() => import("./components/AdminReviewCriteriaPanel"));
const AdminDesignServicesPanel = lazy(() => import("./components/AdminDesignServicesPanel"));
const AdminDesignCatalogPanel = lazy(() => import("./components/AdminDesignCatalogPanel"));
const AdminMarketingCatalogPanel = lazy(() => import("./components/AdminMarketingCatalogPanel"));
const AdminMarketingRequestsPanel = lazy(() => import("./components/AdminMarketingRequestsPanel"));
const AdminMembershipsPanel = lazy(() => import("./components/AdminMembershipsPanel"));
const AdminMembershipCouponsPanel = lazy(() => import("./components/AdminMembershipCouponsPanel"));
const AdminAutoMembershipPanel = lazy(() => import("./components/AdminAutoMembershipPanel"));
const AdminGiftMembershipPanel = lazy(() => import("./components/AdminGiftMembershipPanel"));
const AdminPricingPanel = lazy(() => import("./components/AdminPricingPanel"));
const AdminTicketFeesPanel = lazy(() => import("./components/AdminTicketFeesPanel"));
const AdminSubmissionFeesPanel = lazy(() => import("./components/AdminSubmissionFeesPanel"));
const AdminPaymentProcessingPanel = lazy(() => import("./components/AdminPaymentProcessingPanel"));
const AdminProtectionFeePanel = lazy(() => import("./components/AdminProtectionFeePanel"));
const AdminCartSuggestionsPanel = lazy(() => import("./components/AdminCartSuggestionsPanel"));
const AdminRefundsPanel = lazy(() => import("./components/AdminRefundsPanel"));
const AdminPlanComparisonPanel = lazy(() => import("./components/AdminPlanComparisonPanel"));
const AdminInviteCreditsPanel = lazy(() => import("./components/AdminInviteCreditsPanel"));
const AdminInviteCreditPurchasesPanel = lazy(() => import("./components/AdminInviteCreditPurchasesPanel"));
const AdminWalletPanel = lazy(() => import("./components/AdminWalletPanel"));
const AdminTestimonialsPanel = lazy(() => import("./components/AdminTestimonialsPanel"));
const AdminPartnersPanel = lazy(() => import("./components/AdminPartnersPanel"));
const AdminBrandLogosPanel = lazy(() => import("./components/AdminBrandLogosPanel"));
const AdminSocialMediaPanel = lazy(() => import("./components/AdminSocialMediaPanel"));
const AdminAlertsPanel = lazy(() => import("./components/AdminAlertsPanel"));
const AdminDirectAlertPanel = lazy(() => import("./components/AdminDirectAlertPanel"));
const AdminFeedbackPanel = lazy(() => import("./components/AdminFeedbackPanel"));
const AdminSupportPanel = lazy(() => import("./components/AdminSupportPanel"));
const AdminChatbotPanel = lazy(() => import("./components/AdminChatbotPanel"));
const AdminActivityLogsPanel = lazy(() => import("./components/AdminActivityLogsPanel"));
const AdminRolesPanel = lazy(() => import("./components/AdminRolesPanel"));
const AdminAdminLogsPanel = lazy(() => import("./components/AdminAdminLogsPanel"));
const AdminGstPanel = lazy(() => import("./components/AdminGstPanel"));
const AdminTrashPanel = lazy(() => import("./components/AdminTrashPanel"));
const AdminOperationsSuitePanel = lazy(() => import("./components/AdminOperationsSuitePanel"));

export default function AdminDashboardClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sectionParam = searchParams.get("section") as AdminNavSection | null;
  const active = sectionParam ?? "dashboard";
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { mobileSidebarOpen, setMobileSidebarOpen, sidebarProps } = useMobileSidebar();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [supportUnreadCount, setSupportUnreadCount] = useState(0);
  const [verificationsPendingCount, setVerificationsPendingCount] = useState(0);
  const [urlRequestsPendingCount, setUrlRequestsPendingCount] = useState(0);
  const [deadlineWaiversPendingCount, setDeadlineWaiversPendingCount] = useState(0);
  const [permissions, setPermissions] = useState<Record<string, { canView: boolean; canEdit: boolean; canDelete: boolean }> | null>(null);
  const { user, setUser } = useUser();

  // Every admin's console is scoped to their role's per-channel permissions
  // (superadmins and legacy no-role admins get everything) — fetched once so
  // the sidebar only lists, and direct navigation only reaches, sections
  // they can actually view.
  useEffect(() => {
    if (!user?.isAdmin) return;
    fetch("/api/v1/admin/me/permissions")
      .then((res) => res.json())
      .then((json) => setPermissions(json.data?.permissions ?? {}))
      .catch(() => setPermissions({}));
  }, [user?.isAdmin]);

  const canView = (section: AdminNavSection) => {
    if (section === "admin-roles") return !!user?.isSuperAdmin;
    if (!permissions) return false;
    return permissions[section]?.canView ?? false;
  };

  const visibleNavGroups = ADMIN_NAV_GROUPS
    .map((group) => ({ ...group, items: group.items.filter((item) => canView(item.id)) }))
    .filter((group) => group.items.length > 0);

  useEffect(() => {
    if (!user?.isAdmin) return;
    const updateSupport = () => {
      fetch("/api/v1/admin/support/unread-count")
        .then((res) => res.json())
        .then((json) => setSupportUnreadCount(json.data?.total ?? 0))
        .catch(() => {});
    };
    updateSupport();
    window.addEventListener(SUPPORT_TICKETS_UPDATED_EVENT, updateSupport);
    return () => {
      window.removeEventListener(SUPPORT_TICKETS_UPDATED_EVENT, updateSupport);
    };
  }, [user?.isAdmin]);

  useEffect(() => {
    if (!user?.isAdmin) return;
    const updateVerifications = () => {
      fetch("/api/v1/admin/verifications/pending-count")
        .then((res) => res.json())
        .then((json) => setVerificationsPendingCount(json.data?.total ?? 0))
        .catch(() => {});
    };
    updateVerifications();
    window.addEventListener(VERIFICATIONS_UPDATED_EVENT, updateVerifications);
    return () => {
      window.removeEventListener(VERIFICATIONS_UPDATED_EVENT, updateVerifications);
    };
  }, [user?.isAdmin]);

  useEffect(() => {
    if (!user?.isAdmin) return;
    const updateUrlRequests = () => {
      fetch("/api/v1/admin/url-change-requests/pending-count")
        .then((res) => res.json())
        .then((json) => setUrlRequestsPendingCount(json.data?.total ?? 0))
        .catch(() => {});
    };
    updateUrlRequests();
    window.addEventListener(URL_REQUESTS_UPDATED_EVENT, updateUrlRequests);
    return () => {
      window.removeEventListener(URL_REQUESTS_UPDATED_EVENT, updateUrlRequests);
    };
  }, [user?.isAdmin]);

  useEffect(() => {
    if (!user?.isAdmin) return;
    const updateDeadlineWaivers = () => {
      fetch("/api/v1/admin/discount-codes/deadline-waivers/pending-count")
        .then((res) => res.json())
        .then((json) => setDeadlineWaiversPendingCount(json.data?.total ?? 0))
        .catch(() => {});
    };
    updateDeadlineWaivers();
    window.addEventListener(DEADLINE_WAIVERS_UPDATED_EVENT, updateDeadlineWaivers);
    return () => {
      window.removeEventListener(DEADLINE_WAIVERS_UPDATED_EVENT, updateDeadlineWaivers);
    };
  }, [user?.isAdmin]);

  // Logging out clears `user` but doesn't navigate away — send signed-out
  // visitors back home instead of leaving them stranded on the dashboard.
  useEffect(() => {
    if (!user) router.replace("/");
  }, [user, router]);

  // Redirect non-admins away from the admin console.
  useEffect(() => {
    if (user && !user.isAdmin) router.replace("/");
  }, [user, router]);




  // Keep the URL in sync with the active panel so every sidebar destination
  // has its own shareable/bookmarkable/back-button-able route — mirrors the
  // organizer dashboard's navigate() helper.
  const navigate = (id: AdminNavSection) => {
    if (window.location.search !== "?section=" + id) {
      window.history.pushState(null, "", "?section=" + id);
    }
  };

  // ⌘K / Ctrl+K opens the command palette from anywhere in the console —
  // the same shortcut every mac-style search bar uses.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Once permissions are known, bounce away from a section reached directly
  // by URL that this admin's role doesn't grant.
  useEffect(() => {
    if (user?.isAdmin && permissions && !canView(active)) {
      const first = visibleNavGroups[0]?.items[0];
      if (first) navigate(first.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, permissions, user?.isAdmin]);

  const handleLogout = async () => {
    await authClient.signOut();
    setUser(null);
    window.location.href = "/";
  };

  // Signed out, or signed in but not an admin — the redirect effects above
  // send them home; render nothing dashboard-shaped in the meantime. This
  // is a standalone console, not part of the public site shell, so no
  // Navbar/Footer here at all.
  if (!user || !user.isAdmin) {
    return (
      <main className="workspace min-h-screen bg-white dark:bg-black flex items-center justify-center p-8">
        <div className="text-center space-y-4 max-w-sm">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
            <svg className="w-8 h-8 text-accent" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
          </div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">Redirecting…</h1>
          <p className="text-sm text-slate-500">
            {!user ? "You've been signed out. Taking you back home." : "Admin access required. Taking you back home."}
          </p>
          <Link href="/" className="inline-block px-6 py-3 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all">
            Go Home
          </Link>
        </div>
      </main>
    );
  }

  const renderPanel = () => {
    switch (active) {
      case "dashboard": return <AdminDashboardPanel onNavigate={navigate} />;
      case "analytics": return <AdminAnalyticsPanel />;
      case "users": return <AdminUsersPanel />;
      case "creators": return <AdminCreatorsPanel initialCreatorId={searchParams.get("creatorId")} />;
      case "verifications": return <AdminVerificationsPanel />;
      case "url-requests": return <AdminUrlChangeRequestsPanel />;
      case "featured-content": return <AdminFeaturedContentPanel />;
      case "home-management": return <AdminHomeManagementPanel />;
      case "category-pages": return <AdminCategoryPagesPanel />;
      case "news": return <AdminNewsPanel />;
      case "accreditation-types": return <AdminAccreditationTypesPanel />;
      case "membership-badges": return <AdminMembershipBadgesPanel />;
      case "event-taxonomy": return <AdminEventTaxonomyPanel />;
      case "project-taxonomy": return <AdminProjectTaxonomyPanel />;
      case "festivals": return <AdminFestivalsPanel />;
      case "workshops": return <AdminWorkshopsPanel />;
      case "sponsorships": return <AdminSponsorshipsPanel />;
      case "transactions": return <AdminTransactionsPanel />;
      case "payouts": return <AdminPayoutsPanel />;
      case "creator-payouts": return <AdminCreatorPayoutsPanel />;
      case "tickets": return <AdminTicketsPanel />;
      case "submissions": return <AdminSubmissionsPanel />;
      case "donations": return <AdminDonationsPanel />;
      case "reviews-moderation": return <AdminReviewsPanel />;
      case "video-storage": return <AdminVideoStoragePanel />;
      case "review-criteria": return <AdminReviewCriteriaPanel />;
      case "design-services": return <AdminDesignServicesPanel />;
      case "design-catalog": return <AdminDesignCatalogPanel />;
      case "marketing-catalog": return <AdminMarketingCatalogPanel />;
      case "marketing-requests": return <AdminMarketingRequestsPanel />;
      case "memberships": return <AdminMembershipsPanel />;
      case "membership-coupons": return <AdminMembershipCouponsPanel />;
      case "auto-membership": return <AdminAutoMembershipPanel />;
      case "membership-gift": return <AdminGiftMembershipPanel />;
      case "pricing": return <AdminPricingPanel />;
      case "ticket-fees": return <AdminTicketFeesPanel />;
      case "submission-fees": return <AdminSubmissionFeesPanel />;
      case "payment-processing": return <AdminPaymentProcessingPanel />;
      case "protection-fees": return <AdminProtectionFeePanel />;
      case "cart-suggestions": return <AdminCartSuggestionsPanel />;
      case "refunds": return <AdminRefundsPanel />;
      case "deadline-waivers": return <AdminDeadlineWaiversPanel />;
      case "plan-comparison": return <AdminPlanComparisonPanel canSetAccess={!!user?.isSuperAdmin} />;
      case "invite-credits": return <AdminInviteCreditsPanel />;
      case "invite-credit-purchases": return <AdminInviteCreditPurchasesPanel />;
      case "wallet": return <AdminWalletPanel />;
      case "testimonials": return <AdminTestimonialsPanel />;
      case "partners": return <AdminPartnersPanel />;
      case "brand-logos": return <AdminBrandLogosPanel />;
      case "social-media": return <AdminSocialMediaPanel />;
      case "alerts": return <AdminAlertsPanel />;
      case "alerts-emails": return <AdminDirectAlertPanel />;
      case "feedback": return <AdminFeedbackPanel />;
      case "support": return <AdminSupportPanel />;
      case "chatbot": return <AdminChatbotPanel />;
      case "activity-logs": return <AdminActivityLogsPanel />;
      case "admin-logs": return <AdminAdminLogsPanel />;
      case "admin-roles": return <AdminRolesPanel selfId={user.id} />;
      case "gst-invoices": return <AdminGstPanel />;
      case "trash": return <AdminTrashPanel isSuperAdmin={!!user.isSuperAdmin} />;
      case "operations-suite": return <AdminOperationsSuitePanel isSuperAdmin={!!user.isSuperAdmin} />;
    }
  };

  const currentNav = ADMIN_NAV_ITEMS_FLAT.find((n) => n.id === active);

  return (
    <main className="workspace relative min-h-screen bg-white dark:bg-black transition-colors duration-300 overflow-x-clip">
      <div className="orb w-96 h-96 bg-red -top-20 -left-32 opacity-5 pointer-events-none" />
      <div className="orb w-80 h-80 bg-red bottom-10 right-0 opacity-5 pointer-events-none" />

      {/* Admin top bar — deliberately separate from the public site Navbar.
          `fixed` (not `sticky`) because some panels below render inside a
          framer-motion tree, and a transformed ancestor breaks descendant
          `position: sticky` — fixed positioning sidesteps that entirely. */}
      <div className="hub-admin-bar fixed top-0 inset-x-0 z-40 grid grid-cols-[auto_1fr_auto] items-center gap-3 px-4 sm:px-6 h-14 bg-white dark:bg-black border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <BrandMark className="h-6 w-auto shrink-0" />
          <span className="font-serif font-bold text-sm text-slate-900 dark:text-white hidden md:inline">BoxOfficeZone Admin</span>
        </div>

        {/* Mac-Spotlight-style search — click or ⌘K/Ctrl+K opens the command palette */}
        <div className="flex justify-center">
          <button
            onClick={() => setPaletteOpen(true)}
            className="w-full max-w-sm flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-500 transition-colors"
          >
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span className="flex-1 text-left text-xs font-semibold truncate">Search pages, settings…</span>
            <kbd className="hidden sm:flex items-center gap-0.5 text-[10px] font-bold text-slate-400 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-0.5 shrink-0">⌘K</kbd>
          </button>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 justify-self-end">
          <Link href="/" className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-accent transition-colors">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
            View Site
          </Link>
          <span className="hidden sm:block text-xs font-bold text-slate-600 dark:text-slate-300 max-w-[160px] truncate">{user.name}</span>
          <button onClick={handleLogout} className="text-xs font-bold text-slate-500 hover:text-[#e22635] transition-colors px-2.5 py-1.5 rounded-lg hover:bg-[#e22635]/8">
            Sign Out
          </button>
        </div>
      </div>

      <AdminCommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        groups={visibleNavGroups}
        onSelect={navigate}
      />

      <div className="hub-shell flex pt-19">
        {mobileSidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}

        <aside
          {...sidebarProps}
          id="workspace-sidebar"
          className={`
            fixed top-14 left-0 h-[calc(100vh-56px)] z-50
            flex flex-col overflow-hidden
            bg-white dark:bg-black border-r border-slate-100 dark:border-slate-800/80
            transition-all duration-300 ease-in-out
            ${mobileSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
            ${sidebarCollapsed ? "w-16" : "w-64"}
          `}
        >
          <div className={`flex items-center h-14 border-b border-slate-100 dark:border-slate-800/80 shrink-0 ${sidebarCollapsed ? "justify-center px-0" : "justify-between px-4"}`}>
            {!sidebarCollapsed && (
              <div className="flex items-center gap-2">
                <BrandMark className="h-4 w-auto shrink-0" />
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Admin Console</p>
              </div>
            )}
            <button
              type="button"
              aria-label="Close workspace navigation"
              onClick={() => setMobileSidebarOpen(false)}
              className="lg:hidden size-10 shrink-0 rounded-lg text-2xl hover:bg-primary/10"
            >
              ×
            </button>
            <button
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                aria-expanded={!sidebarCollapsed}
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="p-1.5 text-slate-400 hover:text-accent hover:bg-primary/8 rounded-lg transition-all hidden lg:flex items-center justify-center"
            >
              <svg className={`w-4 h-4 transition-transform ${sidebarCollapsed ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          </div>

          <nav aria-label="Admin navigation" className="hub-nav min-h-0 flex-1 overflow-y-auto overscroll-contain py-3 px-2">
            {visibleNavGroups.map((group, gi) => (
              <div key={gi} className={gi > 0 ? "mt-4" : ""}>
                {!sidebarCollapsed && group.groupLabel && (
                  <p className="px-2.5 mb-1 text-[9px] font-black text-slate-400 uppercase tracking-[0.12em]">{group.groupLabel}</p>
                )}
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const isActive = active === item.id;
                    return (
                      <button
                        key={item.id}
                        id={`nav-${item.id}`}
                          aria-current={isActive ? "page" : undefined}
                        onClick={() => {
                          navigate(item.id);
                          setMobileSidebarOpen(false);
                        }}
                        title={sidebarCollapsed ? item.label : undefined}
                        className={`
                          w-full flex items-center gap-3 px-2.5 py-2.5 rounded-lg
                          text-left text-sm font-bold transition-all duration-150 group relative
                          ${isActive
                            ? "bg-primary/10 text-accent dark:bg-primary/15"
                            : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white"
                          }
                          ${sidebarCollapsed ? "justify-center" : ""}
                        `}
                      >
                        {isActive && (
                          <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-primary rounded-r-full" />
                        )}
                        <span className="relative shrink-0 flex items-center justify-center">
                          <span className={`shrink-0 ${isActive ? "text-accent" : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300"} transition-colors`}>
                            {item.icon}
                          </span>
                          {sidebarCollapsed && item.id === "support" && supportUnreadCount > 0 && (
                            <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[8.5px] w-3.5 h-3.5 rounded-full font-black flex items-center justify-center border border-white dark:border-black shadow-sm">
                              {supportUnreadCount}
                            </span>
                          )}
                          {sidebarCollapsed && item.id === "verifications" && verificationsPendingCount > 0 && (
                            <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white text-[8.5px] w-3.5 h-3.5 rounded-full font-black flex items-center justify-center border border-white dark:border-black shadow-sm">
                              {verificationsPendingCount}
                            </span>
                          )}
                          {sidebarCollapsed && item.id === "url-requests" && urlRequestsPendingCount > 0 && (
                            <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white text-[8.5px] w-3.5 h-3.5 rounded-full font-black flex items-center justify-center border border-white dark:border-black shadow-sm">
                              {urlRequestsPendingCount}
                            </span>
                          )}
                          {sidebarCollapsed && item.id === "deadline-waivers" && deadlineWaiversPendingCount > 0 && (
                            <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white text-[8.5px] w-3.5 h-3.5 rounded-full font-black flex items-center justify-center border border-white dark:border-black shadow-sm">
                              {deadlineWaiversPendingCount}
                            </span>
                          )}
                        </span>
                        {!sidebarCollapsed && (
                          <span className="truncate leading-tight flex-1">{item.label}</span>
                        )}
                        {!sidebarCollapsed && item.id === "support" && supportUnreadCount > 0 && (
                          <span className="bg-red-500 text-white text-[10px] w-5 h-5 rounded-full font-black flex shrink-0 items-center justify-center leading-none ml-auto">
                            {supportUnreadCount}
                          </span>
                        )}
                        {!sidebarCollapsed && item.id === "verifications" && verificationsPendingCount > 0 && (
                          <span className="bg-amber-500 text-white text-[10px] w-5 h-5 rounded-full font-black flex shrink-0 items-center justify-center leading-none ml-auto">
                            {verificationsPendingCount}
                          </span>
                        )}
                        {!sidebarCollapsed && item.id === "url-requests" && urlRequestsPendingCount > 0 && (
                          <span className="bg-amber-500 text-white text-[10px] w-5 h-5 rounded-full font-black flex shrink-0 items-center justify-center leading-none ml-auto">
                            {urlRequestsPendingCount}
                          </span>
                        )}
                        {!sidebarCollapsed && item.id === "deadline-waivers" && deadlineWaiversPendingCount > 0 && (
                          <span className="bg-amber-500 text-white text-[10px] w-5 h-5 rounded-full font-black flex shrink-0 items-center justify-center leading-none ml-auto">
                            {deadlineWaiversPendingCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </aside>

        <div className={`flex-1 min-w-0 transition-all duration-300 ease-in-out ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-64"}`}>
          <div className="hub-toolbar lg:hidden flex items-center gap-3 px-4 py-3 border-b border-slate-100 dark:border-slate-800/80 bg-white dark:bg-black sticky top-14 z-30">
            <button
              aria-label="Open workspace navigation"
              aria-controls="workspace-sidebar"
              aria-expanded={mobileSidebarOpen}
              onClick={() => { setSidebarCollapsed(false); setMobileSidebarOpen(true); }}
              className="p-2 text-slate-500 hover:text-accent hover:bg-primary/8 rounded-lg transition-all"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="flex items-center gap-2 text-accent">
              {currentNav?.icon}
              <span className="font-bold text-sm text-slate-800 dark:text-white">{currentNav?.label}</span>
            </div>
          </div>

          <div className="hub-content max-w-[1400px] w-full">
            <Suspense key={active} fallback={<SkeletonList />}>
              {canView(active) ? renderPanel() : permissions ? (
                <p role="status" className="glass rounded-xl p-5 text-slate-800 dark:text-slate-100">No access to this section.</p>
              ) : (
                <WorkspaceAccessLoader hubLabel="Admin Console" subtitle="Verifying your admin channel permissions and preparing management tools." />
              )}
            </Suspense>
          </div>
        </div>
      </div>
    </main>
  );
}
