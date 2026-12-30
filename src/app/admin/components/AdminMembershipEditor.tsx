"use client";

import MembershipDurationPicker, { type Plan, type MembershipDuration } from "./MembershipDurationPicker";

// Admin panel's membership tier picker for a single creator or organizer
// account. Grants a real, expiring MembershipSubscription row via
// /api/v1/admin/users/[userId]/membership instead of just overwriting the
// cached tier label (see MembershipDurationPicker for the shared UI/duration
// prompt).
export default function AdminMembershipEditor({
  userId,
  role,
  currentPlan,
  disabled,
  onChanged,
  className,
}: {
  userId: string;
  role: "creator" | "organizer";
  currentPlan: string;
  disabled?: boolean;
  onChanged: (planId: string) => void;
  className?: string;
}) {
  const submit = async (planId: Plan, opts?: { duration?: MembershipDuration; expiresAt?: string }) => {
    const res = await fetch(`/api/v1/admin/users/${userId}/membership`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role, planId, ...opts }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) return { ok: false, error: json?.error?.message };
    onChanged(planId);
    return { ok: true };
  };

  return (
    <MembershipDurationPicker
      currentPlan={currentPlan}
      disabled={disabled}
      onSubmit={submit}
      className={className}
    />
  );
}
