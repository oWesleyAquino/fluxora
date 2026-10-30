import type { ClinicData } from "../clinic/types";
import type { Charge, FinanceActor, FinancialTransaction, PayoutLine, PayoutRule, SessionPackage } from "./types";

export const methodLabels = { pix: "Pix", card: "Cartão", boleto: "Boleto", cash: "Presencial" } as const;
export const emissionLabels = { draft: "Rascunho", issued: "Emitida", cancelled: "Cancelada" } as const;
export const transactionLabels = { reported: "Informado", confirmed: "Confirmado", reconciled: "Conciliado", failed: "Falha simulada", cancelled: "Tentativa cancelada", refunded: "Estornado" } as const;
export const canManageFinance = (actor: FinanceActor) => ["visitor", "finance"].includes(actor.role) || actor.role === "doctor" && actor.professionalId === "pro-camila";
export const canReadCharge = (actor: FinanceActor, charge: Charge) => canManageFinance(actor) || actor.role === "reception" || actor.role === "patient" && charge.patientId === "pat-ana";
export const netCharge = (charge: Charge) => charge.amountCents - charge.discountCents;
export const isReceived = (entry: FinancialTransaction) => ["confirmed", "reconciled"].includes(entry.status);
export function installmentDate(date: string, index: number) {
  const base = new Date(`${date}T12:00:00Z`); const day = base.getUTCDate(); base.setUTCDate(1); base.setUTCMonth(base.getUTCMonth() + index);
  const last = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, 0)).getUTCDate(); base.setUTCDate(Math.min(day, last)); return base.toISOString().slice(0, 10);
}
export function chargeInstallments(data: Pick<ClinicData, "finance">, charge: Charge) {
  const total = netCharge(charge), base = Math.floor(total / charge.installments), remainder = total % charge.installments;
  return Array.from({ length: charge.installments }, (_, index) => {
    const amountCents = base + (index < remainder ? 1 : 0);
    const received = data.finance.transactions.filter((entry) => entry.chargeId === charge.id && entry.installment === index + 1 && isReceived(entry)).reduce((sum, entry) => sum + entry.amountCents, 0);
    return { number: index + 1, dueDate: installmentDate(charge.dueDate, index), amountCents, received, remaining: Math.max(0, amountCents - received) };
  });
}
export function chargeState(data: Pick<ClinicData, "finance">, charge: Charge, referenceDate = "2026-10-29") {
  const entries = data.finance.transactions.filter((entry) => entry.chargeId === charge.id);
  const received = entries.filter(isReceived).reduce((sum, entry) => sum + entry.amountCents, 0);
  const refunded = entries.filter((entry) => entry.status === "refunded").reduce((sum, entry) => sum + entry.amountCents, 0);
  const fullyRefunded = refunded >= netCharge(charge) && received === 0;
  const remaining = charge.emission === "issued" && !fullyRefunded ? Math.max(0, netCharge(charge) - received) : 0;
  const next = chargeInstallments(data, charge).find((entry) => entry.remaining > 0);
  const overdue = charge.emission === "issued" && remaining > 0 && Boolean(next && next.dueDate < referenceDate);
  const label = charge.emission === "draft" ? "Rascunho" : charge.emission === "cancelled" ? "Cancelada" : fullyRefunded ? "Reembolsada" : remaining === 0 ? "Paga" : overdue ? "Vencida" : received > 0 ? "Parcialmente paga" : "Pendente";
  return { received, refunded, remaining, overdue, label, nextDueDate: next?.dueDate ?? charge.dueDate, paid: charge.emission === "issued" && received === netCharge(charge) };
}
export function packageUses(data: ClinicData, entry: SessionPackage) {
  return data.finance.packageUses.filter((use) => use.packageId === entry.id && !use.reversedAt && data.appointments.some((appointment) => appointment.id === use.appointmentId && appointment.status === "completed"));
}
export function cashEvents(data: ClinicData, start: string, end: string) {
  return data.finance.transactions.flatMap((entry) => {
    const result: { date: string; amountCents: number; chargeId: string }[] = [];
    if ((isReceived(entry) || entry.status === "refunded") && entry.date >= start && entry.date <= end) result.push({ date: entry.date, amountCents: entry.amountCents, chargeId: entry.chargeId });
    if (entry.refundDate && entry.refundDate >= start && entry.refundDate <= end) result.push({ date: entry.refundDate, amountCents: -entry.amountCents, chargeId: entry.chargeId });
    return result;
  });
}
export function financeMetrics(data: ClinicData, start: string, end: string) {
  const charges = data.finance.charges.filter((entry) => chargeInstallments(data, entry).some((part) => part.dueDate >= start && part.dueDate <= end));
  const pending = data.finance.transactions.filter((entry) => ["reported", "confirmed"].includes(entry.status) && entry.date >= start && entry.date <= end);
  const dueParts = charges.flatMap((charge) => chargeState(data, charge).remaining ? chargeInstallments(data, charge).filter((part) => part.dueDate >= start && part.dueDate <= end).map((part) => ({ ...part, charge })) : []);
  const overdue = dueParts.filter((part) => part.remaining > 0 && part.dueDate < "2026-10-29");
  return { received: cashEvents(data, start, end).reduce((sum, entry) => sum + entry.amountCents, 0),
    outstanding: dueParts.reduce((sum, entry) => sum + entry.remaining, 0),
    overdue: [...new Set(overdue.map((entry) => entry.charge))], pending,
    overdueCents: overdue.reduce((sum, entry) => sum + entry.remaining, 0) };
}
export function eligiblePayoutLines(data: ClinicData, professionalId: string, month: string, rule: PayoutRule): PayoutLine[] {
  const lines: PayoutLine[] = [];
  const chargePaidAndReconciled = (charge: Charge) => chargeState(data, charge).paid && data.finance.transactions.filter((entry) => entry.chargeId === charge.id && isReceived(entry)).every((entry) => entry.status === "reconciled");
  for (const appointment of data.appointments.filter((entry) => entry.professionalId === professionalId && entry.date.startsWith(`${month}-`) && entry.status === "completed")) {
    const direct = data.finance.charges.find((entry) => entry.appointmentId === appointment.id && chargePaidAndReconciled(entry));
    const use = data.finance.packageUses.find((entry) => entry.appointmentId === appointment.id && !entry.reversedAt);
    const pack = data.finance.packages.find((entry) => entry.id === use?.packageId && entry.status === "active");
    const packageCharge = pack && data.finance.charges.find((entry) => entry.packageId === pack.id && chargePaidAndReconciled(entry));
    const charge = direct ?? packageCharge; if (!charge) continue;
    const baseCents = direct ? netCharge(direct) : Math.floor(netCharge(packageCharge!) / pack!.quantity) + (use!.position <= netCharge(packageCharge!) % pack!.quantity ? 1 : 0);
    lines.push({ appointmentId: appointment.id, chargeId: charge.id, useId: direct ? null : use!.id, baseCents, amountCents: rule.mode === "percentage" ? Math.round(baseCents * rule.value / 10000) : Math.min(rule.value, baseCents) });
  }
  return lines.sort((a, b) => a.appointmentId.localeCompare(b.appointmentId));
}
export function payoutTotal(lines: PayoutLine[], adjustment = 0) { return lines.reduce((sum, entry) => sum + entry.amountCents, adjustment); }
export function csvText(rows: (string | number)[][]) {
  return "\uFEFF" + rows.map((row) => row.map((value) => { let text = String(value); if (typeof value === "string" && /^[\s]*[=+@-]/.test(text)) text = `'${text}`; return `"${text.replaceAll('"', '""')}"`; }).join(";")).join("\r\n");
}
