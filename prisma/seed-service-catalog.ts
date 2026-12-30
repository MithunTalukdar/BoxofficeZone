import "dotenv/config";
import { prisma } from "../src/lib/auth";

/**
 * Seeds the Design Services catalog (categories + services) that used to be
 * hardcoded in DesignServicesPanel.tsx / OrgDesignServicesPanel.tsx, now that
 * it's admin-managed. Safe to re-run — upserts by stable key/slug.
 */

const CATEGORIES = [
  { key: "identity", label: "Brand Identity", description: "Logo & complete brand system", iconName: "BadgeCheck", color: "#0177cf", order: 0 },
  { key: "visual", label: "Visual Assets", description: "Posters, banners & print", iconName: "Image", color: "#a855f7", order: 1 },
  { key: "digital", label: "Digital & Video", description: "Website & promo videos", iconName: "Video", color: "#f59e0b", order: 2 },
];

type SeedService = {
  slug: string;
  categoryKey: string;
  title: string;
  tagline: string;
  description: string;
  deliverables: string[];
  turnaround: string;
  priceFrom: number;
  color: string;
  recommended?: boolean;
  audience: "creator" | "organizer";
  order: number;
};

const CREATOR_SERVICES: SeedService[] = [
  {
    slug: "brand-kit-creator", categoryKey: "identity", audience: "creator", order: 0,
    title: "Brand Kit",
    tagline: "Complete visual identity for your creative work",
    description: "A full brand system built for you as a creator — color palette, type hierarchy, logo variants, icon mark, usage guidelines, and branded templates. Everything needed to look world-class, consistently.",
    deliverables: ["Primary + secondary logo", "Color palette (HEX / RGB / CMYK)", "Typography system", "Brand guidelines PDF", "Social media templates", "Email header templates"],
    turnaround: "7–10 business days", priceFrom: 249, color: "#0177cf", recommended: true,
  },
  {
    slug: "logo-design-creator", categoryKey: "identity", audience: "creator", order: 1,
    title: "Logo Design",
    tagline: "A distinctive mark for your studio or brand",
    description: "A custom logo designed to capture your creative identity — delivered as a scalable vector in all variants. We explore multiple directions before arriving at the definitive mark.",
    deliverables: ["3 initial concepts", "Primary logo (vector)", "Dark & light variants", "Icon / monogram mark", "PNG + SVG + EPS files", "1 round of revisions"],
    turnaround: "5–7 business days", priceFrom: 129, color: "#1cac78",
  },
  {
    slug: "poster-art-creator", categoryKey: "visual", audience: "creator", order: 2,
    title: "Poster & Key Art",
    tagline: "Cinematic artwork that commands attention",
    description: "Film posters and key art designed for print and digital — from official selection laurels to theatrical one-sheets. Built at print resolution, ready for both web and large-format output.",
    deliverables: ["A2 / A3 poster (print-ready)", "Digital social variant", "Official selection badge", "Award laurel graphic", "Web-optimized exports", "Source file included"],
    turnaround: "3–5 business days", priceFrom: 89, color: "#a855f7", recommended: true,
  },
  {
    slug: "covers-banners-creator", categoryKey: "visual", audience: "creator", order: 3,
    title: "Cover Photos & Banners",
    tagline: "Branded visuals for every platform",
    description: "Professional cover imagery and banners sized for every surface — Facebook, Instagram, X, YouTube, LinkedIn, email headers, and press kits. One shoot, every format covered.",
    deliverables: ["Social cover set (6 platforms)", "Email header banner", "Website hero banner", "Press kit header", "YouTube channel art", "All formats + sizes"],
    turnaround: "3–4 business days", priceFrom: 69, color: "#6083c4",
  },
  {
    slug: "promo-video-creator", categoryKey: "digital", audience: "creator", order: 4,
    title: "Promotional Video",
    tagline: "Short-form cinematic reels for your project",
    description: "Teasers, behind-the-scenes reels, festival-run announcement clips, and award highlight reels — crafted in your aesthetic, optimized for social and web.",
    deliverables: ["30s + 60s versions", "Landscape + portrait cuts", "Social Story format", "Branded intro / outro", "Logo watermark integrated", "MP4 + web-optimized"],
    turnaround: "5–8 business days", priceFrom: 199, color: "#e22635",
  },
  {
    slug: "creator-website-creator", categoryKey: "digital", audience: "creator", order: 5,
    title: "Creator / Portfolio Website",
    tagline: "A custom site for your body of work",
    description: "A complete portfolio website — project showcase, bio & press page, awards & laurels, contact form, and reel embeds. Built responsive, fast, and easy to update yourself.",
    deliverables: ["Up to 6 pages", "Project showcase grid", "Awards / laurels section", "Press & bio page", "Mobile responsive", "CMS so you can self-edit"],
    turnaround: "10–14 business days", priceFrom: 399, color: "#f59e0b", recommended: true,
  },
  {
    slug: "merch-print-creator", categoryKey: "visual", audience: "creator", order: 6,
    title: "Merch & Print",
    tagline: "Look-books, lookbooks, cards & more",
    description: "Press kits, business cards, lookbooks, screening invitations, and any branded print collateral — all delivered print-ready at exact supplier specs.",
    deliverables: ["Press kit layout", "Business card design", "Screening invitation", "Lookbook / EPK layout", "Print-ready PDF files", "Supplier spec sheet"],
    turnaround: "4–6 business days", priceFrom: 99, color: "#0d9488",
  },
];

