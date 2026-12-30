import type { NavSection } from "./types";
import type { CreatorPermissionArea } from "@/lib/creator-roles";

// Maps each creator-dashboard nav section to the Team & Roles permission area
// that gates it. `null` means always visible regardless of permission — the
// personal sections that act on the signed-in person's own login (inbox,
// password/2FA, alert preferences, support), not on the creator workspace.
// Only consulted for a Team & Roles member session — the creator themself
// always sees every section, unaffected by this map.
export const NAV_SECTION_AREA: Record<NavSection, CreatorPermissionArea | null> = {
  dashboard: null,
  alerts: null,
  "my-profile": null,
  offers: null,
  submissions: "submissions",
  "submit-festival": "submissions",
  "create-project": "projects",
  "my-projects": "projects",
  "download-requests": "submissions",
  wishlist: "submissions",
  laurels: "creative",
  "ad-creator": "creative",
  "logo-buttons": "creative",
  results: "submissions",
  marketing: "marketing",
  "design-services": "marketing",
  "rent-sale": "projects",
  workshops: null,
  "help-center": null,
  tickets: "tickets",
  "edit-profile": "settings",
  "account-settings": null,
  notifications: null,
  "payment-setup": "finance",
  "transactions-payouts": "finance",
  payouts: "finance",
  withdraw: "finance",
  reports: "finance",
  reviews: "reviews",
  "api-webhooks": "integrations",
  integration: "integrations",
  "role-management": "team",
  // Billing/subscription is always the account owner's — team members never
  // see it, whatever their role grants (see OWNER_ONLY_SECTIONS).
  upgrade: null,
  "upgrade-checkout": null,
  support: null,
};

export const OWNER_ONLY_SECTIONS: NavSection[] = ["upgrade", "upgrade-checkout"];
