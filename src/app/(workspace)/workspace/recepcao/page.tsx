import type { Metadata } from "next";
import { RoleDashboard } from "@/components/dashboard/role-dashboard";

export const metadata: Metadata = {
  title: "Workspace da recepção",
};

export default function ReceptionWorkspacePage() {
  return <RoleDashboard role="reception" />;
}
