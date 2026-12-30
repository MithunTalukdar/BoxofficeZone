import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ContactFormClient from "@/components/ContactFormClient";

export const metadata: Metadata = {
  title: "Contact Us | BoxOfficeZone",
  description:
    "Contact BoxOfficeZone support for creators, submitters, festival organizers, attendees, participants and buyers.",
};

export default function ContactPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
        <ContactFormClient />
      </main>
      <Footer />
    </>
  );
}
