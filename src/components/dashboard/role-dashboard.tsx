import type { DemoRole } from "@/lib/demo-auth";
import { ClinicDashboard } from "@/components/dashboard/clinic-dashboard";
import { FinanceApp } from "@/components/finance/finance-app";

export function RoleDashboard({ role }: { role: Exclude<DemoRole, "visitor"> }) {
  return role === "finance" ? <FinanceApp audience="finance" /> : <ClinicDashboard role={role} />;
}
