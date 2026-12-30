import { hasConfiguredDatabase } from "@/lib/db-configured";
import Link from "next/link";
import { Award, CheckCircle2, XCircle } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CertificateDownloadButton from "@/components/workshops/CertificateDownloadButton";
import QrCodeImage from "@/components/workshops/QrCodeImage";
import { prisma } from "@/lib/auth";
import { getSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Verify Workshop Certificate | BoxOfficeZone",
};

export default async function VerifyWorkshopCertificatePage({
  params,
}: {
  params: Promise<{ certNumber: string }>;
}) {
  const { certNumber } = await params;
  const cert = hasConfiguredDatabase()
    ? await prisma.workshopCertificate.findUnique({
        where: { certificateNumber: certNumber.trim().toUpperCase() },
      })
    : null;

  const isValid = cert !== null && cert.revokedAt === null;

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-50 px-4 pb-24 pt-32 dark:bg-slate-950">
        <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 shadow-sm text-center space-y-5 dark:border-white/10 dark:bg-slate-900">
          <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${isValid ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300" : "bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-300"}`}>
            {isValid ? <CheckCircle2 className="h-8 w-8" /> : <XCircle className="h-8 w-8" />}
          </div>
          <h1 className="font-serif text-3xl font-black text-slate-900 dark:text-white">
            {isValid ? "Certificate Verified" : cert ? "Certificate Revoked" : "Certificate Not Found"}
          </h1>
          {cert ? (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row items-center gap-5 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-left text-sm dark:border-white/10 dark:bg-slate-800/60">
                <div className="flex-1 space-y-2">
                  <p className="inline-flex items-center gap-1.5 font-bold text-indigo-600 dark:text-indigo-400">
                    <Award className="h-4 w-4" /> {cert.certificateType}
                  </p>
                  <p><strong>Certificate Number:</strong> <span className="font-mono">{cert.certificateNumber}</span></p>
                  <p><strong>Participant:</strong> {cert.participantName}</p>
                  <p><strong>Workshop:</strong> {cert.workshopTitle}</p>
                  <p><strong>Provider / Instructor:</strong> {cert.providerName}</p>
                  <p><strong>Workshop Date:</strong> {cert.workshopDateLabel}</p>
                  <p><strong>Authorized Signature:</strong> {cert.authorizedSignature || cert.providerName}</p>
                  <p><strong>Issued On:</strong> {cert.issuedAt.toISOString().slice(0, 10)}</p>
                </div>
                {isValid && (
                  <div className="shrink-0 flex flex-col items-center gap-1.5">
                    <QrCodeImage
                      value={`${getSiteUrl()}/workshops/verify/${encodeURIComponent(cert.certificateNumber)}`}
                      size={112}
                      alt={`Verify ${cert.certificateNumber}`}
                    />
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Scan to Verify
                    </span>
                  </div>
                )}
              </div>
              {isValid && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <CertificateDownloadButton
                    certificateNumber={cert.certificateNumber}
                    participantName={cert.participantName}
                    workshopTitle={cert.workshopTitle}
                    providerName={cert.providerName}
                    workshopDateLabel={cert.workshopDateLabel}
                    certificateType={cert.certificateType}
                    authorizedSignature={cert.authorizedSignature || cert.providerName}
                    issuedDate={cert.issuedAt.toISOString().slice(0, 10)}
                  />
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-600 dark:text-slate-300">
              No BoxOfficeZone workshop certificate matched <span className="font-mono font-bold">{certNumber}</span>.
            </p>
          )}
          <Link href="/workshops" className="inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white dark:bg-indigo-600">
            Browse Workshops
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
