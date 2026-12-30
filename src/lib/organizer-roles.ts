export type PermissionLevel = "none" | "view" | "manage";

export type PermissionArea =
  | "festivals"
  | "submissions"
  | "screening"
  | "results"
  | "judges"
  | "attendees"
  | "ticketing"
  | "finance"
  | "marketing"
  | "creative"
  | "team"
  | "integrations"
  | "settings";

export type RolePermissions = Record<PermissionArea, PermissionLevel>;

// Each area bundles the actual organizer-dashboard pages it gates, so the
// permission matrix reads as "per page" even though it's stored/edited one
// level up. Kept deliberately fine-grained — e.g. Online Screening and
// Attendees/Box Office are split out from Submissions and Ticketing rather
// than folded in, so a role like "only runs the screening" or "only checks
// attendees in" doesn't have to be granted anything wider than that.
export const PERMISSION_AREAS: { id: PermissionArea; label: string; pages: string[] }[] = [
  { id: "festivals", label: "Festivals", pages: ["My Festivals", "Manage Festivals", "Festival History"] },
  { id: "submissions", label: "Submissions", pages: ["Submissions", "Reviews", "Submission Branding"] },
  { id: "screening", label: "Online Screening", pages: ["Online Screening"] },
  { id: "results", label: "Results & Announcements", pages: ["Publish Results", "Festival Email Setup"] },
  { id: "judges", label: "Judges & Voting", pages: ["Manage Judges", "Manage Voting"] },
  { id: "attendees", label: "Attendees & Box Office", pages: ["Box Office", "Manage Attendees"] },
  { id: "ticketing", label: "Ticketing", pages: ["Manage Tickets", "Ticket Setup", "Discount & Waiver"] },
  { id: "finance", label: "Finance", pages: ["Finance Overview", "Transactions", "Expenses", "Payouts", "Refunds", "Accounts Setup", "Reports"] },
  { id: "marketing", label: "Marketing", pages: ["Marketing", "Design Services"] },
  { id: "creative", label: "Creative Tools", pages: ["Laurel Creator", "Ad Creator", "Certificate Creator"] },
  { id: "team", label: "Team & Roles", pages: ["Team & Roles", "User Email Setup"] },
  { id: "integrations", label: "Integrations & API", pages: ["API & Webhooks", "Integration"] },
  { id: "settings", label: "Settings", pages: ["Edit Profile", "Account Settings", "Notifications"] },
];

export const PERMISSION_LEVELS: { id: PermissionLevel; label: string; description: string }[] = [
  { id: "none", label: "None", description: "No access to this section" },
  { id: "view", label: "View", description: "Can view but not make changes" },
  { id: "manage", label: "Manage", description: "Full access to view and edit" },
];

export const NONE_PERMISSIONS: RolePermissions = {
  festivals: "none",
  submissions: "none",
  screening: "none",
  results: "none",
  judges: "none",
  attendees: "none",
  ticketing: "none",
  finance: "none",
  marketing: "none",
  creative: "none",
  team: "none",
  integrations: "none",
  settings: "none",
};

export type DefaultRolePreset = { name: string; permissions: RolePermissions };

