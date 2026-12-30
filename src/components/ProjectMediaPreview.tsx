"use client";

import Image from "next/image";
import { useState } from "react";
import { projectMediaLink } from "@/lib/project-media-link";

export function ProjectMediaPreview({ link, title, autoPlay = false }: { link: string; title: string; autoPlay?: boolean }) {
  const media = projectMediaLink(link);
  const [failedLink, setFailedLink] = useState("");
  if (!media) return <p role="alert" className="p-4 text-sm text-white">This media link is unavailable.</p>;
  const { href, src, provider, kind } = media;
  const fail = () => setFailedLink(link);
  const external = kind === "external" || failedLink === link;
  const hosted = provider === "BoxOfficeZone";
  let frameSrc = src;
  if (autoPlay && (hosted || provider === "Vimeo" || provider === "YouTube") && kind === "frame") {
    const player = new URL(src);
    player.searchParams.set("autoplay", hosted ? "true" : "1");
    player.searchParams.set(provider === "YouTube" ? "mute" : "muted", hosted ? "true" : "1");
    if (provider === "YouTube") player.searchParams.set("rel", "0");
    frameSrc = player.href;
  }
  return (
    <div className="flex h-full w-full min-h-0 flex-col bg-slate-950 text-white">
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto">
        {external ? (
          <p className="p-3 text-center text-xs leading-relaxed text-slate-200">
            {hosted ? "Preview unavailable. Please try again." : "Open the original link. If access is restricted, ask the owner for viewing permission."}
          </p>
        ) : kind === "frame" ? (
          <iframe title={title + " · " + provider} src={frameSrc} className="h-full w-full border-0"
            referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen />
        ) : kind === "audio" ? (
          <audio aria-label={title} controls preload="none" className="w-full" src={src} onError={fail} />
        ) : kind === "image" ? (
          <Image unoptimized width={1280} height={720} src={src} alt={title} className="h-full w-full object-contain" onError={fail} />
        ) : (
          <video autoPlay={autoPlay} aria-label={title} controls playsInline src={src} className="h-full w-full object-contain" onError={fail} />
        )}
      </div>
      {!hosted && (
        <div className="flex flex-wrap items-center justify-between gap-1 bg-slate-900 px-3 py-2 text-xs">
          <span className="text-slate-300">{provider}</span>
          <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-violet-200 underline underline-offset-2 hover:text-white">Open original link</a>
        </div>
      )}
    </div>
  );
}

export function ProjectMediaHelp() {
  return (
    <details className="mb-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
      <summary className="cursor-pointer font-semibold text-violet-800 dark:text-violet-200">Embedding and access guide</summary>
      <ul className="mt-2 list-disc space-y-2 rounded-xl border border-slate-200 px-6 py-3 dark:border-white/15">
        <li>For Vimeo, YouTube or Wistia, paste the full sharing URL and allow embedding on BoxOfficeZone. Keep Vimeo’s private link suffix intact.</li>
        <li>For SoundCloud or Audiomack, paste the track URL. For Bandcamp, use the player URL from the embed settings. Share only work you have permission to share.</li>
        <li>Use a viewer link for Google Drive, Dropbox or OneDrive. Some files open in a separate tab. Paste a URL without any HTML or account credentials.</li>
        <li>Try the link as a reviewer. If playback is blocked, check access, link expiry and embedding permissions at the source. Viewing and download permissions are separate.</li>
      </ul>
      <a className="mt-2 inline-block font-semibold text-violet-800 underline dark:text-violet-200" href="/help/project-media" target="_blank" rel="noopener noreferrer">Read the embedding guidelines (opens in a new tab)</a>
    </details>
  );
}
