import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import UploadProjectClient from "../components/UploadProjectClient";

export const metadata: Metadata = {
  title: "Add Your Project — BoxOfficeZone",
  description:
    "Submit your project to BoxOfficeZone in three easy steps. Upload quick details, instant-verify your email, and launch your professional creator profile.",
};

export default function UploadProjectPage() {
  return (
    <>
      <Navbar />
      <UploadProjectClient />
      <Footer />
    </>
  );
}
