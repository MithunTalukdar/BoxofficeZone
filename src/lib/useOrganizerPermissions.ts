"use client";

import { useMemo } from "react";
import { normalizePermissions } from "./organizer-roles";
import { useWorkspaceContext } from "./useWorkspaceContext";

export function useOrganizerPermissions() {
  const { context, loading, unavailable } = useWorkspaceContext();
  const permissions = useMemo(() => context?.type === "organizer-team"
    ? normalizePermissions(context.permissions) : null, [context]);
  return { permissions, loading, unavailable };
}
