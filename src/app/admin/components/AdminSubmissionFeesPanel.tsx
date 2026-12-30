"use client";

import AdminFeeSettingsPanel, { type FeeConfig } from "./AdminFeeSettingsPanel";

const CONFIG: FeeConfig = {
  heading: "Submission Fees",
  intro: "The BoxOfficeZone fee on paid submissions — always borne by the organizer, never charged to the creator. Default rate per plan, plus per-organizer custom rates.",
  perPlanHeading: "Submission Fee by Plan",
  perPlanNote: "Taken from the organizer's share of every paid submission, unless they have a custom rate below.",
  standardNote: "No paid submissions on this plan.",
  perOrgHeading: "Per-Organizer Submission Fee",
  overrideBlockedNote: "Standard organizers can't charge submission fees — upgrade their plan first.",
  feeEndpoint: "/api/v1/admin/finance/submission-fee",
  overridesEndpoint: "/api/v1/admin/finance/organizer-submission-overrides",
};

export default function AdminSubmissionFeesPanel() {
  return <AdminFeeSettingsPanel config={CONFIG} />;
}
