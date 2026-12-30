import { Suspense } from "react";
import { ListingSkeleton, PanelSkeleton } from "@/components/Skeletons";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RefundRequestClient from "./RefundRequestClient";

export const metadata = { title: "Request a Refund — BoxOfficeZone" };

export default function RefundRequestPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-black">
      <Navbar />
      <Suspense fallback={<div className="pt-32 pb-16 px-4"><PanelSkeleton /></div>}>
        <RefundRequestClient />
      </Suspense>
      <Footer />
    </div>
  );
}