const ORGANIZER_SERVICES: SeedService[] = [
  {
    slug: "brand-kit-organizer", categoryKey: "identity", audience: "organizer", order: 0,
    title: "Brand Kit",
    tagline: "Complete visual identity system",
    description: "A full brand system built for your festival — color palette, type hierarchy, logo variants, icon mark, usage guidelines, and branded templates. Everything needed to look world-class, consistently.",
    deliverables: ["Primary + secondary logo", "Color palette (HEX / RGB / CMYK)", "Typography system", "Brand guidelines PDF", "Social media templates", "Email header templates"],
    turnaround: "7–10 business days", priceFrom: 299, color: "#0177cf", recommended: true,
  },
  {
    slug: "logo-design-organizer", categoryKey: "identity", audience: "organizer", order: 1,
    title: "Logo Design",
    tagline: "Distinctive mark for your festival",
    description: "A custom logo designed to capture the essence of your festival — delivered as a scalable vector in all variants. We explore multiple directions before arriving at the definitive mark.",
    deliverables: ["3 initial concepts", "Primary logo (vector)", "Dark & light variants", "Icon / monogram mark", "PNG + SVG + EPS files", "1 round of revisions"],
    turnaround: "5–7 business days", priceFrom: 149, color: "#1cac78",
  },
  {
    slug: "poster-art-organizer", categoryKey: "visual", audience: "organizer", order: 2,
    title: "Poster & Key Art",
    tagline: "Cinematic artwork that commands attention",
    description: "Festival posters and key art designed for print and digital — from official selection laurels to theatrical one-sheets. Built at print resolution, ready for both web and large-format output.",
    deliverables: ["A2 / A3 poster (print-ready)", "Digital social variant", "Official selection badge", "Jury award graphic", "Web-optimized exports", "Source file included"],
    turnaround: "3–5 business days", priceFrom: 99, color: "#a855f7",
  },
  {
    slug: "covers-banners-organizer", categoryKey: "visual", audience: "organizer", order: 3,
    title: "Cover Photos & Banners",
    tagline: "Branded visuals for every platform",
    description: "Professional cover imagery and banners sized for every surface — Facebook, Instagram, X, YouTube, LinkedIn, email headers, and press kits. One shoot, every format covered.",
    deliverables: ["Social cover set (6 platforms)", "Email header banner", "Website hero banner", "Press kit header", "YouTube channel art", "All formats + sizes"],
    turnaround: "3–4 business days", priceFrom: 79, color: "#6083c4",
  },
  {
    slug: "promo-video-organizer", categoryKey: "digital", audience: "organizer", order: 4,
    title: "Promotional Video",
    tagline: "Short-form cinematic reels",
    description: "Announcement trailers, submission open reels, festival atmosphere montages, and award highlight reels — crafted in your brand aesthetic, optimized for social and web.",
    deliverables: ["30s + 60s versions", "Landscape + portrait cuts", "Social Story format", "Branded intro / outro", "Logo watermark integrated", "MP4 + web-optimized"],
    turnaround: "5–8 business days", priceFrom: 249, color: "#e22635", recommended: true,
  },
  {
    slug: "festival-website-organizer", categoryKey: "digital", audience: "organizer", order: 5,
    title: "Festival Website",
    tagline: "Custom site for your festival",
    description: "A complete festival website — submission forms, schedule & lineup, jury profiles, sponsor section, ticket integration, results archive, and press page. Built responsive and fast.",
    deliverables: ["Up to 8 pages", "Submission form integration", "Schedule / lineup page", "Jury & awards section", "Mobile responsive", "CMS so you can self-edit"],
    turnaround: "14–21 business days", priceFrom: 499, color: "#f59e0b",
  },
  {
    slug: "merch-print-organizer", categoryKey: "visual", audience: "organizer", order: 6,
    title: "Merch & Print",
    tagline: "Programs, lanyards, certificates & more",
    description: "Festival programs, badge lanyards, official certificates, tote bag artwork, stage backdrops, and any branded print collateral — all delivered print-ready at exact supplier specs.",
    deliverables: ["Program / booklet layout", "Certificate template", "Lanyard / badge design", "Backdrop / banner design", "Print-ready PDF files", "Supplier spec sheet"],
    turnaround: "4–6 business days", priceFrom: 129, color: "#0d9488",
  },
];

