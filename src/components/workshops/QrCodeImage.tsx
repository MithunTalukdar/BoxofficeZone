"use client";

import { useEffect, useState } from "react";
import { generateQrDataUrl } from "@/lib/workshops/pdf";

export default function QrCodeImage({
  value,
  size = 96,
  alt,
}: {
  value: string;
  size?: number;
  alt?: string;
}) {
  const [src, setSrc] = useState<string>("");

  useEffect(() => {
    let active = true;
    generateQrDataUrl(value)
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch(() => {
        if (active) setSrc("");
      });
    return () => {
      active = false;
    };
  }, [value]);

  if (!src) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-[10px] font-mono text-slate-500 dark:border-slate-700 dark:bg-slate-800"
      >
        QR…
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      width={size}
      height={size}
      alt={alt ?? `QR code for ${value}`}
      className="rounded-lg border border-slate-200 bg-white p-1 shadow-sm"
    />
  );
}
