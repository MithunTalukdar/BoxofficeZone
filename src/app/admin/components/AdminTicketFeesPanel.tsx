"use client";

import AdminFeeSettingsPanel, { type FeeConfig } from "./AdminFeeSettingsPanel";

const CONFIG: FeeConfig = {
  heading: "Ticket Fees",
  intro: "The BoxOfficeZone fee on paid ticket sales — the default rate per plan, and per-organizer custom rates.",
  perPlanHeading: "Ticket Fee by Plan",
  perPlanNote: "Applied to every paid ticket sale, unless an organizer has a custom rate below.",
  standardNote: "No paid tickets on this plan.",
  perOrgHeading: "Per-Organizer Ticket Fee",
  overrideBlockedNote: "Standard organizers can't sell paid tickets — upgrade their plan first.",
  feeEndpoint: "/api/v1/admin/finance/ticket-fee",
  overridesEndpoint: "/api/v1/admin/finance/organizer-overrides",
};

export default function AdminTicketFeesPanel() {
  return <AdminFeeSettingsPanel config={CONFIG} />;
}
