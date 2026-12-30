"use client";

import { useState, type ComponentProps } from "react";

type Props = Omit<ComponentProps<"img">, "src" | "alt"> & {
  src?: string | null;
  alt: string;
  fallback?: string;
};

/** Public and uploaded artwork can be served from different CDNs. Keep the
 * intended aspect ratio and the event identity when either file is missing. */
export default function Artwork({ src, alt, fallback, className, loading = "lazy", ...props }: Props) {
  const [failed, setFailed] = useState<string[]>([]);
  const image = [src, fallback].find((url) => url && !failed.includes(url));
  if (!image) {
    return (
      <span role="img" aria-label={alt} className={`art-monogram ${className ?? ""}`}>
        {alt.trim().slice(0, 1).toUpperCase()}
      </span>
    );
  }
  const markFailed = () => setFailed((urls) => urls.includes(image) ? urls : [...urls, image]);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img key={image} {...props} className={className} src={image} alt={alt} loading={loading} decoding="async"
      ref={(node) => {
        // An above-the-fold image can fail before React attaches onError.
        if (node?.complete && node.naturalWidth === 0) markFailed();
      }}
      onError={markFailed} />
  );
}
