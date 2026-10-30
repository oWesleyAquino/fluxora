import type { DemoRole } from "@/lib/demo-auth";

export type PaymentMethod = "pix" | "card" | "boleto" | "cash";
export type Charge = { id: string; patientId: string; serviceId: string; professionalId: string; appointmentId: string | null; packageId: string | null; description: string; amountCents: number; discountCents: number; dueDate: string; method: PaymentMethod; installments: number; emission: "draft" | "issued" | "cancelled"; createdAt: string; updatedAt: string; revision: number };
export type ChargeInput = Pick<Charge, "patientId" | "serviceId" | "appointmentId" | "description" | "amountCents" | "discountCents" | "dueDate" | "method" | "installments">;
export type FinancialTransaction = { id: string; chargeId: string; installment: number; method: PaymentMethod; amountCents: number; reportedCents: number; status: "reported" | "confirmed" | "reconciled" | "failed" | "cancelled" | "refunded"; date: string; refundDate: string | null; receiptId: string | null; createdAt: string; confirmedAt: string | null; reconciledAt: string | null; refundedAt: string | null };
export type SessionPackage = { id: string; patientId: string; serviceId: string; professionalId: string; name: string; quantity: number; totalCents: number; status: "active" | "cancelled"; createdAt: string };
export type PackageInput = Pick<SessionPackage, "patientId" | "serviceId" | "name" | "quantity" | "totalCents"> & { createCharge: boolean; dueDate: string; method: PaymentMethod; installments: number };
export type PackageUse = { id: string; packageId: string; appointmentId: string; position: number; at: string; reversedAt: string | null };
export type PayoutRule = { professionalId: string; mode: "percentage" | "fixed"; value: number };
export type PayoutLine = { appointmentId: string; chargeId: string; useId: string | null; baseCents: number; amountCents: number };
export type ProfessionalPayout = { id: string; professionalId: string; month: string; rule: PayoutRule; lines: PayoutLine[]; adjustmentCents: number; reason: string; status: "pending" | "paid" | "reversed"; createdAt: string; paidAt: string | null };
export type FinanceEvent = { id: string; entityId: string; kind: "charge" | "transaction" | "package" | "payout" | "rule"; message: string; actor: string; at: string };
export type FinanceData = { charges: Charge[]; transactions: FinancialTransaction[]; packages: SessionPackage[]; packageUses: PackageUse[]; payoutRules: PayoutRule[]; payouts: ProfessionalPayout[]; events: FinanceEvent[] };
export type FinanceActor = { role: DemoRole; professionalId: string };
export type FinanceCommand =
  | { type: "save-charge"; input: ChargeInput; id?: string; revision?: number; issue: boolean }
  | { type: "cancel-charge" | "refund-charge"; id: string; reason: string }
  | { type: "payment"; chargeId: string; method: PaymentMethod; outcome: "reported" | "confirmed" | "failed" | "cancelled"; amountCents: number; installment: number }
  | { type: "confirm-transaction" | "reconcile" | "cancel-transaction"; id: string }
  | { type: "adjust-transaction"; id: string; amountCents: number; reason: string }
  | { type: "create-package"; input: PackageInput }
  | { type: "use-package"; packageId: string; appointmentId: string }
  | { type: "reverse-use"; id: string; reason: string }
  | { type: "cancel-package"; id: string; reason: string }
  | { type: "save-rule"; rule: PayoutRule }
  | { type: "create-payout"; professionalId: string; month: string; adjustmentCents: number; reason: string }
  | { type: "pay-payout" | "reverse-payout"; id: string; reason: string };
