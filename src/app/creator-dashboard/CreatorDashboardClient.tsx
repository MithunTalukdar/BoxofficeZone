
"use client";

import { usePlanTools } from "@/hooks/usePlanTools";

import BrandMark from "@/components/BrandMark";
import { useMobileSidebar } from "@/hooks/useMobileSidebar";
import "./creator-hub.css";
import { sharedGet } from "@/lib/sharedGet";
import { lazy, Suspense, useState, useEffect, useLayoutEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ChevronDown } from "lucide-react";
import { useUser } from "@/context/UserContext";
import { creator } from "@/lib/creators";
import { SUPPORT_TICKETS_UPDATED_EVENT } from "@/lib/support-tickets-client";
import { NavSection } from "./components/types";
import NAV_GROUPS, { NAV_ITEMS_FLAT } from "./components/navConfig";
import { NAV_SECTION_AREA, OWNER_ONLY_SECTIONS } from "./components/navPermissionMap";
import { useCreatorPermissions } from "@/lib/useCreatorPermissions";
import { SkeletonList } from "./components/Skeleton";
import {
  WorkspaceAccessLoader,
  WorkspaceSidebarSkeleton,
  WorkspaceUnavailableState,
} from "@/components/dashboard/WorkspaceAccessLoader";
import DashboardPanel from "./components/DashboardPanel";
import TicketsPanel from "./components/TicketsPanel";
import MyProjectsPanel from "./components/MyProjectsPanel";
import SubmissionsPanel from "./components/SubmissionsPanel";
import UpgradePanel, { type PlanId, type Billing } from "./components/UpgradePanel";
import UpgradeOfferToast from "@/components/UpgradeOfferToast";
import { CreatorPremiumUpsellModal, CreatorPremiumLockedPanel } from "./components/CreatorPremiumUpsell";

const CreatorRoleManagementPanel = lazy(() => import("./components/CreatorRoleManagementPanel"));
const AlertsPanel = lazy(() => import("./components/AlertsPanel"));
const SubmitToFestivalPanel = lazy(() => import("./components/SubmitToFestivalPanel"));
const CreateProjectPanel = lazy(() => import("./components/CreateProjectPanel"));
const DownloadRequestsPanel = lazy(() => import("./components/DownloadRequestsPanel"));
const WishlistPanel = lazy(() => import("./components/WishlistPanel"));
const LaurelsPanel = lazy(() => import("./components/LaurelsPanel"));
const AdCreatorPanel = lazy(() => import("./components/AdCreatorPanel"));
const CreatorLogoButtonsPanel = lazy(() => import("./components/CreatorLogoButtonsPanel"));
const ResultsPanel = lazy(() => import("./components/ResultsPanel"));
const MarketingPanel = lazy(() => import("./components/MarketingPanel"));
const DesignServicesPanel = lazy(() => import("./components/DesignServicesPanel"));
const WorkshopProviderPanel = lazy(() => import("@/components/workshops/WorkshopProviderPanel"));
const ProjectRentSalePanel = lazy(() => import("./components/ProjectRentSalePanel"));
const MyProfilePanel = lazy(() => import("./components/MyProfilePanel"));
const CreatorOffersPanel = lazy(() => import("./components/CreatorOffersPanel"));
const HelpCenterClient = lazy(() => import("@/components/help/HelpCenterClient"));
const EditProfilePanel = lazy(() => import("./components/EditProfilePanel"));
const AccountSettingsPanel = lazy(() => import("./components/AccountSettingsPanel"));
const NotificationsPanel = lazy(() => import("./components/NotificationsPanel"));
const PaymentSetupPanel = lazy(() => import("./components/PaymentSetupPanel"));
const TransactionsPanel = lazy(() => import("./components/TransactionsPanel"));
const PayoutsPanel = lazy(() => import("./components/PayoutsPanel"));
const WithdrawPanel = lazy(() => import("./components/WithdrawPanel"));
const ReportsPanel = lazy(() => import("./components/ReportsPanel"));
const ReviewsPanel = lazy(() => import("./components/ReviewsPanel"));
const ApiWebhooksPanel = lazy(() => import("./components/ApiWebhooksPanel"));
const IntegrationPanel = lazy(() => import("./components/IntegrationPanel"));
const UpgradeCheckoutPanel = lazy(() => import("./components/UpgradeCheckoutPanel"));
const SupportPanel = lazy(() => import("./components/SupportPanel"));

