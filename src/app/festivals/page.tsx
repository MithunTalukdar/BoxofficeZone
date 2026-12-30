import type { Metadata } from "next";
import FestivalsPageClient from "./components/FestivalsPageClient";

export const metadata: Metadata = {
  title: "Festivals — Discover & Submit | BoxOfficeZone",
  description:
    "Browse thousands of film festivals, screenwriting contests, music festivals and more. Filter by genre, category, status and submit your work today.",
};

export default function FestivalsPage() {
  return <FestivalsPageClient />;
}
