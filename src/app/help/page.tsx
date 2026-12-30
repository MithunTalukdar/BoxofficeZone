import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import HelpCenterClient from "@/components/help/HelpCenterClient";

export const metadata: Metadata = {
  title: "Help Center / FAQ | BoxOfficeZone",
  description:
    "Frequently asked questions, video/audio embedding instructions, DCP specifications and support resources for BoxOfficeZone.",
};

export default function HelpCenterPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <HelpCenterClient />
      </main>
      <Footer />
    </>
  );
}