// Sections gated to Premium creators only. A non-Premium account gets an
// upgrade modal on click and a locked panel on direct navigation.
const PREMIUM_ONLY_SECTIONS: Partial<Record<NavSection, string>> = {
  "api-webhooks": "Webhooks",
  integration: "Integrations",
};

// ─── Main Component ────────────────────────────────────────────────────────────

export default function CreatorDashboardClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sectionParam = searchParams.get("section") as NavSection | null;
  const active = sectionParam ?? "dashboard";
  useLayoutEffect(() => {
    // A panel switch keeps the same document. Don't inherit the previous panel's scroll.
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [active]);
  const [autoOpenVerification, setAutoOpenVerification] = useState(false);

  // Keep the URL in sync with the active panel so every sidebar destination
  // has its own shareable/bookmarkable/back-button-able route.
  const navigate = (id: NavSection) => {
    if (window.location.search !== "?section=" + id) {
      window.history.pushState(null, "", "?section=" + id);
    }
  };
  const [checkoutPlan, setCheckoutPlan] = useState<{ planId: PlanId; billing: Billing; coupon?: string }>({ planId: "premium", billing: "annual" });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const activeGroup = NAV_GROUPS.find(group => group.items.some(item => item.id === active))?.groupLabel;
  const [openGroup, setOpenGroup] = useState(activeGroup);

  const [expandedSection, setExpandedSection] = useState(active);
  if (active !== expandedSection) {
    setExpandedSection(active);
    setOpenGroup(activeGroup);
  }
  const [creatorMembership, setCreatorMembership] = useState<"Pro" | "Premium" | undefined>(undefined);
  const [membershipLoaded, setMembershipLoaded] = useState(false);
  const [premiumModalFeature, setPremiumModalFeature] = useState<{ feature: string; minPlan: "pro" | "premium" } | null>(null);
  const [membershipBilling, setMembershipBilling] = useState<Billing | undefined>(undefined);
  const [membershipDaysRemaining, setMembershipDaysRemaining] = useState<number | null>(null);
  const [membershipCancellationStatus, setMembershipCancellationStatus] = useState<"Pending" | "Rejected" | null>(null);

  const refreshMembership = () => {
    sharedGet("/api/v1/creator/membership")
      .then((res) => res.json())
      .then((json) => {
        setCreatorMembership(json?.data?.membership);
        setMembershipBilling(json?.data?.billing);
        setMembershipDaysRemaining(json?.data?.daysRemaining ?? null);
        setMembershipCancellationStatus(json?.data?.cancellationStatus ?? null);
      })
      .catch(() => {})
      .finally(() => setMembershipLoaded(true));
  };

  const tools = usePlanTools("creator", active, creatorMembership);
  const isPremium = tools.plan === "premium";

  useEffect(() => {
    refreshMembership();
    window.addEventListener("focus", refreshMembership);
    return () => window.removeEventListener("focus", refreshMembership);
  }, []);
  const { mobileSidebarOpen, setMobileSidebarOpen, sidebarProps } = useMobileSidebar();
  const { user } = useUser();
  // null (the common case — the creator themself) means unrestricted: show
  // every nav section exactly as before. Only a Team & Roles member session
  // gets a non-null permissions object, which filters the sidebar down to
  // what their role actually grants and hides billing entirely.
  const { permissions: teamPermissions, isTeamMember, creatorName: workspaceName, loading: permissionsLoading, unavailable: workspaceUnavailable } = useCreatorPermissions();
  const permittedNavGroups = permissionsLoading || workspaceUnavailable ? [] : teamPermissions
    ? NAV_GROUPS.map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          if (OWNER_ONLY_SECTIONS.includes(item.id)) return false;
          const area = NAV_SECTION_AREA[item.id];
          return area === null || teamPermissions[area] !== "none";
        }),
      })).filter((group) => group.items.length > 0)
    : NAV_GROUPS;
  const visibleNavGroups = permittedNavGroups.map(group => ({
    ...group, items: group.items.filter(item => tools.visible(item.id)),
  })).filter(group => group.items.length > 0);

  // Logging out clears `user` but doesn't navigate away — send signed-out
  // visitors back home instead of leaving them stranded on the dashboard.
  useEffect(() => {
    if (!user) router.replace("/");
  }, [user, router]);
  const [pendingDownloadsCount, setPendingDownloadsCount] = useState(0);
  const [inboxUnreadCount, setInboxUnreadCount] = useState(0);
  const [availableLaurelsCount, setAvailableLaurelsCount] = useState(0);
  const [reviewReplyCount, setReviewReplyCount] = useState(0);
  const [supportUnreadCount, setSupportUnreadCount] = useState(0);

  useEffect(() => {
    const updateInbox = () => {
      fetch("/api/v1/notifications?audience=creator", { priority: "low" })
        .then((res) => res.json())
        .then((json) => setInboxUnreadCount((json.data ?? []).filter((a: { read: boolean }) => !a.read).length))
        .catch(() => {});
    };
    updateInbox();

    const updateSupport = () => {
      fetch("/api/v1/support/tickets?submitterType=creator", { priority: "low" })
        .then((res) => res.json())
        .then((json) => setSupportUnreadCount((json.data?.tickets ?? []).filter((t: { unreadForRequester: boolean }) => t.unreadForRequester).length))
        .catch(() => {});
    };
    updateSupport();

    const updateCount = () => {
      fetch("/api/v1/download-requests", { priority: "low" })
        .then((res) => res.json())
        .then((json) => setPendingDownloadsCount((json.data ?? []).filter((r: { status: string }) => r.status === "Pending").length))
        .catch(() => {});
    };
    updateCount();

    fetch("/api/v1/submissions/laurels", { priority: "low" })
      .then((res) => res.json())
      .then((json) => setAvailableLaurelsCount((json.data ?? []).filter((l: { status: string }) => l.status === "Available").length))
      .catch(() => {});

    fetch("/api/v1/reviews/me", { priority: "low" })
      .then((res) => res.json())
      .then((json) => setReviewReplyCount((json.data?.reviews ?? []).filter((r: { response?: string }) => !!r.response).length))
      .catch(() => {});

    if (typeof window !== "undefined") {
      window.addEventListener("downloadRequestsUpdated", updateCount);
      window.addEventListener("inboxUpdated", updateInbox);
      window.addEventListener(SUPPORT_TICKETS_UPDATED_EVENT, updateSupport);
      return () => {
        window.removeEventListener("downloadRequestsUpdated", updateCount);
        window.removeEventListener("inboxUpdated", updateInbox);
        window.removeEventListener(SUPPORT_TICKETS_UPDATED_EVENT, updateSupport);
      };
    }
  }, []);

  // Redirect organizer-role users away from creator dashboard — but not a
  // Team & Roles member working in a creator's workspace, whose personal
  // `role` toggle may still say "organizer".
  useEffect(() => {
    if (user && user.role === "organizer" && !permissionsLoading && !isTeamMember) {
      router.replace("/organizer-dashboard");
    }
  }, [user, router, permissionsLoading, isTeamMember]);

  const [currentCreator, setCurrentCreator] = useState<creator | null>(null);
  const [creatorProfileLoaded, setCreatorProfileLoaded] = useState(false);

  useEffect(() => {
    if (!user || (user.role !== "creator" && !isTeamMember)) return;
    sharedGet("/api/v1/creator/profile")
      .then((res) => res.json())
      .then((json) => setCurrentCreator(json.data ?? null))
      .catch(() => setCurrentCreator(null))
      .finally(() => setCreatorProfileLoaded(true));
  }, [user, isTeamMember]);



  // Signed out (e.g. just logged out) — the redirect effect above sends them
  // home; render nothing dashboard-shaped in the meantime.
  if (!user) {
    return (
      <>
        <Navbar />
        <main className="workspace min-h-screen bg-white dark:bg-black flex items-center justify-center p-8">
          <div className="text-center space-y-4 max-w-sm">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
              <svg className="w-8 h-8 text-accent" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
            </div>
            <h1 className="text-xl font-black text-slate-900 dark:text-white">Redirecting…</h1>
            <p className="text-sm text-slate-500">You&apos;ve been signed out. Taking you back home.</p>
            <Link href="/" className="inline-block px-6 py-3 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all">
              Go Home
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // Show a redirect screen if the user is an organizer
  if (user && user.role === "organizer" && !permissionsLoading && !isTeamMember) {
    return (
      <>
        <Navbar />
        <main className="workspace min-h-screen bg-white dark:bg-black flex items-center justify-center p-8">
          <div className="text-center space-y-4 max-w-sm">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
              <svg className="w-8 h-8 text-accent" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
            </div>
            <h1 className="text-xl font-black text-slate-900 dark:text-white">Redirecting to Organizer Dashboard…</h1>
            <p className="text-sm text-slate-500">You are logged in as a Festival Organizer. Taking you to the right dashboard.</p>
            <Link href="/organizer-dashboard" className="inline-block px-6 py-3 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all">
              Go to Organizer Dashboard
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const renderPanel = () => {
    if (permissionsLoading) {
      return <WorkspaceAccessLoader hubLabel="Creator Hub" />;
    }
    if (workspaceUnavailable) {
      return <WorkspaceUnavailableState />;
    }
    // A team member who navigates straight to a section their role doesn't
    // grant (bookmarked URL, back button) gets a "no access" panel instead of
    // the tool, and billing is never theirs.
    if (teamPermissions) {
      const area = NAV_SECTION_AREA[active];
      if (OWNER_ONLY_SECTIONS.includes(active) || (area !== null && teamPermissions[area] === "none")) {
        return (
          <div className="glass rounded-lg p-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto">
              <svg className="w-7 h-7 text-amber-500" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white">You don&apos;t have access to this page</h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              {OWNER_ONLY_SECTIONS.includes(active)
                ? "Plans and billing are managed by the account owner."
                : "Your role doesn't include this section. Ask the account owner to update your role if you need it."}
            </p>
            <button onClick={() => navigate("dashboard")} className="btn-red px-5 py-2 text-xs font-bold rounded-lg">Back to Dashboard</button>
          </div>
        );
      }
    }

    // A non-Premium creator who navigates straight to a Premium-only section
    // (bookmarked URL, back button) gets the locked panel rather than the tool.
    if (!tools.visible(active)) {
      return <p role="status" className="glass rounded-xl p-5 text-slate-800 dark:text-slate-100">
        {tools.plan ? "This tool is disabled on your plan." : "Checking access. If this continues, refresh the page."}
      </p>;
    }
    const premiumFeature = PREMIUM_ONLY_SECTIONS[active];
    if (premiumFeature && !isPremium) {
      return <CreatorPremiumLockedPanel feature={premiumFeature} onUpgrade={() => navigate("upgrade")} />;
    }

    switch (active) {
      case "dashboard": return <DashboardPanel user={user} isVerified={currentCreator?.isVerified ?? false} onNavigate={navigate} onGetVerified={() => { setAutoOpenVerification(true); navigate("edit-profile"); }} memberSince={currentCreator?.memberSince} membership={creatorMembership ?? currentCreator?.membership} canUsePersonalTools={!isTeamMember} />;
      case "alerts": return <AlertsPanel audience="creator" />;
      case "my-profile": return <MyProfilePanel onNavigate={navigate} />;
      case "offers": return <CreatorOffersPanel onNavigate={navigate} />;
      case "submissions": return <SubmissionsPanel onNavigate={navigate} />;
      case "submit-festival": return <SubmitToFestivalPanel onNavigate={navigate} />;
      case "create-project": return <CreateProjectPanel onNavigate={navigate} />;
      case "my-projects": return <MyProjectsPanel onNavigate={navigate} />;
      case "download-requests": return <DownloadRequestsPanel />;
      case "wishlist": return <WishlistPanel />;
      case "laurels": return <LaurelsPanel />;
      case "ad-creator": return <AdCreatorPanel />;
      case "logo-buttons": return <CreatorLogoButtonsPanel />;
      case "results": return <ResultsPanel />;
      case "marketing": return <MarketingPanel />;
      case "design-services": return <DesignServicesPanel />;
      case "workshops": return <WorkshopProviderPanel audienceDefault="creator" />;
      case "rent-sale": return <ProjectRentSalePanel />;
      case "help-center": return <HelpCenterClient embedded />;
      case "tickets": return <TicketsPanel />;
      case "edit-profile":
        if (!creatorProfileLoaded) {
          return (
            <div className="glass rounded-lg p-6">
              <SkeletonList rows={4} withBadge={false} />
            </div>
          );
        }
        return (
          <EditProfilePanel
            user={user}
            creator={currentCreator}
            autoOpenVerification={autoOpenVerification}
            onAutoOpenVerificationHandled={() => setAutoOpenVerification(false)}
            onSave={(updatedCreator) => {
              setCurrentCreator(updatedCreator);
              fetch("/api/v1/creator/profile", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updatedCreator),
              })
                .then((res) => res.json())
                .then((json) => {
                  if (json.data) setCurrentCreator(json.data);
                })
                .catch(() => {});
            }}
          />
        );
      case "account-settings": return <AccountSettingsPanel />;
      case "notifications": return <NotificationsPanel />;
      case "payment-setup": return <PaymentSetupPanel />;
      case "transactions-payouts": return <TransactionsPanel onNavigate={navigate} />;
      case "payouts": return <PayoutsPanel />;
      case "withdraw": return <WithdrawPanel />;
      case "reports": return <ReportsPanel />;
      case "reviews": return <ReviewsPanel />;
      case "api-webhooks": return <ApiWebhooksPanel />;
      case "integration": return <IntegrationPanel />;
      case "role-management": return <CreatorRoleManagementPanel readOnly={teamPermissions?.team === "view"} ownerOnlyRoles={isTeamMember} onUpgrade={isTeamMember ? undefined : () => navigate("upgrade")} />;
      case "upgrade": return (
        <UpgradePanel
          membership={creatorMembership ?? currentCreator?.membership}
          membershipBilling={membershipBilling}
          daysRemaining={membershipDaysRemaining}
          cancellationStatus={membershipCancellationStatus}
          onSelectPlan={(planId, billing, coupon) => {
            setCheckoutPlan({ planId, billing, coupon });
            navigate("upgrade-checkout");
          }}
          onCancelMembership={() => {
            fetch("/api/v1/creator/membership/cancel", { method: "POST" })
              .then(refreshMembership)
              .catch(() => {});
          }}
          onDowngradeToPro={() => {
            fetch("/api/v1/creator/membership/downgrade", { method: "POST" })
              .then(refreshMembership)
              .catch(() => {});
          }}
        />
      );
      case "upgrade-checkout": return (
        <UpgradeCheckoutPanel
          planId={checkoutPlan.planId}
          initialBilling={checkoutPlan.billing}
          initialCoupon={checkoutPlan.coupon}
          onBack={() => navigate("upgrade")}
          onComplete={() => { refreshMembership(); navigate("dashboard"); }}
        />
      );
      case "support": return <SupportPanel />;
    }
  };

  const currentNav = NAV_ITEMS_FLAT.find((n) => n.id === active);

  return (
    <>
      <div className="creator-hub" data-section={active}>
      <Navbar activeSection={active} />

      <main className="workspace relative min-h-screen overflow-x-clip">
        {/* Ambient orbs */}
        <div className="orb w-96 h-96 bg-red -top-20 -left-32 opacity-5 pointer-events-none" />
        <div className="orb w-80 h-80 bg-red bottom-10 right-0 opacity-5 pointer-events-none" />

        <div className="hub-shell flex pt-19">

          {/* Mobile Overlay */}
          {mobileSidebarOpen && (
            <div
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
              onClick={() => setMobileSidebarOpen(false)}
            />
          )}

          {/* Sidebar */}
          <aside
            {...sidebarProps}
            id="workspace-sidebar"
            className={`
              fixed top-19 left-0 h-[calc(100dvh-76px)] z-50
              flex flex-col overflow-hidden
              bg-white/90 dark:bg-[#0a0d1e]/92 backdrop-blur-2xl border-r border-slate-200/80 dark:border-violet-400/18
              transition-all duration-300 ease-in-out
              ${mobileSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
              ${sidebarCollapsed ? "w-16" : "w-64"}
            `}
          >
            {/* Sidebar Header */}
            <div className={`flex items-center h-14 border-b border-slate-100 dark:border-white/10 shrink-0 ${sidebarCollapsed ? "justify-center px-0" : "justify-between px-4"}`}>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <BrandMark className="h-4 w-auto shrink-0" />
                    <p className="text-[10px] font-black text-slate-500 dark:text-violet-200 uppercase tracking-widest truncate">Creator Hub</p>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Live
                    </span>
                  </div>
                  {isTeamMember && workspaceName && (
                    <p className="text-[10px] font-bold text-accent truncate max-w-[9.5rem]" title={`Team member · ${workspaceName}`}>Team · {workspaceName}</p>
                  )}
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

            {/* Nav Items */}
            <nav aria-label="Creator navigation" className="hub-nav min-h-0 flex-1 overflow-y-auto overscroll-contain py-3 px-2">
              {permissionsLoading && visibleNavGroups.length === 0 ? (
                <WorkspaceSidebarSkeleton collapsed={sidebarCollapsed} />
              ) : null}
              {visibleNavGroups.map(({ groupLabel, icon: Icon, items }) => {
                const expanded = !groupLabel || openGroup === groupLabel;
                const panelId = groupLabel && "creator-menu-" + groupLabel.toLowerCase().replaceAll(" ", "-");
                return (
                  <div key={groupLabel ?? "main"} className={groupLabel ? "mt-1" : "mb-3 border-b border-slate-400/20 pb-3"}>
                    {groupLabel && (
                      <button
                        type="button"
                        aria-label={groupLabel}
                        title={sidebarCollapsed ? groupLabel : undefined}
                        aria-expanded={expanded}
                        aria-controls={panelId}
                        onClick={(event) => {
                          if (expanded && !sidebarCollapsed) {
                            setOpenGroup(undefined);
                            return;
                          }
                          const section = event.currentTarget.parentElement;
                          setOpenGroup(groupLabel);
                          setSidebarCollapsed(false);
                          // Keep the heading visible even when its menu is taller than the drawer.
                          requestAnimationFrame(() => {
                            const nav = section?.parentElement;
                            if (!section || !nav) return;
                            const top = section.getBoundingClientRect().top - nav.getBoundingClientRect().top;
                            const overflow = top + section.offsetHeight - nav.clientHeight;
                            nav.scrollTop += Math.min(top, Math.max(0, overflow));
                          });
                        }}
                        className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-semibold hover:bg-primary/10
                          ${sidebarCollapsed ? "justify-center" : ""}
                          ${expanded || activeGroup === groupLabel ? "bg-primary/10 text-accent" : "text-slate-700 dark:text-slate-200"}`}
                      >
                        {Icon && <Icon size={18} aria-hidden />}
                        {!sidebarCollapsed && <>
                          {groupLabel}
                          <ChevronDown size={15} aria-hidden className={`ml-auto transition-transform ${expanded ? "rotate-180" : ""}`} />
                        </>}
                      </button>
                    )}
                    <div id={panelId} hidden={!expanded} className={`space-y-0.5 ${groupLabel && !sidebarCollapsed ? "mt-1 ml-3 border-l border-violet-400/30 pl-1" : ""}`}>
                    {items.map((item) => {
                      const isActive = active === item.id;
                      const isUpgrade = item.id === "upgrade";
                      const label = item.label;
                      return (
                        <button
                          key={item.id}
                          id={`nav-${item.id}`}
                          aria-current={isActive ? "page" : undefined}
                          onClick={() => {
                            setMobileSidebarOpen(false);
                            const premiumFeature = PREMIUM_ONLY_SECTIONS[item.id];
                            if (premiumFeature && !isPremium) {
                              setPremiumModalFeature({ feature: premiumFeature, minPlan: "premium" });
                              return;
                            }
                            navigate(item.id);
                          }}
                          title={sidebarCollapsed ? label : undefined}
                          className={`
                            w-full flex items-center gap-3 px-2.5 py-2.5 rounded-lg
                            text-left text-sm font-bold transition-all duration-150 group relative
                            ${isUpgrade && !isActive
                              ? "text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20"
                              : isActive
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
                            <span className={`shrink-0 ${isActive ? "text-accent" : isUpgrade ? "text-amber-500" : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300"} transition-colors`}>
                              {item.icon}
                            </span>
                            {sidebarCollapsed && item.id === "download-requests" && pendingDownloadsCount > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[8.5px] w-3.5 h-3.5 rounded-full font-black flex items-center justify-center border border-white dark:border-black shadow-sm pt-[1px]">
                                {pendingDownloadsCount}
                              </span>
                            )}
                            {sidebarCollapsed && item.id === "alerts" && inboxUnreadCount > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[8.5px] w-3.5 h-3.5 rounded-full font-black flex items-center justify-center border border-white dark:border-black shadow-sm pt-[1px]">
                                {inboxUnreadCount}
                              </span>
                            )}
                            {sidebarCollapsed && item.id === "laurels" && availableLaurelsCount > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[8.5px] w-3.5 h-3.5 rounded-full font-black flex items-center justify-center border border-white dark:border-black shadow-sm pt-[1px]">
                                {availableLaurelsCount}
                              </span>
                            )}
                            {sidebarCollapsed && item.id === "reviews" && reviewReplyCount > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[8.5px] w-3.5 h-3.5 rounded-full font-black flex items-center justify-center border border-white dark:border-black shadow-sm pt-[1px]">
                                {reviewReplyCount}
                              </span>
                            )}
                            {sidebarCollapsed && item.id === "support" && supportUnreadCount > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[8.5px] w-3.5 h-3.5 rounded-full font-black flex items-center justify-center border border-white dark:border-black shadow-sm pt-[1px]">
                                {supportUnreadCount}
                              </span>
                            )}
                          </span>

                          {!sidebarCollapsed && (
                            <span className="truncate leading-tight flex-1">{label}</span>
                          )}
                          {!sidebarCollapsed && item.id === "download-requests" && pendingDownloadsCount > 0 && (
                            <span className="bg-red-500 text-white text-[10px] w-4.5 h-4.5 rounded-full font-black flex shrink-0 items-center justify-center leading-none ml-auto pt-[1px]">
                              {pendingDownloadsCount}
                            </span>
                          )}
                          {!sidebarCollapsed && item.id === "alerts" && inboxUnreadCount > 0 && (
                            <span className="bg-red-500 text-white text-[10px] w-5 h-5 rounded-full font-black flex shrink-0 items-center justify-center leading-none ml-auto">
                              {inboxUnreadCount}
                            </span>
                          )}
                          {!sidebarCollapsed && item.id === "laurels" && availableLaurelsCount > 0 && (
                            <span className="bg-red-500 text-white text-[10px] w-5 h-5 rounded-full font-black flex shrink-0 items-center justify-center leading-none ml-auto">
                              {availableLaurelsCount}
                            </span>
                          )}
                          {!sidebarCollapsed && item.id === "reviews" && reviewReplyCount > 0 && (
                            <span className="bg-red-500 text-white text-[10px] w-5 h-5 rounded-full font-black flex shrink-0 items-center justify-center leading-none ml-auto">
                              {reviewReplyCount}
                            </span>
                          )}
                          {!sidebarCollapsed && item.id === "support" && supportUnreadCount > 0 && (
                            <span className="bg-red-500 text-white text-[10px] w-5 h-5 rounded-full font-black flex shrink-0 items-center justify-center leading-none ml-auto">
                              {supportUnreadCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                    </div>
                  </div>
                );
              })}
            </nav>
          </aside>

          {/* Main Content Area */}
          <div className={`flex-1 min-w-0 transition-all duration-300 ease-in-out ${sidebarCollapsed ? "lg:ml-16" : "lg:ml-64"}`}>
            {/* Mobile top bar */}
            <div className="hub-toolbar lg:hidden flex items-center gap-3 px-4 py-3 border-b border-slate-100 dark:border-slate-800/80 bg-white dark:bg-black sticky top-19 z-30">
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
              <div className="flex items-center gap-2 text-accent flex-1">
                {currentNav?.icon}
                <span className="font-bold text-sm text-slate-800 dark:text-white">{currentNav?.label}</span>
                {currentNav?.id === "download-requests" && pendingDownloadsCount > 0 && (
                  <span className="bg-red-500 text-white text-[10px] w-4.5 h-4.5 rounded-full font-black flex items-center justify-center leading-none ml-1.5 pt-[1px]">
                    {pendingDownloadsCount}
                  </span>
                )}
              </div>
            </div>

            {/* Content */}
            <div className="hub-content max-w-[1400px]">
              <Suspense key={active} fallback={<SkeletonList />}>
                {teamPermissions && NAV_SECTION_AREA[active] && teamPermissions[NAV_SECTION_AREA[active]!] === "view" && (
                  <p className="mb-4 px-4 py-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs font-bold text-amber-700 dark:text-amber-400">
                    View-only access — your role can look at this page but not make changes.
                  </p>
                )}
                {renderPanel()}
              </Suspense>
            </div>
          </div>
        </div>
      </main>
      </div>

      <Footer variant="dashboard" />

      {/* Team & Roles members never see billing, so no upgrade offer either. */}
      <UpgradeOfferToast
        role="creator"
        userId={user.id}
        membership={creatorMembership}
        enabled={membershipLoaded && !workspaceUnavailable && !permissionsLoading && !isTeamMember && active !== "upgrade-checkout"}
        onRedeem={(planId, coupon) => {
          setCheckoutPlan({ planId, billing: "annual", coupon });
          navigate("upgrade-checkout");
        }}
      />

      {premiumModalFeature && (
        <CreatorPremiumUpsellModal
          feature={premiumModalFeature.feature}
          minPlan={premiumModalFeature.minPlan}
          onClose={() => setPremiumModalFeature(null)}
          onUpgrade={() => {
            setPremiumModalFeature(null);
            navigate("upgrade");
          }}
        />
      )}
    </>
  );
}