async function main() {
  const categoryIds = new Map<string, string>();

  for (const cat of CATEGORIES) {
    const row = await prisma.serviceCategory.upsert({
      where: { key: cat.key },
      update: {
        label: cat.label,
        description: cat.description,
        iconName: cat.iconName,
        color: cat.color,
        order: cat.order,
      },
      create: {
        key: cat.key,
        label: cat.label,
        description: cat.description,
        iconName: cat.iconName,
        color: cat.color,
        audience: "both",
        order: cat.order,
      },
    });
    categoryIds.set(cat.key, row.id);
  }

  for (const svc of [...CREATOR_SERVICES, ...ORGANIZER_SERVICES]) {
    const categoryId = categoryIds.get(svc.categoryKey);
    if (!categoryId) throw new Error(`Unknown category key: ${svc.categoryKey}`);

    await prisma.service.upsert({
      where: { slug: svc.slug },
      update: {
        categoryId,
        title: svc.title,
        tagline: svc.tagline,
        description: svc.description,
        deliverables: svc.deliverables,
        turnaround: svc.turnaround,
        priceFrom: svc.priceFrom,
        color: svc.color,
        recommended: svc.recommended ?? false,
        audience: svc.audience,
        order: svc.order,
      },
      create: {
        slug: svc.slug,
        categoryId,
        title: svc.title,
        tagline: svc.tagline,
        description: svc.description,
        deliverables: svc.deliverables,
        turnaround: svc.turnaround,
        priceFrom: svc.priceFrom,
        color: svc.color,
        recommended: svc.recommended ?? false,
        audience: svc.audience,
        order: svc.order,
      },
    });
  }

  console.log(`Seeded ${CATEGORIES.length} categories and ${CREATOR_SERVICES.length + ORGANIZER_SERVICES.length} services.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
