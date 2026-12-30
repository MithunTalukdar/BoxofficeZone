import { Metadata } from "next";
import AccountRolesClient from "./AccountRolesClient";

export const metadata: Metadata = {
  title: "Your Roles — BoxOfficeZone",
  description: "Switch between the different roles your account has access to.",
};

export default function AccountRolesPage() {
  return <AccountRolesClient />;
}
