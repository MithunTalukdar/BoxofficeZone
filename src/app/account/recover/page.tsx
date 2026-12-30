import type { Metadata } from "next";
import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RecoverAccountClient from "./RecoverAccountClient";

export const metadata: Metadata = {
  title: "Recover your account — BoxOfficeZone",
  robots: { index: false },
};

export default function RecoverAccountPage() {
  return (
    <>
      <Navbar />
      <Suspense fallback={null}>
        <RecoverAccountClient />
      </Suspense>
      <Footer />
    </>
  );
}
