import type { Metadata } from "next";
import SubmissionCheckoutClient from "./SubmissionCheckoutClient";

export const metadata: Metadata = {
  title: "Submission Checkout — BoxOfficeZone",
  description: "Complete checkout for your festival submissions.",
};

export default function SubmissionCheckoutPage() {
  return <SubmissionCheckoutClient />;
}
