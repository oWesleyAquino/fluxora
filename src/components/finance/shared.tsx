"use client";
import { allowed } from "@/lib/admin/permissions";
import { useEffect } from "react";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { StatusBadge } from "@/components/ui/status";
import { canManageFinance, chargeState, csvText } from "@/lib/finance/selectors";
import type { Charge } from "@/lib/finance/types";

export type FinanceAudience = "finance" | "doctor" | "reception" | "patient";
export const financeBase = (audience: FinanceAudience) => audience === "patient" ? "/portal/paciente/financeiro" : `/workspace/${({ finance: "financeiro", doctor: "medico", reception: "recepcao" })[audience]}/financeiro`;
export function useFinancePermissions() {
  const { role, clinicalProfessionalId } = useDemoSession();
  const {data}=useClinicData();
  const actor = { role, professionalId: clinicalProfessionalId };
  return { actor, manager: canManageFinance(actor)&&allowed(data.admin,actor,"finance.manage"),reader:canManageFinance(actor)&&allowed(data.admin,actor,"finance.view"),readable:allowed(data.admin,actor,"finance.view"), professionalOnly: role === "doctor" && clinicalProfessionalId !== "pro-camila" };
}
export function ChargeBadge({ charge }: { charge: Charge }) {
  const { data } = useClinicData(); const state = chargeState(data, charge);
  const partial = charge.emission === "issued" && state.received > 0 && state.remaining > 0;
  const tone = state.paid ? "success" : partial ? "primary" : state.overdue ? "danger" : charge.emission === "issued" && state.remaining > 0 ? "warning" : "neutral";
  const processing = data.finance.transactions.some(t => t.chargeId === charge.id && t.status === "reported");
  return <span className="status-group"><StatusBadge tone={tone} icon={state.label === "Reembolsada" ? "refund" : charge.emission === "cancelled" ? "cancel" : undefined}>{partial ? "Parcialmente paga" : state.label}</StatusBadge>{partial && state.overdue && <StatusBadge tone="danger">Saldo vencido</StatusBadge>}{processing && charge.emission === "issued" && <StatusBadge tone="info">Em processamento</StatusBadge>}</span>;
}
export function moneyInput(value: string): number { const normalized = value.trim().replace(",", "."); if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return NaN; const [whole, decimal = ""] = normalized.split("."); return Number(whole) * 100 + Number(decimal.padEnd(2, "0")); }
export const decimalInput = (value: number) => (value / 100).toFixed(2);
export function downloadCsv(name: string, rows: (string | number)[][]) { const url = URL.createObjectURL(new Blob([csvText(rows)], { type: "text/csv;charset=utf-8" })); const link = document.createElement("a"); link.href = url; link.download = `${name}.csv`; document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url); }
export function useUnsavedChanges(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => event.preventDefault();
    const navigate = (event: MouseEvent) => { const target = event.target instanceof Element ? event.target.closest("a[href]") : null; if (!target || event.defaultPrevented || target.getAttribute("download") !== null || target.getAttribute("href")?.startsWith("#")) return; if (!confirm("Há alterações não salvas. Sair e descartar essas alterações?")) { event.preventDefault(); event.stopPropagation(); } };
    addEventListener("beforeunload", unload); document.addEventListener("click", navigate, true);
    return () => { removeEventListener("beforeunload", unload); document.removeEventListener("click", navigate, true); };
  }, [dirty]);
}
