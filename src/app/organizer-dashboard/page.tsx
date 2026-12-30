import { Metadata } from "next";
import { Suspense } from "react";
import OrganizerDashboardClient from "./OrganizerDashboardClient";

export const metadata: Metadata = {
  title: "Festival Organizer Dashboard — BoxOfficeZone",
  description:
    "Manage your festival submissions, judges, tickets, results, and more from your personalized organizer workspace on BoxOfficeZone.",
};

export default function OrganizerDashboardPage() {
  return (
    <Suspense fallback={null}>
      <OrganizerDashboardClient />
    </Suspense>
  );
}