export const DEFAULT_ROLE_PRESETS: DefaultRolePreset[] = [
  { name: "Festival Owner", permissions: { festivals: "manage", submissions: "manage", screening: "manage", results: "manage", judges: "manage", attendees: "manage", ticketing: "manage", finance: "manage", marketing: "manage", creative: "manage", team: "manage", integrations: "manage", settings: "manage" } },
  { name: "Festival Director", permissions: { festivals: "manage", submissions: "manage", screening: "manage", results: "manage", judges: "manage", attendees: "manage", ticketing: "manage", finance: "manage", marketing: "manage", creative: "manage", team: "manage", integrations: "manage", settings: "manage" } },
  { name: "Festival Manager", permissions: { festivals: "manage", submissions: "manage", screening: "manage", results: "manage", judges: "manage", attendees: "manage", ticketing: "manage", finance: "view", marketing: "manage", creative: "manage", team: "view", integrations: "view", settings: "manage" } },
  { name: "Festival Coordinator", permissions: { festivals: "view", submissions: "manage", screening: "view", results: "none", judges: "view", attendees: "view", ticketing: "view", finance: "none", marketing: "view", creative: "view", team: "none", integrations: "none", settings: "none" } },
  { name: "Programming Director", permissions: { festivals: "none", submissions: "manage", screening: "manage", results: "manage", judges: "manage", attendees: "none", ticketing: "none", finance: "none", marketing: "none", creative: "none", team: "none", integrations: "none", settings: "none" } },
  { name: "Programming Coordinator", permissions: { festivals: "none", submissions: "manage", screening: "view", results: "none", judges: "view", attendees: "none", ticketing: "none", finance: "none", marketing: "none", creative: "none", team: "none", integrations: "none", settings: "none" } },
  { name: "Jury Chairperson", permissions: { festivals: "none", submissions: "view", screening: "view", results: "none", judges: "manage", attendees: "none", ticketing: "none", finance: "none", marketing: "none", creative: "none", team: "none", integrations: "none", settings: "none" } },
  { name: "Online Screening Manager", permissions: { festivals: "none", submissions: "view", screening: "manage", results: "none", judges: "none", attendees: "none", ticketing: "none", finance: "none", marketing: "none", creative: "none", team: "none", integrations: "none", settings: "none" } },
  { name: "Ticket Manager", permissions: { festivals: "none", submissions: "none", screening: "none", results: "none", judges: "none", attendees: "view", ticketing: "manage", finance: "view", marketing: "none", creative: "none", team: "none", integrations: "none", settings: "none" } },
  { name: "Box Office Staff", permissions: { festivals: "none", submissions: "none", screening: "none", results: "none", judges: "none", attendees: "manage", ticketing: "none", finance: "none", marketing: "none", creative: "none", team: "none", integrations: "none", settings: "none" } },
  { name: "Check-in Staff", permissions: { festivals: "none", submissions: "none", screening: "none", results: "none", judges: "none", attendees: "manage", ticketing: "none", finance: "none", marketing: "none", creative: "none", team: "none", integrations: "none", settings: "none" } },
  { name: "Finance Manager", permissions: { festivals: "none", submissions: "none", screening: "none", results: "none", judges: "none", attendees: "none", ticketing: "view", finance: "manage", marketing: "none", creative: "none", team: "none", integrations: "none", settings: "none" } },
  { name: "Marketing Manager", permissions: { festivals: "none", submissions: "view", screening: "none", results: "none", judges: "none", attendees: "none", ticketing: "none", finance: "none", marketing: "manage", creative: "manage", team: "none", integrations: "none", settings: "none" } },
  { name: "Volunteer Manager", permissions: { festivals: "none", submissions: "none", screening: "none", results: "none", judges: "none", attendees: "manage", ticketing: "none", finance: "none", marketing: "view", creative: "none", team: "none", integrations: "none", settings: "none" } },
  { name: "Sponsor Manager", permissions: { festivals: "none", submissions: "none", screening: "none", results: "none", judges: "none", attendees: "none", ticketing: "none", finance: "view", marketing: "manage", creative: "view", team: "none", integrations: "none", settings: "none" } },
  { name: "Guest Relations Manager", permissions: { festivals: "none", submissions: "none", screening: "none", results: "none", judges: "none", attendees: "manage", ticketing: "none", finance: "none", marketing: "view", creative: "none", team: "none", integrations: "none", settings: "none" } },
  { name: "Technical Manager", permissions: { festivals: "view", submissions: "view", screening: "manage", results: "none", judges: "none", attendees: "view", ticketing: "view", finance: "none", marketing: "none", creative: "none", team: "none", integrations: "manage", settings: "view" } },
  { name: "Customer Support", permissions: { festivals: "none", submissions: "view", screening: "none", results: "none", judges: "none", attendees: "view", ticketing: "view", finance: "none", marketing: "none", creative: "none", team: "none", integrations: "none", settings: "none" } },
  { name: "Read Only", permissions: { festivals: "view", submissions: "view", screening: "view", results: "view", judges: "view", attendees: "view", ticketing: "view", finance: "view", marketing: "view", creative: "view", team: "view", integrations: "view", settings: "view" } },
];

export function isPermissionLevel(value: unknown): value is PermissionLevel {
  return value === "none" || value === "view" || value === "manage";
}

export function normalizePermissions(input: unknown): RolePermissions {
  const result = { ...NONE_PERMISSIONS };
  if (input && typeof input === "object") {
    for (const area of PERMISSION_AREAS) {
      const value = (input as Record<string, unknown>)[area.id];
      if (isPermissionLevel(value)) result[area.id] = value;
    }
  }
  return result;
}

export function organizerPermissionsWithin(actor: RolePermissions, target: RolePermissions) {
  const rank = { none: 0, view: 1, manage: 2 };
  return PERMISSION_AREAS.every(({ id }) => rank[actor[id]] >= rank[target[id]]);
}
