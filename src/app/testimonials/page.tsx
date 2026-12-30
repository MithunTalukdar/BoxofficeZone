import { Metadata } from "next";
import TestimonialsPageClient from "./TestimonialsPageClient";
import { getTestimonials } from "@/lib/testimonials-server";

export const metadata: Metadata = {
  title: "Success Stories & Testimonials — BoxOfficeZone",
  description: "Read about the filmmakers, screenwriters, and festival organizers who made their mark globally using BoxOfficeZone.",
};

export default async function TestimonialsPage() {
  const testimonials = await getTestimonials();
  return <TestimonialsPageClient testimonials={testimonials} />;
}
