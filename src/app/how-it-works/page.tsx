import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import HowItWorksClient from "./HowItWorksClient";

export const metadata: Metadata = {
  title: "How It Works — BoxOfficeZone",
  description:
    "Discover how BoxOfficeZone connects Festival Organizers, Creators, and Audiences in one powerful ecosystem. Explore the full journey from creating a festival to winning awards.",
};

export default function HowItWorksPage() {
  return (
    <>
      <Navbar />
      <HowItWorksClient />
      <Footer />
    </>
  );
}
