import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import GrowWithBOZClient from "./GrowWithBOZClient";

export const metadata: Metadata = {
  title: "Grow With Box Office Zone — Visibility & Marketing for Festivals and Creators",
  description:
    "Discover the powerful visibility and promotion ecosystem inside Box Office Zone. Spotlight placements, homepage featuring, sponsored visibility, and membership tools designed to help festival organizers and creators reach larger audiences and grow faster.",
};

export default function GrowPage() {
  return (
    <>
      <Navbar />
      <GrowWithBOZClient />
      <Footer />
    </>
  );
}
