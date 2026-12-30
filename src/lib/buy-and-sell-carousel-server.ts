import { hasConfiguredDatabase } from "@/lib/db-configured";
import { prisma } from "@/lib/auth";

// Shown until the admin uploads their own images (BuyAndSellCarouselImage
// starts empty) — same stock photos the carousel always used, just no
// longer hardcoded into the page component.
export const DEFAULT_BUY_AND_SELL_CAROUSEL_IMAGES = [
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1482575832494-771f74bf6857?auto=format&fit=crop&w=1200&q=80",
];

export async function getBuyAndSellCarouselImages(): Promise<string[]> {
  if (!hasConfiguredDatabase()) return DEFAULT_BUY_AND_SELL_CAROUSEL_IMAGES;
  try {
    const rows = await prisma.buyAndSellCarouselImage.findMany({ orderBy: { order: "asc" } });
    if (rows.length === 0) return DEFAULT_BUY_AND_SELL_CAROUSEL_IMAGES;
    return rows.map((r) => r.image);
  } catch {
    return DEFAULT_BUY_AND_SELL_CAROUSEL_IMAGES;
  }
}
