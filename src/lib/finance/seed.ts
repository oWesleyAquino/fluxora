import type { Appointment } from "../clinic/types";
import type { FinanceData, SessionPackage } from "./types";

/** Explicit import of the former administrative balance. Never called for new bookings. */
export function createFinanceSeed(appointments: readonly Appointment[]): FinanceData {
  const finance: FinanceData = { charges: [], transactions: [], packages: [], packageUses: [], payouts: [], payoutRules: ["pro-camila", "pro-rafael", "pro-beatriz", "pro-marina"].map((professionalId) => ({ professionalId, mode: "percentage", value: 4000 })), events: [] };
  for (const appointment of appointments.filter((entry) => !["apt-fisio-2", "apt-015"].includes(entry.id) && !["cancelled", "no-show"].includes(entry.status))) {
    const id = `charge-${appointment.id}`, at = `${appointment.date}T12:00:00Z`;
    finance.charges.push({ id, patientId: appointment.patientId, serviceId: appointment.serviceId, professionalId: appointment.professionalId, appointmentId: appointment.id, packageId: null, description: "Serviço agendado na Clínica Aurora", amountCents: appointment.amountCents, discountCents: 0, dueDate: appointment.id === "apt-002" ? "2026-10-28" : appointment.date, method: "pix", installments: 1, emission: appointment.id === "apt-019" ? "draft" : "issued", createdAt: at, updatedAt: at, revision: 1 });
    finance.events.push({ id: `fin-${id}`, entityId: id, kind: "charge", message: "Saldo administrativo importado para a central de cobranças.", actor: "Importação inicial", at });
    if (appointment.financialStatus === "paid") finance.transactions.push({ id: `tx-${appointment.id}`, chargeId: id, installment: 1, method: "pix", amountCents: appointment.amountCents, reportedCents: appointment.amountCents, status: "reconciled", date: appointment.date, refundDate: null, receiptId: `REC-${appointment.id.toUpperCase()}`, createdAt: at, confirmedAt: at, reconciledAt: at, refundedAt: null });
  }
  for (const seed of [{ id: "pkg-gabriela", patientId: "pat-gabriela", serviceId: "svc-fisio", professionalId: "pro-rafael", name: "Acompanhamento em fisioterapia", quantity: 5, totalCents: 72000 }, { id: "pkg-ana", patientId: "pat-ana", serviceId: "svc-nutri", professionalId: "pro-marina", name: "Acompanhamento nutricional", quantity: 3, totalCents: 66000 }]) {
    const pack: SessionPackage = { ...seed, status: "active", createdAt: "2026-10-26T12:00:00Z" }; finance.packages.push(pack);
    finance.charges.push({ id: `charge-${pack.id}`, patientId: pack.patientId, serviceId: pack.serviceId, professionalId: pack.professionalId, appointmentId: null, packageId: pack.id, description: pack.name, amountCents: pack.totalCents, discountCents: 0, dueDate: "2026-10-29", method: "card", installments: pack.id === "pkg-ana" ? 3 : 1, emission: "issued", createdAt: pack.createdAt, updatedAt: pack.createdAt, revision: 1 });
  }
  finance.transactions.push({ id: "tx-package-gabriela", chargeId: "charge-pkg-gabriela", installment: 1, method: "card", amountCents: 72000, reportedCents: 72000, status: "reconciled", date: "2026-10-27", refundDate: null, receiptId: "REC-PKG-GABRIELA", createdAt: "2026-10-27T12:00:00Z", confirmedAt: "2026-10-27T12:00:00Z", reconciledAt: "2026-10-27T12:00:00Z", refundedAt: null });
  if (finance.charges.some((entry) => entry.id === "charge-apt-003")) finance.transactions.push({ id: "tx-ana-confirmed", chargeId: "charge-apt-003", installment: 1, method: "pix", amountCents: 9000, reportedCents: 9000, status: "confirmed", date: "2026-10-29", refundDate: null, receiptId: "REC-ANA-RETORNO", createdAt: "2026-10-29T11:30:00Z", confirmedAt: "2026-10-29T11:30:00Z", reconciledAt: null, refundedAt: null });
  if (finance.charges.some((entry) => entry.id === "charge-apt-004")) finance.transactions.push({ id: "tx-carlos-reported", chargeId: "charge-apt-004", installment: 1, method: "cash", amountCents: 31000, reportedCents: 31000, status: "reported", date: "2026-10-29", refundDate: null, receiptId: null, createdAt: "2026-10-29T11:45:00Z", confirmedAt: null, reconciledAt: null, refundedAt: null });
  return finance;
}
