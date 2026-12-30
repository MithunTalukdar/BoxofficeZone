"use client";

import { CREATIVE_FONT_OPTIONS } from "@/lib/fonts/creative-fonts";
import PosterAdCreator, { type PosterTemplate } from "@/components/creative/PosterAdCreator";
import { newElementId, type CanvasElement } from "@/components/canvas/CanvasEditor";

const TEMPLATES: PosterTemplate[] = [
  { id: "poster", label: "Festival Poster", w: 1080, h: 1440 },
  { id: "instagram", label: "Instagram Post", w: 1080, h: 1080 },
  { id: "banner", label: "Wide Banner", w: 1600, h: 900 },
  { id: "story", label: "Story / Reel", w: 1080, h: 1920 },
  { id: "cover", label: "Festival Cover Page", w: 1200, h: 400 },
  { id: "youtube-post", label: "YouTube Post", w: 1080, h: 1080 },
  { id: "youtube-thumbnail", label: "YouTube Thumbnail", w: 1280, h: 720 },
  { id: "linkedin", label: "LinkedIn", w: 1200, h: 627 },
  { id: "twitter", label: "Twitter", w: 1200, h: 675 },
];

function buildDefaultElements(w: number, h: number): CanvasElement[] {
  const cx = w / 2;
  // Generous widths (as a fraction of canvas width) with matching x offsets,
  // so wrapped text has real margin instead of overflowing the canvas edge —
  // a narrower box + long headline was clipping past x=0 before this.
  const centered = (widthFraction: number) => ({ x: cx - (w * widthFraction) / 2, width: w * widthFraction });
  return [
    { id: newElementId(), type: "text", ...centered(0.82), y: h * 0.07, rotation: 0, text: "OFFICIAL CALL FOR ENTRIES", fontFamily: CREATIVE_FONT_OPTIONS[1].value, fontSize: Math.round(w * 0.016), fill: "#94a3b8", bold: true, italic: false, underline: false, align: "center", letterSpacing: 3 },
    { id: newElementId(), type: "text", ...centered(0.9), y: h * 0.12, rotation: 0, text: "BERLIN INDIE FILM FESTIVAL", fontFamily: CREATIVE_FONT_OPTIONS[0].value, fontSize: Math.round(w * 0.044), fill: "#ffffff", bold: true, italic: false, underline: false, align: "center", letterSpacing: 1 },
    { id: newElementId(), type: "text", ...centered(0.85), y: h * 0.23, rotation: 0, text: "CELEBRATING INDEPENDENT CINEMA", fontFamily: CREATIVE_FONT_OPTIONS[1].value, fontSize: Math.round(w * 0.018), fill: "#f59e0b", bold: true, italic: false, underline: false, align: "center", letterSpacing: 2 },
    { id: newElementId(), type: "text", ...centered(0.75), y: h * 0.48, rotation: 0, text: "OCTOBER 12 - 18, 2026", fontFamily: CREATIVE_FONT_OPTIONS[0].value, fontSize: Math.round(w * 0.03), fill: "#ffffff", bold: true, italic: false, underline: false, align: "center", letterSpacing: 0 },
    { id: newElementId(), type: "text", ...centered(0.85), y: h * 0.79, rotation: 0, text: "SUBMISSIONS OPEN ON BOXOFFICEZONE", fontFamily: CREATIVE_FONT_OPTIONS[1].value, fontSize: Math.round(w * 0.02), fill: "#f59e0b", bold: true, italic: false, underline: false, align: "center", letterSpacing: 1 },
    { id: newElementId(), type: "text", ...centered(0.75), y: h * 0.85, rotation: 0, text: "SUBMIT YOUR FILM TODAY", fontFamily: CREATIVE_FONT_OPTIONS[1].value, fontSize: Math.round(w * 0.015), fill: "#64748b", bold: false, italic: false, underline: false, align: "center", letterSpacing: 1 },
  ];
}

export default function OrgAdCreatorPanel({ canManage = true }: { canManage?: boolean }) {
  return (
    <PosterAdCreator
      title="Poster & Ad Creator"
      subtitle="A free-form canvas — add text and images, drag to move, use the handles to resize or rotate, and double-click any text to edit it."
      templates={TEMPLATES}
      defaultTemplateId="poster"
      filenamePrefix="festival_ad"
      configEndpoint="/api/v1/organizer/ads/config"
      membershipEndpoint="/api/v1/organizer/membership"
      showSubmissionButtons
      showTicketButtons
      showBrandKit
      buildDefaultElements={buildDefaultElements}
      defaultBackground={{ mode: "gradient", color: "#000000", gradientFrom: "#000000", gradientTo: "#1e1402", image: null }}
      canManage={canManage}
    />
  );
}
