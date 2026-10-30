import type { Metadata } from "next";
import { RoleDashboard } from "@/components/dashboard/role-dashboard";

export const metadata: Metadata = {
  title: "Workspace financeiro",
};

export default function FinanceWorkspacePage() {
  return <RoleDashboard role="finance" />;
}
