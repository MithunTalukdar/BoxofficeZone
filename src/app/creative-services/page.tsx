import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CreativeServicesClient from "./CreativeServicesClient";

export const metadata: Metadata = {
  title: "Get Your Own Design — BoxOfficeZone Creative Services",
  description:
    "Box Office Zone helps festival organizers and creators build a professional visual identity with custom branding, logos, promotional assets, videos, and websites.",
};

export default function CreativeServicesPage() {
  return (
    <>
      <Navbar />
      <CreativeServicesClient />
      <Footer />
    </>
  );
}
