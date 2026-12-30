import { hasConfiguredDatabase } from "@/lib/db-configured";
import { prisma } from "@/lib/auth";
import { testimonialsData, type Testimonial, type TestimonialTranslations } from "@/lib/testimonials";

export async function getTestimonials(): Promise<Testimonial[]> {
  if (!hasConfiguredDatabase()) return testimonialsData;
  try {
    const rows = await prisma.testimonial.findMany({ orderBy: { order: "asc" } });
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      role: r.role,
      location: r.location,
      image: r.image,
      quote: r.quote,
      targetLabel: r.targetLabel,
      targetValue: r.targetValue,
      category: r.category as Testimonial["category"],
      iconType: r.iconType as Testimonial["iconType"],
      rating: r.rating ?? undefined,
      featured: r.featured,
      isOnHome: r.isOnHome,
      translations: (r.translations as TestimonialTranslations | null) ?? undefined,
    }));
  } catch {
    return testimonialsData;
  }
}

export async function getHomeTestimonials(): Promise<Testimonial[]> {
  const all = await getTestimonials();
  return all.filter((t) => t.isOnHome);
}
