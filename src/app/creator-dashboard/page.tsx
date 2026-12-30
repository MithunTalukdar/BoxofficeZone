import { Metadata } from "next";
import { Suspense } from "react";
import CreatorDashboardClient from "./CreatorDashboardClient";

export const metadata: Metadata = {
  title: "Creator Dashboard — BoxOfficeZone",
  description:
    "Manage your submissions, projects, laurels, tickets, and more from your personalized creator workspace on BoxOfficeZone.",
};

export default function CreatorDashboardPage() {
  return (
    <Suspense fallback={null}>
      <CreatorDashboardClient />
    </Suspense>
  );
}
