"use client";

import LogoButtonsGallery from "@/components/creative/LogoButtonsGallery";

export default function CreatorLogoButtonsPanel() {
  return <LogoButtonsGallery membershipEndpoint="/api/v1/creator/membership" showSubmissionButtons={false} />;
}
