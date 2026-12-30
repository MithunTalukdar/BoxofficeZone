// Real asset catalog — every file actually sitting in /public. Shared
// between the "Use Logo & Buttons" download panel and the Ad/Poster
// Creator's insert-onto-canvas rail so both stay in sync with one list.

export const SUBMISSION_BUTTON_FILES = [
  "Submit Now Small Button1.png", "Submit Now Small Button2.png", "Submit Now Small Button3.png",
  "Submit Now Small Button4.png", "Submit Now Small Button5.png", "Submit Now Small Button6.png",
  "Submit On BoxOfficeZone Box Button1.png", "Submit On BoxOfficeZone Box Button2.png", "Submit On BoxOfficeZone Box Button3.png",
  "Submit On BoxOfficeZone Box Button4.png", "Submit On BoxOfficeZone Box Button5.png", "Submit On BoxOfficeZone Box Button6.png",
  "Submit on BoxOfficeZone One Line Button1.png", "Submit on BoxOfficeZone One Line Button2.png", "Submit on BoxOfficeZone One Line Button3.png",
  "Submit on BoxOfficeZone One Line Button4.png", "Submit on BoxOfficeZone One Line Button5.png", "Submit on BoxOfficeZone One Line Button6.png",
  "Submit on BoxOfficeZone Two Line Button1.png", "Submit on BoxOfficeZone Two Line Button2.png", "Submit on BoxOfficeZone Two Line Button3.png",
  "Submit on BoxOfficeZone Two Line Button4.png", "Submit on BoxOfficeZone Two Line Button5.png", "Submit on BoxOfficeZone Two Line Button6.png",
];

export const TICKET_BUTTON_FILES = [
  "Get Ticket at BoxOfficeZone One Line Button1.png", "Get Ticket at BoxOfficeZone One Line Button2.png", "Get Ticket at BoxOfficeZone One Line Button3.png",
  "Get Ticket at BoxOfficeZone One Line Button4.png", "Get Ticket at BoxOfficeZone One Line Button5.png", "Get Ticket at BoxOfficeZone One Line Button6.png",
  "Get Ticket at BoxOfficeZone Two Line Button1.png", "Get Ticket at BoxOfficeZone Two Line Button2.png", "Get Ticket at BoxOfficeZone Two Line Button3.png",
  "Get Ticket at BoxOfficeZone Two Line Button4.png", "Get Ticket at BoxOfficeZone Two Line Button5.png", "Get Ticket at BoxOfficeZone Two Line Button6.png",
  "Get Ticket Small Button1.png", "Get Ticket Small Button2.png", "Get Ticket Small Button3.png",
  "Get Ticket Small Button4.png", "Get Ticket Small Button5.png", "Get Ticket Small Button6.png",
  "Get Tickets at BoxOfficeZone Box Button1.png", "Get Tickets at BoxOfficeZone Box Button2.png", "Get Tickets at BoxOfficeZone Box Button3.png",
  "Get Tickets at BoxOfficeZone Box Button4.png", "Get Tickets at BoxOfficeZone Box Button5.png", "Get Tickets at BoxOfficeZone Box Button6.png",
];

// Static logo files — free to use regardless of plan. The Pro/Premium
// member badges used to live here too as hand-uploaded PNGs, but that meant
// they silently went stale the moment an admin changed the badge's icon,
// label, color, or custom image in the admin panel. They're now rendered
// live from that same config (see `getBrandKitAssets` below) instead.
export const BRAND_KIT_FILES = [
  "BoxOfficeZone Favicon.png",
  "BoxOfficeZone Logo 2D jpg.jpg",
  "BoxOfficeZone Logo 2D png.png",
  "BoxOfficeZone Logo 3D.png",
  "BoxOfficeZone Logo Brand .png",
  "BoxOfficeZone logo with brand name.png",
  "BoxOfficeZone Logo with text 2D1.png",
  "BoxOfficeZone Logo with text 2D2.png",
  "BoxOfficeZone Logo with text 2D3.png",
  "BoxOfficeZone Logo with text 2D4.png",
  "BoxOfficeZone Logo with text 2D5.png",
  "BoxOfficeZone Logo with text 2D6.png",
];

export function assetPath(folder: string, filename: string) {
  return `/${encodeURIComponent(folder)}/${encodeURIComponent(filename)}`;
}

export function niceName(filename: string) {
  return filename.replace(/\.(png|jpe?g|webp)$/i, "").trim();
}

export interface BrandKitAsset {
  key: string;
  name: string;
  src: string;
}

// Full brand-kit asset list: the static logo files, plus a "Pro Badge" /
// "Premium Badge" asset per plan the caller actually holds, rendered live
// from the admin-configured badge (icon/label/color, or a custom image) via
// /api/v1/membership-badges/[tier]/image — so this always matches what
// MembershipBadge.tsx renders everywhere else on the site, no separate
// artwork to keep in sync.
export function getBrandKitAssets(membership: "Pro" | "Premium" | undefined): BrandKitAsset[] {
  const logos: BrandKitAsset[] = BRAND_KIT_FILES.map((f) => ({ key: f, name: niceName(f), src: assetPath("Brand Kit", f) }));
  const badges: BrandKitAsset[] = [];
  if (membership === "Pro" || membership === "Premium") {
    badges.push({ key: "pro-badge", name: "Pro Badge", src: "/api/v1/membership-badges/pro/image" });
  }
  if (membership === "Premium") {
    badges.push({ key: "premium-badge", name: "Premium Badge", src: "/api/v1/membership-badges/premium/image" });
  }
  return [...logos, ...badges];
}
