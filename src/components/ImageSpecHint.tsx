import { imageSpecHint, type ImageSpec } from "@/lib/image-upload";

// The standard "JPG, PNG, WEBP · 400×400px (1:1) recommended · Max 1MB" line
// shown under an image upload control. Pass a preset from IMAGE_SPECS (or an
// overridden copy of one); className replaces the default styling when a
// spot needs different spacing or alignment.
export default function ImageSpecHint({ spec, className }: { spec?: ImageSpec; className?: string }) {
  return <p className={className ?? "text-[10px] text-slate-400 mt-0.5"}>{imageSpecHint(spec)}</p>;
}
