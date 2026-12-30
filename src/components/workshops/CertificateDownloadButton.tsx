"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { downloadWorkshopCertificatePdf } from "@/lib/workshops/pdf";

export default function CertificateDownloadButton({
  certificateNumber,
  participantName,
  workshopTitle,
  providerName,
  workshopDateLabel,
  certificateType,
  authorizedSignature,
  issuedDate,
}: {
  certificateNumber: string;
  participantName: string;
  workshopTitle: string;
  providerName: string;
  workshopDateLabel: string;
  certificateType: string;
  authorizedSignature: string;
  issuedDate: string;
}) {
  const [busy, setBusy] = useState(false);

  const handleDownload = async () => {
    setBusy(true);
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "https://boxofficezone.com";
      await downloadWorkshopCertificatePdf({
        certificateNumber,
        participantName,
        workshopTitle,
        providerName,
        workshopDateLabel,
        certificateType,
        authorizedSignature,
        issuedDate,
        verifyUrl: `${origin}/workshops/verify/${encodeURIComponent(certificateNumber)}`,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleDownload()}
      disabled={busy}
      className="btn-red inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
    >
      <Download className="h-4 w-4" />
      {busy ? "Generating PDF…" : "Download Certificate PDF"}
    </button>
  );
}
