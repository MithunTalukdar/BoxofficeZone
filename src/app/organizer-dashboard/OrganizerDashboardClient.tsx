"use client";

import { usePlanTools } from "@/hooks/usePlanTools";

import BrandMark from "@/components/BrandMark";
import { useMobileSidebar } from "@/hooks/useMobileSidebar";
import { sharedGet } from "@/lib/sharedGet";
import { lazy, Suspense, useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ChevronDown } from "lucide-react";
import { MembershipBadge } from "@/components/MembershipBadge";
import { SkeletonList } from "./components/Skeleton";
import {
  WorkspaceAccessLoader,
  WorkspaceSidebarSkeleton,
  WorkspaceUnavailableState,
} from "@/components/dashboard/WorkspaceAccessLoader";
import { useUser } from "@/context/UserContext";
import { OrgNavSection } from "./components/types";
import ORG_NAV_GROUPS, { ORG_NAV_ITEMS_FLAT } from "./components/navConfig";
import { canOpenOrganizerSection } from "./components/navPermissionMap";
import { useOrganizerPermissions } from "@/lib/useOrganizerPermissions";
import OrgDashboardPanel from "./components/OrgDashboardPanel";
import OrgSubmissionsPanel from "./components/OrgSubmissionsPanel";
import OrgMyTicketsPanel, { TICKET_CANCELLATIONS_UPDATED_EVENT } from "./components/OrgMyTicketsPanel";
import { OrgPremiumUpsellModal, OrgPremiumLockedPanel } from "./components/OrgPremiumUpsell";
import OrgUpgradePanel, { type OrgPlanId, type OrgBilling } from "./components/OrgUpgradePanel";
import UpgradeOfferToast from "@/components/UpgradeOfferToast";
import { SUPPORT_TICKETS_UPDATED_EVENT } from "@/lib/support-tickets-client";
import { SUBMISSIONS_UPDATED_EVENT } from "./components/OrgSubmissionsPanel";
import { useOrganizerFestivalIdentity } from "@/lib/useOrganizerFestivalIdentity";

