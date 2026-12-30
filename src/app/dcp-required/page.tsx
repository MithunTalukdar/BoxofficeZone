import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Film, HardDrive, Lock, AlertCircle, Monitor } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "DCP Required — Technical Guide | BoxOfficeZone",
  description:
    "General technical overview of Digital Cinema Package (DCP) standards, resolutions, audio specs, KDM encryption and festival delivery checklists.",
};

const CORE_SPECS = [
  { label: "Standard", value: "SMPTE ST 429 (recommended for modern cinemas) or legacy Interop DCP" },
  { label: "Video Codec & Wrapper", value: "JPEG 2000 inside MXF containers (XYZ 12-bit color space, up to 250 Mbps)" },
  { label: "Resolution", value: "2K (2048×1080 container — Flat 1998×1080 / Scope 2048×858) or 4K (4096×2160)" },
  { label: "Frame Rate", value: "24 fps (standard theatrical); confirm 25/30 fps support with the venue before encoding" },
  { label: "Audio", value: "Uncompressed PCM WAV, 48 kHz / 24-bit, discrete 5.1 surround (L/R/C/LFE/Ls/Rs) or Stereo" },
  { label: "Subtitles / Captions", value: "XML (Interop) or SMPTE timed-text XML/PNG subtitles — test burned-in vs soft-sub preference" },
];

const DELIVERY_CHECKLIST = [
  "Test the finished DCP in a theatrical environment (or certified DCP player) before festival submission or dispatch.",
  "Confirm whether the festival requires an unencrypted DCP or an encrypted DCP with KDM (Key Delivery Message).",
  "If encrypted, gather each screening server's exact certificate and issue KDMs covering full testing + screening windows.",
  "Use a formatted hard drive approved by the festival (typically EXT2/EXT3/NTFS — confirm with the venue projectionist).",
  "Label the physical drive clearly with Project Title, Format (2K/4K), Aspect Ratio (Flat/Scope), Frame Rate, Audio Layout and Runtime.",
  "Follow the Digital Cinema Naming Convention (DCNC) for the CPL title so projectionists can identify versions accurately.",
  "Include a backup H.264/ProRes screening file ONLY if the Festival Organizer explicitly permits fallback formats.",
];

export default function DcpRequiredPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-50 px-4 pb-24 pt-28 text-slate-900 dark:bg-slate-950 dark:text-white">
        <article className="mx-auto max-w-4xl space-y-8">
          <header className="space-y-4">
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-violet-700 dark:text-violet-300">
              <Film className="h-4 w-4" /> Theatrical Screening Standard
            </p>
            <h1 className="font-serif text-3xl font-black tracking-tight sm:text-4xl">
              DCP Required — Creator &amp; Festival Guide
            </h1>
            <p className="text-sm sm:text-base leading-7 text-slate-700 dark:text-slate-300">
              A <strong>Digital Cinema Package (DCP)</strong> is the standard collection of digital files used by cinemas and physical festivals to screen motion pictures with calibrated picture, sound and optional encryption.
            </p>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs sm:text-sm text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100 flex gap-3">
              <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300 mt-0.5" />
              <p>
                <strong>Important:</strong> Exact technical specifications, drive formats and shipping deadlines vary by festival and cinema server. This page provides general industry reference guidance — always confirm final exhibition requirements directly with your Festival Organizer.
              </p>
            </div>
          </header>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm dark:border-white/10 dark:bg-slate-900/70 space-y-5">
            <h2 className="flex items-center gap-2 text-xl font-black">
              <Monitor className="h-5 w-5 text-violet-600 dark:text-violet-400" />
              Core Technical Specifications
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {CORE_SPECS.map((spec) => (
                <div
                  key={spec.label}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-slate-800/50"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                    {spec.label}
                  </p>
                  <p className="mt-1.5 text-sm leading-6 text-slate-700 dark:text-slate-200">
                    {spec.value}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/70 space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-black">
                <Lock className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                Unencrypted vs Encrypted (KDM)
              </h2>
              <p className="text-sm leading-6 text-slate-700 dark:text-slate-300">
                Many festivals accept <strong>unencrypted DCPs</strong> for short programs and fast venue turnaround. Encrypted DCPs protect feature screenings using a time-locked <strong>Key Delivery Message (KDM)</strong> tied to a specific cinema server certificate.
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-slate-900/70 space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-black">
                <HardDrive className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                Submission vs Screening Copy
              </h2>
              <p className="text-sm leading-6 text-slate-700 dark:text-slate-300">
                For initial judging on BoxOfficeZone, creators normally upload a streaming video or share a supported link (Vimeo, YouTube, Wistia). A theatrical DCP is usually requested only after a project is officially selected for physical screening.
              </p>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm dark:border-white/10 dark:bg-slate-900/70 space-y-4">
            <h2 className="text-xl font-black">Pre-Delivery Checklist</h2>
            <ul className="space-y-3">
              {DELIVERY_CHECKLIST.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm leading-6 text-slate-700 dark:text-slate-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-1" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-violet-200 bg-violet-50/70 p-6 dark:border-violet-500/30 dark:bg-violet-500/10">
            <div>
              <h2 className="text-base font-black">Need help preparing your files?</h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                Check our embedding &amp; direct upload guide or contact BoxOfficeZone support.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/help/project-media"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:border-violet-400 dark:border-white/15 dark:bg-slate-900 dark:text-slate-100"
              >
                Video &amp; Embed Guide
              </Link>
              <Link href="/contact" className="btn-red rounded-xl px-4 py-2.5 text-xs font-bold">
                Contact Support
              </Link>
            </div>
          </section>
        </article>
      </main>
      <Footer />
    </>
  );
}
