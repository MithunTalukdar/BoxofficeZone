import { isPermissionLevel, PERMISSION_LEVELS, type PermissionLevel } from "@/lib/organizer-roles";

export { PERMISSION_LEVELS, isPermissionLevel };
export type { PermissionLevel };

export type CreatorPermissionArea =
  | "projects"
  | "submissions"
  | "reviews"
  | "tickets"
  | "creative"
  | "marketing"
  | "finance"
  | "integrations"
  | "team"
  | "settings";

export type CreatorRolePermissions = Record<CreatorPermissionArea, PermissionLevel>;

// Each area bundles the actual creator-dashboard pages it gates, so the
// permission matrix reads as "per page" even though it's stored/edited one
// level up. Account Settings, Notifications Setup, My Inbox and Support are
// deliberately not listed: they act on the signed-in person's own login
// (password, 2FA, alert preferences, inbox, tickets), not on the creator
// workspace, so every team member always keeps them.
export const CREATOR_PERMISSION_AREAS: { id: CreatorPermissionArea; label: string; pages: string[] }[] = [
  { id: "projects", label: "Projects", pages: ["My Projects", "Manage Project"] },
  { id: "submissions", label: "Submissions", pages: ["My Submissions", "Submit to Festival", "Download Requests", "Results & Certificates", "My Wishlist"] },
  { id: "reviews", label: "Reviews & Ratings", pages: ["Reviews & Ratings"] },
  { id: "tickets", label: "Tickets", pages: ["My Tickets"] },
  { id: "creative", label: "Creative Tools", pages: ["Download Laurels", "Poster & Ad Creator", "Use Logo & Buttons"] },
  { id: "marketing", label: "Marketing & Design", pages: ["Marketing Services", "Design Services"] },
  { id: "finance", label: "Finance", pages: ["Transactions", "Payouts", "Withdraw", "Payment Setup", "Reports"] },
  { id: "integrations", label: "Integrations & API", pages: ["Webhooks", "Integration"] },
  { id: "team", label: "Team & Roles", pages: ["Team & Roles"] },
  { id: "settings", label: "Profile", pages: ["Manage Profile"] },
];

export const NONE_CREATOR_PERMISSIONS: CreatorRolePermissions = {
  projects: "none",
  submissions: "none",
  reviews: "none",
  tickets: "none",
  creative: "none",
  marketing: "none",
  finance: "none",
  integrations: "none",
  team: "none",
  settings: "none",
};

export const FULL_CREATOR_PERMISSIONS: CreatorRolePermissions = {
  projects: "manage",
  submissions: "manage",
  reviews: "manage",
  tickets: "manage",
  creative: "manage",
  marketing: "manage",
  finance: "manage",
  integrations: "manage",
  team: "manage",
  settings: "manage",
};

export type CreatorDefaultRolePreset = { name: string; description: string; permissions: CreatorRolePermissions };

// Two starting points: Admin runs everything (including who else is on the
// team); Manager runs the day-to-day work but only looks at the money and
// can't change the team, integrations or profile.
export const CREATOR_DEFAULT_ROLE_PRESETS: CreatorDefaultRolePreset[] = [
  {
    name: "Admin",
    description: "Full access to every page, including Team & Roles.",
    permissions: { ...FULL_CREATOR_PERMISSIONS },
  },
  {
    name: "Manager",
    description: "Runs projects, submissions and promotion. Can view finance, integrations, profile and the team.",
    permissions: {
      projects: "manage",
      submissions: "manage",
      reviews: "manage",
      tickets: "manage",
      creative: "manage",
      marketing: "manage",
      finance: "view",
      integrations: "view",
      team: "view",
      settings: "view",
    },
  },
];

export function normalizeCreatorPermissions(input: unknown): CreatorRolePermissions {
  const result = { ...NONE_CREATOR_PERMISSIONS };
  if (input && typeof input === "object") {
    for (const area of CREATOR_PERMISSION_AREAS) {
      const value = (input as Record<string, unknown>)[area.id];
      if (isPermissionLevel(value)) result[area.id] = value;
    }
  }
  return result;
}

// Standard (free) creators can add one team member; Pro and Premium are
// unlimited (null). Only limits *adding* — a creator who downgrades keeps the
// members they already have.
export const STANDARD_PLAN_TEAM_MEMBER_LIMIT = 1;

export function creatorTeamMemberLimit(creatorMembership: string | null | undefined): number | null {
  return creatorMembership === "pro" || creatorMembership === "premium" ? null : STANDARD_PLAN_TEAM_MEMBER_LIMIT;
}

const LEVEL_RANK: Record<PermissionLevel, number> = { none: 0, view: 1, manage: 2 };

export function meetsCreatorLevel(actual: PermissionLevel, minLevel: PermissionLevel) {
  return LEVEL_RANK[actual] >= LEVEL_RANK[minLevel];
}

// True when `target` grants nothing `actor` doesn't already hold — used so a
// team member can't hand out (or take) more access than their own role has.
export function creatorPermissionsWithin(actor: CreatorRolePermissions, target: CreatorRolePermissions) {
  return CREATOR_PERMISSION_AREAS.every((a) => LEVEL_RANK[target[a.id]] <= LEVEL_RANK[actor[a.id]]);
}