const OrgDiscountWaiverPanel = lazy(() => import("./components/OrgDiscountWaiverPanel"));
const OrgManageJudgesPanel = lazy(() => import("./components/OrgManageJudgesPanel"));
const OrgRoleManagementPanel = lazy(() => import("./components/OrgRoleManagementPanel"));
const OrgManageFestivalsPanel = lazy(() => import("./components/OrgManageFestivalsPanel"));
const OrgFestivalHistoryPanel = lazy(() => import("./components/OrgFestivalHistoryPanel"));
const OrgManageTicketsPanel = lazy(() => import("./components/OrgManageTicketsPanel"));
const OrgManageAttendeesPanel = lazy(() => import("./components/OrgManageAttendeesPanel"));
const OrgBoxOfficePanel = lazy(() => import("./components/OrgBoxOfficePanel"));
const OrgLaurelCreatorPanel = lazy(() => import("./components/OrgLaurelCreatorPanel"));
const OrgAdCreatorPanel = lazy(() => import("./components/OrgAdCreatorPanel"));
const OrgCertificateCreatorPanel = lazy(() => import("./components/OrgCertificateCreatorPanel"));
const OrgPublishResultsPanel = lazy(() => import("./components/OrgPublishResultsPanel"));
const OrgMarketingPanel = lazy(() => import("./components/OrgMarketingPanel"));
const OrgEditProfilePanel = lazy(() => import("./components/OrgEditProfilePanel"));
const OrgNotificationsPanel = lazy(() => import("./components/OrgNotificationsPanel"));
const OrgAccountsSetupPanel = lazy(() => import("./components/OrgAccountsSetupPanel"));
const OrgFinanceOverviewPanel = lazy(() => import("./components/OrgFinanceOverviewPanel"));
const OrgTransactionsPanel = lazy(() => import("./components/OrgTransactionsPanel"));
const OrgExpensesPanel = lazy(() => import("./components/OrgExpensesPanel"));
const OrgPayoutsPanel = lazy(() => import("./components/OrgPayoutsPanel"));
const OrgAddTransactionPanel = lazy(() => import("./components/OrgAddTransactionPanel"));
const OrgRefundsPanel = lazy(() => import("./components/OrgRefundsPanel"));
const OrgApiWebhooksPanel = lazy(() => import("./components/OrgApiWebhooksPanel"));
const OrgIntegrationPanel = lazy(() => import("./components/OrgIntegrationPanel"));
const OrgReportsPanel = lazy(() => import("./components/OrgReportsPanel"));
const OrgReviewsPanel = lazy(() => import("./components/OrgReviewsPanel"));
const OrgSubmissionBrandingPanel = lazy(() => import("./components/OrgSubmissionBrandingPanel"));
const OrgFestivalEmailPanel = lazy(() => import("./components/OrgFestivalEmailPanel"));
const OrgJudgesStaffEmailPanel = lazy(() => import("./components/OrgJudgesStaffEmailPanel"));
const OrgUpgradeCheckoutPanel = lazy(() => import("./components/OrgUpgradeCheckoutPanel"));
const InviteCreditCheckoutPanel = lazy(() => import("./components/InviteCreditCheckoutPanel"));
const OrgSupportPanel = lazy(() => import("./components/OrgSupportPanel"));
const OrgTicketSetupPanel = lazy(() => import("./components/OrgTicketSetupPanel"));
const OrgDesignServicesPanel = lazy(() => import("./components/OrgDesignServicesPanel"));
const WorkshopProviderPanel = lazy(() => import("@/components/workshops/WorkshopProviderPanel"));
const HelpCenterClient = lazy(() => import("@/components/help/HelpCenterClient"));
const OrgWishlistPanel = lazy(() => import("./components/OrgWishlistPanel"));
const OrgMyFestivalsPanel = lazy(() => import("./components/OrgMyFestivalsPanel"));
const OrgOnlineScreeningPanel = lazy(() => import("./components/OrgOnlineScreeningPanel"));
const OrgManageVotingPanel = lazy(() => import("./components/OrgManageVotingPanel"));
const OrgDownloadApprovalsPanel = lazy(() => import("./components/OrgDownloadApprovalsPanel"));
const AlertsPanel = lazy(() => import("@/app/creator-dashboard/components/AlertsPanel"));
const AccountSettingsPanel = lazy(() => import("@/app/creator-dashboard/components/AccountSettingsPanel"));

// Sections gated to Premium organizers only. A non-Premium account gets an
// upgrade modal on click and a locked panel on direct navigation.
const PREMIUM_ONLY_SECTIONS: Partial<Record<OrgNavSection, string>> = {
  "api-webhooks": "Webhooks",
  integration: "Integrations",
};

// Sections gated to Pro and above. A Standard (free) account gets an upgrade
// modal on click and a locked panel on direct navigation.
const PRO_ONLY_SECTIONS: Partial<Record<OrgNavSection, string>> = {
  "manage-voting": "Audience Voting",
  "certificate-creator": "Certificate Creator",
  "laurel-creator": "Laurel Creator",
  "ad-creator": "Poster & Ad Creator",
  "publish-results": "Result Publish",
};

