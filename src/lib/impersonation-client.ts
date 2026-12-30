"use client";

// Thin wrapper around the custom betterAuth impersonation plugin's
// endpoints (src/lib/auth-impersonation-plugin.ts), mounted under the
// standard auth catch-all route.
type ImpersonationResult = { ok: true } | { ok: false; message: string };

async function callImpersonationEndpoint(path: "start" | "stop", body?: Record<string, unknown>): Promise<ImpersonationResult> {
  const res = await fetch(`/api/auth/impersonate/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // Always send a JSON body, even for /stop (which takes no fields) —
    // an empty body with a JSON Content-Type makes better-auth's request
    // parser choke and return 400 before the handler ever runs.
    body: JSON.stringify(body ?? {}),
  });
  if (res.ok) return { ok: true };
  const json = await res.json().catch(() => null);
  return { ok: false, message: json?.message || "Something went wrong." };
}

export function startImpersonation(userId: string) {
  return callImpersonationEndpoint("start", { userId });
}

export function stopImpersonation() {
  return callImpersonationEndpoint("stop");
}
