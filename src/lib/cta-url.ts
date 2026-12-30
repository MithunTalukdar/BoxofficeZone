// Admin-entered button links (e.g. DashboardBanner.ctaUrl). Accepts an empty
// value (= use the default link), a site path ("/tickets", "/festivals?x=1"),
// or an absolute http(s) URL. Rejects protocol-relative "//host" and any
// other scheme (javascript:, data:, …) so a link can't run script.
export function isValidCtaUrl(value: string): boolean {
  const v = value.trim();
  if (!v) return true;
  if (v.startsWith("/")) return !v.startsWith("//") && !v.startsWith("/\\");
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}
