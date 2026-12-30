"use client";

import { useMemo } from "react";
import { normalizeCreatorPermissions } from "./creator-roles";
import { useWorkspaceContext } from "./useWorkspaceContext";

export function useCreatorPermissions() {
  const { context, loading, unavailable } = useWorkspaceContext();
  const permissions = useMemo(() => context?.type === "creator-team"
    ? normalizeCreatorPermissions(context.permissions) : null, [context]);
  return { permissions, loading, unavailable, isTeamMember: permissions !== null, creatorName: context?.creatorName ?? null };
}
