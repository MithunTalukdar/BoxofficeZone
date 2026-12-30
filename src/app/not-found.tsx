import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Page Not Found — BoxOfficeZone",
  description: "The page you're looking for doesn't exist or may have been moved.",
};

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main className="account-page min-h-screen flex items-center justify-center px-6 py-24 bg-slate-50 dark:bg-black">
        <div className="max-w-lg w-full text-center">
          <p className="font-serif text-[7rem] sm:text-[9rem] leading-none font-bold bg-gradient-to-br from-primary to-primary-dark bg-clip-text text-transparent">
            404
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-2 mb-3">
            This page took an early exit.
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">
            The page you&apos;re looking for doesn&apos;t exist, was moved, or the link may be broken.
            Let&apos;s get you back on track.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/" className="btn-red text-sm px-6 py-3 font-bold w-full sm:w-auto">
              Back to Home
            </Link>
            <Link
              href="/festivals"
              className="px-6 py-3 rounded-lg text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 transition-all w-full sm:w-auto"
            >
              Browse Festivals
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
