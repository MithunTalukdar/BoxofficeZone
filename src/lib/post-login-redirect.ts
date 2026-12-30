// Same-origin-path check for a `redirect` query param — must start with a
// single "/" (not "//", which browsers treat as protocol-relative) and carry
// no scheme, so it can never bounce a user off-site.
export function isSafeRelativePath(path: string | null | undefined): path is string {
  if (!path) return false;
  if (!path.startsWith("/") || path.startsWith("//")) return false;
  if (/^\/\\/.test(path)) return false;
  return true;
}

export type PostLoginUser = {
  isAdmin?: boolean | null;
  hasJudgeAccess?: boolean | null;
  hasOrganizerAccount?: boolean | null;
  hasOrganizerTeamAccess?: boolean | null;
};

export function resolvePostLoginRedirect(user: PostLoginUser, preferredRedirect?: string | null): string {
  if (isSafeRelativePath(preferredRedirect)) return preferredRedirect;
  if (user.isAdmin) return "/admin";
  if (user.hasJudgeAccess) return "/judge-dashboard";
  if (user.hasOrganizerAccount || user.hasOrganizerTeamAccess) return "/organizer-dashboard";
  return "/creator-dashboard";
}
