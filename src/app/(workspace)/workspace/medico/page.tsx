import type { Metadata } from "next";
import { RoleDashboard } from "@/components/dashboard/role-dashboard";

export const metadata: Metadata = {
  title: "Workspace médico",
};

export default function DoctorWorkspacePage() {
  return <RoleDashboard role="doctor" />;
}
