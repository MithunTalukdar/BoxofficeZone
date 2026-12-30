import type { OrgNavSection } from "./types";
import type { PermissionArea, RolePermissions } from "@/lib/organizer-roles";

// Maps each organizer-dashboard nav section to the Team & Roles permission
// area that gates it. `null` means always visible regardless of permission
// (personal/universal sections like Dashboard, My Inbox, Support). Only
// consulted for a Team & Roles member session — the organizer owner always
// sees every section, unaffected by this map.
export const NAV_SECTION_AREA: Record<OrgNavSection, PermissionArea | null> = {
  dashboard: null,
  alerts: null,
  "my-festivals": "festivals",
  submissions: "submissions",
  "my-tickets": "ticketing",
  "box-office": "attendees",
  "download-approvals": "submissions",
  "manage-festivals": "festivals",
  "festival-history": "festivals",
  "online-screening": "screening",
  "manage-tickets": "ticketing",
  "manage-attendees": "attendees",
  "manage-judges": "judges",
  "role-management": "team",
  "manage-voting": "judges",
  "discount-waiver": "ticketing",
  wishlist: null,
  reviews: "submissions",
  "laurel-creator": "creative",
  "ad-creator": "creative",
  "certificate-creator": "creative",
  "publish-results": "results",
  "submission-branding": "submissions",
  marketing: "marketing",
  "design-services": "marketing",
  workshops: null,
  "help-center": null,
  "finance-overview": "finance",
  transactions: "finance",
  expenses: "finance",
  payouts: "finance",
  refunds: "finance",
  "add-transaction": "finance",
  "accounts-setup": "finance",
  reports: "finance",
  "api-webhooks": "integrations",
  integration: "integrations",
  "edit-profile": "settings",
  "account-settings": "settings",
  notifications: "settings",
  "festival-email": "results",
  "ticket-setup": "ticketing",
  "judges-staff-email": "team",
  // Billing/subscription management is owner-only regardless of any team
  // permission — the underlying routes stay gated to the organizer owner.
  upgrade: "settings",
  "upgrade-checkout": "settings",
  "invite-credits-checkout": "settings",
  support: null,
};

const ownerOnly: OrgNavSection[] = [
  "upgrade",
  "upgrade-checkout",
  "invite-credits-checkout",
  "wishlist",
  "edit-profile",
  "accounts-setup",
  "ticket-setup",
  "judges-staff-email",
];

export function canOpenOrganizerSection(section: OrgNavSection, permissions: RolePermissions | null) {
  if (!permissions) return true;
  if (ownerOnly.includes(section)) return false;
  if (section === "add-transaction") return permissions.finance === "manage";
  const area = NAV_SECTION_AREA[section];
  return area === null || permissions[area] === "view" || permissions[area] === "manage";
}