export default function OrganizerDashboardClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sectionParam = searchParams.get("section") as OrgNavSection | null;
  const active = sectionParam ?? "dashboard";

  // Keep the URL in sync with the active panel so every sidebar destination
  // has its own shareable/bookmarkable/back-button-able route.
  const navigate = (id: OrgNavSection) => {
    if (window.location.search !== "?section=" + id) {
      if (active==="manage-festivals" && !window.dispatchEvent(new Event("festival-leave",{cancelable:true}))) return;
      window.history.pushState(null, "", "?section=" + id);
    }
  };
  const [checkoutPlan, setCheckoutPlan] = useState<{ planId: OrgPlanId; billing: OrgBilling; coupon?: string }>({ planId: "premium", billing: "annual" });
  const [organizerMembership, setOrganizerMembership] = useState<"Pro" | "Premium" | undefined>(undefined);
  const [membershipLoaded, setMembershipLoaded] = useState(false);
  const [premiumModalFeature, setPremiumModalFeature] = useState<{ feature: string; minPlan: "pro" | "premium" } | null>(null);
  const [memberSince, setMemberSince] = useState<string | undefined>(undefined);
  const [membershipBilling, setMembershipBilling] = useState<OrgBilling | undefined>(undefined);
  const [membershipDaysRemaining, setMembershipDaysRemaining] = useState<number | null>(null);
  const [membershipCancellationStatus, setMembershipCancellationStatus] = useState<"Pending" | "Rejected" | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const activeGroup = ORG_NAV_GROUPS.find(group => group.items.some(item => item.id === active))?.groupLabel;
  const [openGroup, setOpenGroup] = useState(activeGroup);

  const [expandedSection, setExpandedSection] = useState(active);
  if (active !== expandedSection) {
    setExpandedSection(active);
    setOpenGroup(activeGroup);
  }

  const refreshMembership = () => {
    sharedGet("/api/v1/organizer/membership")
      .then((res) => res.json())
      .then((json) => {
        setOrganizerMembership(json?.data?.membership);
        setMembershipBilling(json?.data?.billing);
        setMembershipDaysRemaining(json?.data?.daysRemaining ?? null);
        setMembershipCancellationStatus(json?.data?.cancellationStatus ?? null);
      })
      .catch(() => {})
      .finally(() => setMembershipLoaded(true));
  };

  const tools = usePlanTools("organizer", active, organizerMembership);
  const isPremium = tools.plan === "premium";
  const isPaidPlan = organizerMembership === "Pro" || organizerMembership === "Premium";
  const { mobileSidebarOpen, setMobileSidebarOpen, sidebarProps } = useMobileSidebar();
  const { user } = useUser();
  // null (the common case — organizer owner) means unrestricted: show every
  // nav section exactly as before. Only a Team & Roles member session gets
  // a non-null permissions object here, which filters the sidebar down to
  // what their role actually grants.
  const { permissions: teamPermissions, loading: permissionsLoading, unavailable: workspaceUnavailable } = useOrganizerPermissions();
  // "Manage Online Screening" only applies to an Online festival — hidden for
  // Physical / Manage Only (and until the festival's format is known, so it
  // doesn't flash in). Refreshes when Manage Festival saves a new format.
  const { identity: festivalIdentity } = useOrganizerFestivalIdentity(true);
  const isOnlineFestival = festivalIdentity?.eventMode === "online";
  const visibleNavGroups = ORG_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (!tools.visible(item.id)) return false;
      if (item.id === "online-screening" && !isOnlineFestival) return false;
      return !permissionsLoading && !workspaceUnavailable && canOpenOrganizerSection(item.id, teamPermissions);
    }),
  })).filter((group) => group.items.length > 0);
  const [inboxUnreadCount, setInboxUnreadCount] = useState(0);
  const [supportUnreadCount, setSupportUnreadCount] = useState(0);
  const [downloadResponsesCount, setDownloadResponsesCount] = useState(0);
  const [underReviewSubmissionsCount, setUnderReviewSubmissionsCount] = useState(0);
  const [pendingCancellationsCount, setPendingCancellationsCount] = useState(0);
  const [newTicketOrdersCount, setNewTicketOrdersCount] = useState(0);

  // Redirect creator-role users away from organizer dashboard — but not a
  // Team & Roles member acting on an organizer's behalf, whose personal
  // `role` toggle is still "creator" even though they have real access here.
  useEffect(() => {
    if (user && user.role === "creator" && !user.hasOrganizerTeamAccess) {
      router.replace("/creator-dashboard");
    }
  }, [user, router]);

  // Logging out clears `user` but doesn't navigate away — send signed-out
  // visitors back home instead of leaving them stranded on the dashboard.
  useEffect(() => {
    if (!user) router.replace("/");
  }, [user, router]);

  useEffect(() => {
    if (permissionsLoading || workspaceUnavailable || teamPermissions) return;
    fetch("/api/v1/organizer/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => setMemberSince(json?.data?.memberSince))
      .catch(() => {});
  }, [permissionsLoading, workspaceUnavailable, teamPermissions]);

  useEffect(() => {
    refreshMembership();
    window.addEventListener("focus", refreshMembership);
    return () => window.removeEventListener("focus", refreshMembership);
  }, []);


  useEffect(() => {
    const sec = searchParams.get("section") as OrgNavSection | null;
    // Festival History moved into My Festival as a tab — keep old links working.
    if (sec === "festival-history") {
      window.history.replaceState(null, "", "?section=my-festivals&tab=history");
      return;
    }
  }, [searchParams]);

  useEffect(() => {
    const updateInbox = () => {
      fetch("/api/v1/notifications?audience=organizer")
        .then((res) => res.json())
        .then((json) => setInboxUnreadCount((json.data ?? []).filter((a: { read: boolean }) => !a.read).length))
        .catch(() => {});
    };
    updateInbox();
    window.addEventListener("inboxUpdated", updateInbox);
    return () => {
      window.removeEventListener("inboxUpdated", updateInbox);
    };
  }, []);

  useEffect(() => {
    const updateSupport = () => {
      fetch("/api/v1/support/tickets?submitterType=organizer")
        .then((res) => res.json())
        .then((json) => setSupportUnreadCount((json.data?.tickets ?? []).filter((t: { unreadForRequester: boolean }) => t.unreadForRequester).length))
        .catch(() => {});
    };
    updateSupport();
    window.addEventListener(SUPPORT_TICKETS_UPDATED_EVENT, updateSupport);
    return () => {
      window.removeEventListener(SUPPORT_TICKETS_UPDATED_EVENT, updateSupport);
    };
  }, []);

  // Live count of this organizer's "Under Review" submissions — refreshed on
  // mount and whenever a submission's selection status or archive state
  // changes anywhere in the dashboard, not just an "unread since last visit"
  // count that clears on opening the panel.
  useEffect(() => {
    const updateSubmissionsCount = () => {
      fetch("/api/v1/organizer/submissions/new-count")
        .then((res) => res.json())
        .then((json) => setUnderReviewSubmissionsCount(json?.data?.count ?? 0))
        .catch(() => {});
    };
    updateSubmissionsCount();
    window.addEventListener(SUBMISSIONS_UPDATED_EVENT, updateSubmissionsCount);
    return () => {
      window.removeEventListener(SUBMISSIONS_UPDATED_EVENT, updateSubmissionsCount);
    };
  }, []);

  // Live count of buyer cancellation requests still awaiting this
  // organizer's own decision — refreshed on mount and whenever one is
  // approved/rejected anywhere in the dashboard.
  useEffect(() => {
    const updateCancellationsCount = () => {
      fetch("/api/v1/organizer/tickets/pending-cancellations-count")
        .then((res) => res.json())
        .then((json) => setPendingCancellationsCount(json?.data?.count ?? 0))
        .catch(() => {});
    };
    updateCancellationsCount();
    window.addEventListener(TICKET_CANCELLATIONS_UPDATED_EVENT, updateCancellationsCount);
    return () => {
      window.removeEventListener(TICKET_CANCELLATIONS_UPDATED_EVENT, updateCancellationsCount);
    };
  }, []);

  // New ticket orders since the organizer last opened My Tickets. The "last
  // seen" time lives in this browser's localStorage; the first visit just sets
  // it (so existing orders don't all show up as new). Opening My Tickets clears
  // the badge; a light poll picks up orders that arrive while the dashboard is open.
  useEffect(() => {
    if (!user?.id) return;
    const key = `bz-org-tickets-seen:${user.id}`;
    const read = () => { try { return window.localStorage.getItem(key); } catch { return null; } };
    const write = (v: string) => { try { window.localStorage.setItem(key, v); } catch { /* ignore */ } };

    if (active === "my-tickets") {
      write(new Date().toISOString());
      return;
    }
    if (!read()) write(new Date().toISOString());

    const refresh = () => {
      const since = read();
      if (!since) return;
      fetch(`/api/v1/organizer/tickets/new-orders-count?since=${encodeURIComponent(since)}`)
        .then((res) => res.json())
        .then((json) => setNewTicketOrdersCount(json?.data?.count ?? 0))
        .catch(() => {});
    };
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    return () => window.clearInterval(timer);
  }, [user?.id, active]);

  // Creator responses (approved / denied / revoked) to this organizer's download
  // requests that they haven't opened yet. Opening Download Approvals marks them
  // seen (the panel tells us through an event so the badge clears straight away).
  useEffect(() => {
    if (!user?.id) return;
    const refresh = () => {
      fetch("/api/v1/organizer/download-requests/new-count")
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => setDownloadResponsesCount(json?.data?.count ?? 0))
        .catch(() => {});
    };
    refresh();
    window.addEventListener("bz-download-approvals-seen", refresh);
    const timer = window.setInterval(refresh, 60_000);
    return () => {
      window.removeEventListener("bz-download-approvals-seen", refresh);
      window.clearInterval(timer);
    };
  }, [user?.id]);

  // Opening My Tickets counts as having seen the new orders.
  const ticketsBadgeCount = pendingCancellationsCount + (active === "my-tickets" ? 0 : newTicketOrdersCount);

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

  // Show a redirect screen if the user is a creator — unless they're a
  // Team & Roles member, who belongs here despite the "creator" toggle.
  if (user && user.role === "creator" && !user.hasOrganizerTeamAccess) {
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
            <h1 className="text-xl font-black text-slate-900 dark:text-white">Redirecting to Creator Dashboard...</h1>
            <p className="text-sm text-slate-500">You are logged in as a Creator. Taking you to the right dashboard.</p>
            <Link href="/creator-dashboard" className="inline-block px-6 py-3 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all">
              Go to Creator Dashboard
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const renderPanel = () => {
    if (permissionsLoading) {
      return <WorkspaceAccessLoader hubLabel="Organizer Hub" />;
    }
    if (workspaceUnavailable) {
      return <WorkspaceUnavailableState />;
    }
    if (!canOpenOrganizerSection(active, teamPermissions)) {
      return <p role="alert" className="glass rounded-xl p-5 text-slate-800 dark:text-slate-100">
        You don&apos;t have access to this page in this workspace.
      </p>;
    }
    // A non-Premium organizer who navigates straight to a Premium-only section
    // (bookmarked URL, back button) gets the locked panel rather than the tool.
    if (!tools.visible(active)) {
      return <p role="status" className="glass rounded-xl p-5 text-slate-800 dark:text-slate-100">
        {tools.plan ? "This tool is disabled on your plan." : "Checking access. If this continues, refresh the page."}
      </p>;
    }
    const premiumFeature = PREMIUM_ONLY_SECTIONS[active];
    if (premiumFeature && !isPremium) {
      return <OrgPremiumLockedPanel feature={premiumFeature} onUpgrade={() => navigate("upgrade")} />;
    }
    const proFeature = PRO_ONLY_SECTIONS[active];
    if (proFeature && membershipLoaded && !isPaidPlan) {
      return <OrgPremiumLockedPanel feature={proFeature} minPlan="pro" onUpgrade={() => navigate("upgrade")} />;
    }

    switch (active) {
      case "dashboard": return (
        <OrgDashboardPanel
          user={user}
          onNavigate={navigate}
          memberSince={memberSince}
          membership={organizerMembership}
          canUsePersonalTools={!teamPermissions}
          canOpenSection={(section) => canOpenOrganizerSection(section, teamPermissions)}
          onUpgradeToPlan={(planId) => { setCheckoutPlan({ planId, billing: "annual" }); navigate("upgrade-checkout"); }}
        />
      );
      case "alerts": return <AlertsPanel audience="organizer" />;
      case "submissions": return <OrgSubmissionsPanel onNavigate={navigate} />;
      case "discount-waiver": return <OrgDiscountWaiverPanel />;
      case "manage-judges": return <OrgManageJudgesPanel />;
      case "role-management": return <OrgRoleManagementPanel canManageRoles={!teamPermissions} />;
      case "manage-festivals": return <OrgManageFestivalsPanel membership={organizerMembership} onNavigate={navigate} canEditFestival={!teamPermissions} />;
      case "festival-history": return <OrgFestivalHistoryPanel />;
      case "my-tickets": return <OrgMyTicketsPanel onNavigate={navigate} canEditEmailSettings={!teamPermissions} />;
      case "box-office": return <OrgBoxOfficePanel />;
      case "manage-tickets": return <OrgManageTicketsPanel />;
      case "manage-attendees": return <OrgManageAttendeesPanel />;
      case "laurel-creator": return <OrgLaurelCreatorPanel key={teamPermissions?.creative ?? "owner"} canManage={!teamPermissions || teamPermissions.creative === "manage"} />;
      case "ad-creator": return <OrgAdCreatorPanel key={teamPermissions?.creative ?? "owner"} canManage={!teamPermissions || teamPermissions.creative === "manage"} />;
      case "certificate-creator": return <OrgCertificateCreatorPanel key={teamPermissions?.creative ?? "owner"} canManage={!teamPermissions || teamPermissions.creative === "manage"} />;
      case "publish-results": return <OrgPublishResultsPanel key={teamPermissions?.results ?? "owner"} canManage={!teamPermissions || teamPermissions.results === "manage"} />;
      case "marketing": return <OrgMarketingPanel />;
      case "submission-branding": return <OrgSubmissionBrandingPanel />;
      case "edit-profile": return <OrgEditProfilePanel />;
      case "account-settings": return <AccountSettingsPanel />;
      case "notifications": return <OrgNotificationsPanel />;
      case "finance-overview": return <OrgFinanceOverviewPanel onNavigate={navigate} />;
      case "transactions": return <OrgTransactionsPanel />;
      case "expenses": return <OrgExpensesPanel />;
      case "payouts": return <OrgPayoutsPanel />;
      case "refunds": return <OrgRefundsPanel />;
      case "add-transaction": return <OrgAddTransactionPanel />;
      case "accounts-setup": return <OrgAccountsSetupPanel onNavigate={navigate} />;
      case "api-webhooks": return <OrgApiWebhooksPanel />;
      case "integration": return <OrgIntegrationPanel />;
      case "reports": return <OrgReportsPanel />;
      case "reviews": return <OrgReviewsPanel />;
      case "design-services": return <OrgDesignServicesPanel />;
      case "workshops": return <WorkshopProviderPanel audienceDefault="organizer" />;
      case "help-center": return <HelpCenterClient embedded />;
      case "festival-email": return <OrgFestivalEmailPanel />;
      case "ticket-setup": return <OrgTicketSetupPanel />;
      case "judges-staff-email": return <OrgJudgesStaffEmailPanel />;
      case "upgrade":
        return (
          <OrgUpgradePanel
            membership={organizerMembership}
            membershipBilling={membershipBilling}
            daysRemaining={membershipDaysRemaining}
            cancellationStatus={membershipCancellationStatus}
            onSelectPlan={(planId, billing, coupon) => {
              setCheckoutPlan({ planId, billing, coupon });
              navigate("upgrade-checkout");
            }}
            onCancelMembership={() => {
              fetch("/api/v1/organizer/membership/cancel", { method: "POST" })
                .then(refreshMembership)
                .catch(() => {});
            }}
            onDowngradeToPro={() => {
              fetch("/api/v1/organizer/membership/downgrade", { method: "POST" })
                .then(refreshMembership)
                .catch(() => {});
            }}
            onBuyInviteCredits={() => navigate("invite-credits-checkout")}
          />
        );
      case "upgrade-checkout":
        return (
          <OrgUpgradeCheckoutPanel
            planId={checkoutPlan.planId}
            initialBilling={checkoutPlan.billing}
            initialCoupon={checkoutPlan.coupon}
            onBack={() => navigate("upgrade")}
            onComplete={() => { refreshMembership(); navigate("dashboard"); }}
          />
        );
      case "invite-credits-checkout":
        return (
          <InviteCreditCheckoutPanel
            onBack={() => navigate("upgrade")}
            onComplete={() => navigate("dashboard")}
          />
        );
      case "support": return <OrgSupportPanel />;
      case "wishlist": return <OrgWishlistPanel />;
      case "my-festivals": return (
        <OrgMyFestivalsPanel
          onNavigate={navigate}
          canOpenSection={(section) => canOpenOrganizerSection(section, teamPermissions)}
          canEditFestival={!teamPermissions}
        />
      );
      case "online-screening": return <OrgOnlineScreeningPanel key={teamPermissions?.screening ?? "owner"} teamAccess={teamPermissions?.screening} />;
      case "manage-voting": return <OrgManageVotingPanel key={teamPermissions?.judges ?? "owner"} canManage={!teamPermissions || teamPermissions.judges === "manage"} />;
      case "download-approvals": return <OrgDownloadApprovalsPanel />;
    }
  };

  const currentNav = ORG_NAV_ITEMS_FLAT.find((n) => n.id === active);

  return (
    <>
      <Navbar activeSection={active} />

      <main className="workspace relative min-h-screen bg-white dark:bg-black transition-colors duration-300 overflow-x-clip">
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
              fixed top-19 left-0 h-[calc(100vh-76px)] z-50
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
                <div className="flex items-center gap-2 min-w-0">
                  <BrandMark className="h-4 w-auto shrink-0" />
                  <p className="text-[10px] font-black text-slate-500 dark:text-violet-200 uppercase tracking-widest truncate">Organizer Hub</p>
                  {festivalIdentity?.live && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Live
                  </span>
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
            <nav aria-label="Organizer navigation" className="hub-nav min-h-0 flex-1 overflow-y-auto overscroll-contain py-3 px-2">
              {permissionsLoading && visibleNavGroups.length === 0 ? (
                <WorkspaceSidebarSkeleton collapsed={sidebarCollapsed} />
              ) : null}
              {visibleNavGroups.map(({ groupLabel, icon: Icon, items }) => {
                const expanded = !groupLabel || openGroup === groupLabel;
                const panelId = groupLabel && "organizer-menu-" + groupLabel.toLowerCase().replaceAll(" ", "-");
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
                            const proFeature = PRO_ONLY_SECTIONS[item.id];
                            if (proFeature && !isPaidPlan) {
                              setPremiumModalFeature({ feature: proFeature, minPlan: "pro" });
                              return;
                            }
                            navigate(item.id);
                          }}
                          title={sidebarCollapsed ? item.label : undefined}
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
                            {sidebarCollapsed && item.id === "alerts" && inboxUnreadCount > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[8.5px] w-3.5 h-3.5 rounded-full font-black flex items-center justify-center border border-white dark:border-black shadow-sm">
                                {inboxUnreadCount}
                              </span>
                            )}
                            {sidebarCollapsed && item.id === "submissions" && underReviewSubmissionsCount > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 bg-primary text-white text-[8.5px] w-3.5 h-3.5 rounded-full font-black flex items-center justify-center border border-white dark:border-black shadow-sm">
                                {underReviewSubmissionsCount}
                              </span>
                            )}
                            {sidebarCollapsed && item.id === "my-tickets" && ticketsBadgeCount > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white text-[8.5px] w-3.5 h-3.5 rounded-full font-black flex items-center justify-center border border-white dark:border-black shadow-sm">
                                {ticketsBadgeCount}
                              </span>
                            )}
                            {sidebarCollapsed && item.id === "download-approvals" && downloadResponsesCount > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 bg-[#1cac78] text-white text-[8.5px] w-3.5 h-3.5 rounded-full font-black flex items-center justify-center border border-white dark:border-black shadow-sm">
                                {downloadResponsesCount}
                              </span>
                            )}
                            {sidebarCollapsed && item.id === "support" && supportUnreadCount > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[8.5px] w-3.5 h-3.5 rounded-full font-black flex items-center justify-center border border-white dark:border-black shadow-sm">
                                {supportUnreadCount}
                              </span>
                            )}
                          </span>

                          {!sidebarCollapsed && (
                            <span className="truncate leading-tight flex-1">{item.label}</span>
                          )}
                          {!sidebarCollapsed && item.id === "alerts" && inboxUnreadCount > 0 && (
                            <span className="bg-red-500 text-white text-[10px] w-5 h-5 rounded-full font-black flex shrink-0 items-center justify-center leading-none ml-auto">
                              {inboxUnreadCount}
                            </span>
                          )}
                          {!sidebarCollapsed && item.id === "submissions" && underReviewSubmissionsCount > 0 && (
                            <span className="bg-primary text-white text-[10px] w-5 h-5 rounded-full font-black flex shrink-0 items-center justify-center leading-none ml-auto">
                              {underReviewSubmissionsCount}
                            </span>
                          )}
                          {!sidebarCollapsed && item.id === "my-tickets" && ticketsBadgeCount > 0 && (
                            <span className="bg-amber-500 text-white text-[10px] w-5 h-5 rounded-full font-black flex shrink-0 items-center justify-center leading-none ml-auto">
                              {ticketsBadgeCount}
                            </span>
                          )}
                          {!sidebarCollapsed && item.id === "download-approvals" && downloadResponsesCount > 0 && (
                            <span className="bg-[#1cac78] text-white text-[10px] w-5 h-5 rounded-full font-black flex shrink-0 items-center justify-center leading-none ml-auto">
                              {downloadResponsesCount}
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

            {/* Sidebar Footer — Upgrade CTA (owner-only; hidden for Team & Roles) */}
            {!sidebarCollapsed && !permissionsLoading && !workspaceUnavailable && !teamPermissions && (() => {
              const footer = organizerMembership === "Premium"
                ? {
                  title: "You're a Premium Member",
                  desc: "Enjoy every organizer benefit BoxOfficeZone offers, including the lowest commissions and a dedicated account manager.",
                  cta: "Check Your Benefits",
                  target: "upgrade" as const,
                }
                : organizerMembership === "Pro"
                  ? {
                    title: "Upgrade to Premium",
                    desc: "Unlock a dedicated account manager, unlimited festivals, and the lowest submission & ticket commissions.",
                    cta: "Get Now",
                    target: "upgrade-checkout" as const,
                  }
                  : {
                    title: "Upgrade to Pro or Premium",
                    desc: "Get more submissions, a premium badge, and enhanced visibility.",
                    cta: "View Plans",
                    target: "upgrade" as const,
                  };
              return (
                <div className="p-3 border-t border-slate-100 dark:border-slate-800/80 shrink-0">
                  <div className="rounded-lg bg-gradient-to-br from-primary/8 to-primary-dark/5 border border-primary/15 p-3">
                    <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                      <p className="text-[10px] font-black text-accent uppercase tracking-wider">{footer.title}</p>
                      {organizerMembership && <MembershipBadge membership={organizerMembership} size="xs" />}
                    </div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 mb-2.5 leading-snug">{footer.desc}</p>
                    <button onClick={() => navigate(footer.target)} className="block w-full btn-red text-[10px] py-1.5 text-center rounded-lg font-black">
                      {footer.cta}
                    </button>
                  </div>
                </div>
              );
            })()}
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
              <div className="flex items-center gap-2 text-accent">
                {currentNav?.icon}
                <span className="font-bold text-sm text-slate-800 dark:text-white">{currentNav?.label}</span>
              </div>
            </div>

            {/* Sticky slot panels can portal a floating toolbar into (e.g. a
                search bar that should stick once its in-flow copy scrolls
                off). Keep it mounted across section switches. */}
            <div id="org-panel-toolbar-slot" className="sticky top-19 z-20" />

            {/* Content */}
            <div className="hub-content max-w-[1400px] w-full pb-28">
              <Suspense key={active} fallback={<SkeletonList />}>
                {renderPanel()}
              </Suspense>
            </div>
          </div>
        </div>
      </main>

      {/* Team & Roles members never see billing, so no upgrade offer either. */}
      <UpgradeOfferToast
        role="organizer"
        userId={user.id}
        membership={organizerMembership}
        enabled={membershipLoaded && !workspaceUnavailable && !permissionsLoading && !teamPermissions && active !== "upgrade-checkout"}
        onRedeem={(planId, coupon) => {
          setCheckoutPlan({ planId, billing: "annual", coupon });
          navigate("upgrade-checkout");
        }}
      />

      {premiumModalFeature && (
        <OrgPremiumUpsellModal
          feature={premiumModalFeature.feature}
          minPlan={premiumModalFeature.minPlan}
          onClose={() => setPremiumModalFeature(null)}
          onUpgrade={() => { setPremiumModalFeature(null); navigate("upgrade"); }}
        />
      )}

      <Footer variant="dashboard" />
    </>
  );
}
