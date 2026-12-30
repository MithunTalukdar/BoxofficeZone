"use client";

import LogoButtonsGallery from "@/components/creative/LogoButtonsGallery";

export default function OrgSubmissionBrandingPanel() {
  return <LogoButtonsGallery membershipEndpoint="/api/v1/organizer/membership" showSubmissionButtons />;
}
