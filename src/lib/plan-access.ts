export const features = ["design-services", "api-webhooks", "integration"] as const;
export const plans = ["free", "pro", "premium"] as const;
export const roles = ["creator", "organizer"] as const;
export type Feature = typeof features[number];
export type Plan = typeof plans[number];
export type Workspace = typeof roles[number];
export type Rule = { role: Workspace; plan: Plan; feature: Feature; enabled: boolean };

export function eligible(plan: Plan, feature: Feature) {
  return feature === "design-services" || plan === "premium";
}

export function planTools(role: Workspace, plan: Plan, rows: readonly { role: string; plan: string; feature: string; enabled: boolean }[]) {
  return features.filter(feature => eligible(plan, feature) &&
    !rows.some(row => row.role === role && row.plan === plan && row.feature === feature && !row.enabled));
}
