import { Metadata } from "next";
import { Suspense } from "react";
import AdminDashboardClient from "./AdminDashboardClient";

export const metadata: Metadata = {
  title: "Admin Console — BoxOfficeZone",
  description: "Platform administration: manage users, festivals, and transactions on BoxOfficeZone.",
};

export default function AdminPage() {
  return (
    <Suspense fallback={null}>
      <AdminDashboardClient />
    </Suspense>
  );
}
