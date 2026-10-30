import { getProfessionals,getServices } from "../admin/catalog";
import { allowed } from "../admin/permissions";
import { z } from "zod";
import { clinic } from "../clinic/fixtures";
import type { ClinicData, MutationResult } from "../clinic/types";
import { canManageFinance, canReadCharge, chargeInstallments, chargeState, eligiblePayoutLines, isReceived, netCharge, packageUses, payoutTotal } from "./selectors";
import type { Charge, ChargeInput, FinanceActor, FinanceCommand, FinanceData, FinanceEvent, FinancialTransaction } from "./types";

const cents = z.number({ error: "Informe um valor numérico válido, com até duas casas decimais." }).int("Use um valor com até duas casas decimais.").min(0, "O valor não pode ser negativo.").max(10_000_000, "Valor máximo nesta demonstração: R$ 100.000,00.");
const dueDate = z.iso.date({ error: "Informe uma data de vencimento válida." }).refine((value) => value >= "2026-01-01" && value <= "2027-12-31", "Use um vencimento entre 2026 e 2027.");
const method = z.enum(["pix", "card", "boleto", "cash"]);
export const chargeInputSchema = z.object({ patientId: z.string().min(1, "Selecione um paciente."), serviceId: z.string().min(1, "Selecione um serviço."), appointmentId: z.string().nullable(), description: z.string().trim().min(5, "Descreva a finalidade administrativa em pelo menos 5 caracteres.").max(160, "Use até 160 caracteres na descrição."), amountCents: cents.min(100, "O valor mínimo da cobrança é R$ 1,00."), discountCents: cents, dueDate, method, installments: z.number().int().min(1, "Informe ao menos uma parcela.").max(12, "Use até 12 parcelas mensais.") }).superRefine((input, ctx) => {
  if (input.discountCents > Math.floor(input.amountCents / 2)) ctx.addIssue({ code: "custom", path: ["discountCents"], message: "Desconto administrativo limitado a 50% nesta demonstração." });
  if (input.installments > 1 && input.method !== "card") ctx.addIssue({ code: "custom", path: ["installments"], message: "Parcelamento disponível somente para cartão simulado." });
});
export const packageInputSchema = z.object({ patientId: z.string().min(1), serviceId: z.string().min(1), name: z.string().trim().min(5).max(120), quantity: z.number().int().min(1).max(100), totalCents: cents.min(100), createCharge: z.boolean(), dueDate, method, installments: z.number().int().min(1).max(12) }).refine((input) => input.installments === 1 || input.method === "card", "Parcelamento disponível somente para cartão simulado.");
const reasonValid = (value: string) => typeof value === "string" && value.trim().length >= 5 && value.length <= 500;
const reject = (error: string): MutationResult => ({ ok: false, error });

function validateChargeLinks(data: ClinicData, input: ChargeInput, ignoreId?: string) {
 const services=getServices(data.admin);
  const patient = data.patients.find((entry) => entry.id === input.patientId);
  if (!patient || patient.status !== "active") return "Selecione um paciente com cadastro ativo.";
  if (!services.some((entry) => entry.id === input.serviceId && (ignoreId || entry.active && entry.professionalIds.some(id=>data.admin.staff.some(p=>p.id===id&&p.active))))) return "Selecione um serviço cadastrado.";
  if (input.appointmentId) {
    const appointment = data.appointments.find((entry) => entry.id === input.appointmentId);
    if (!appointment || appointment.patientId !== input.patientId || appointment.serviceId !== input.serviceId || ["requested", "cancelled", "no-show"].includes(appointment.status)) return "O agendamento deve corresponder ao paciente/serviço e estar aprovado e elegível.";
    if (data.finance.packageUses.some((entry) => entry.appointmentId === input.appointmentId && !entry.reversedAt)) return "Este atendimento já utiliza uma sessão de pacote.";
  }
  if (data.finance.charges.some((entry) => entry.id !== ignoreId && entry.emission !== "cancelled" && (input.appointmentId ? entry.appointmentId === input.appointmentId : !entry.appointmentId && !entry.packageId && entry.patientId === input.patientId && entry.serviceId === input.serviceId && entry.dueDate === input.dueDate && entry.description.toLocaleLowerCase("pt-BR") === input.description.trim().toLocaleLowerCase("pt-BR")))) return "Já existe uma cobrança para este vínculo ou com os mesmos dados administrativos.";
  return null;
}
function projectFinancialStatus(data: ClinicData): ClinicData {
  return { ...data, appointments: data.appointments.map((entry) => {
    const direct = data.finance.charges.some((charge) => charge.appointmentId === entry.id && chargeState(data, charge).paid);
    const use = data.finance.packageUses.find((item) => item.appointmentId === entry.id && !item.reversedAt);
    const covered = use && data.finance.charges.some((charge) => charge.packageId === use.packageId && chargeState(data, charge).paid);
    return { ...entry, financialStatus: direct || covered ? "paid" : "open" };
  }) };
}

export function mutateFinance(data: ClinicData, actor: FinanceActor, command: FinanceCommand): MutationResult {
 if(command.type==="payment"&&actor.role==="patient"&&!allowed(data.admin,actor,"portal.edit"))return reject("Ação desabilitada nas permissões demonstrativas.");
 if(command.type==="payment"&&!["patient","reception"].includes(actor.role)&&!allowed(data.admin,actor,"finance.manage"))return reject("Gestão financeira desabilitada neste perfil.");
 if(!allowed(data.admin,actor,"finance.view")||!["payment"].includes(command.type)&&!allowed(data.admin,actor,"finance.manage"))return reject("Operação financeira desabilitada nas permissões demonstrativas.");
 const services=getServices(data.admin),professionals=getProfessionals(data.admin);
  const manager = canManageFinance(actor);
  if (!manager && command.type !== "payment") return reject("Ação financeira indisponível neste perfil.");
  if (Object.values(data.finance).some((value) => Array.isArray(value) && value.length >= 5000) || data.nextId >= 999990) return reject("Limite da demonstração atingido. Restaure os dados iniciais.");
  const finance = structuredClone(data.finance);
  const at = new Date().toISOString(), number = data.nextId;
  function finish(kind: FinanceEvent["kind"], entityId: string, message: string): MutationResult {
    const names = { doctor: "Dra. Camila Nunes", finance: "Rafael Martins", reception: "Marina Costa", patient: "Ana Martins", visitor: "Visitante" };
    finance.events.unshift({ id: `fin-${number}`, entityId, kind, message, actor: names[actor.role], at });
    return { ok: true, data: projectFinancialStatus({ ...data, nextId: number + 1, finance }) };
  }
  if (command.type === "save-charge") {
    const parsed = chargeInputSchema.safeParse(command.input); if (!parsed.success) return reject(parsed.error.issues[0].message);
    const input = parsed.data, previous = finance.charges.find((entry) => entry.id === command.id);
    if (command.id && (!previous || previous.revision !== command.revision)) return reject("A cobrança mudou. Reabra os detalhes antes de editar.");
    if (previous && (previous.emission === "cancelled" || previous.packageId || finance.transactions.some((entry) => entry.chargeId === previous.id && ["reported", "confirmed", "reconciled", "refunded"].includes(entry.status)))) return reject("Cobranças de pacote, canceladas ou com transações não podem ser editadas.");
    const error = validateChargeLinks(data, input, command.id); if (error) return reject(error);
    const charge: Charge = { ...input, id: previous?.id ?? `charge-${number}`, professionalId: previous?.professionalId ?? data.appointments.find(a=>a.id===input.appointmentId)?.professionalId ?? services.find((entry) => entry.id === input.serviceId)!.professionalId, packageId: null, emission: previous?.emission === "issued" || command.issue ? "issued" : "draft", createdAt: previous?.createdAt ?? at, updatedAt: at, revision: (previous?.revision ?? 0) + 1 };
    finance.charges = previous ? finance.charges.map((entry) => entry.id === previous.id ? charge : entry) : [...finance.charges, charge];
    return finish("charge", charge.id, `${previous ? "Cobrança atualizada" : "Cobrança criada"}: ${charge.emission === "issued" ? "emitida" : "rascunho"}; valor líquido ${(netCharge(charge) / 100).toFixed(2)}.${previous ? ` Anterior: ${(netCharge(previous) / 100).toFixed(2)}, ${previous.dueDate}, ${previous.method}. Campos alterados: ${Object.keys(input).filter((key) => input[key as keyof ChargeInput] !== previous[key as keyof ChargeInput]).join(", ")}.` : ""}`);
  }
  if (command.type === "cancel-charge" || command.type === "refund-charge") {
    const charge = finance.charges.find((entry) => entry.id === command.id);
    if (!charge || !reasonValid(command.reason)) return reject("Selecione uma cobrança e informe o motivo (5 a 500 caracteres).");
    const related = finance.transactions.filter((entry) => entry.chargeId === charge.id);
    if (command.type === "cancel-charge") {
      if (charge.emission === "cancelled" || related.some((entry) => ["reported", "confirmed", "reconciled", "refunded"].includes(entry.status))) return reject("Encerre pagamentos informados ou reembolse uma cobrança paga antes de outras ações.");
      charge.emission = "cancelled"; charge.updatedAt = at; charge.revision++;
    } else {
      if (!chargeState(data, charge).paid || related.some((entry) => entry.status === "reported")) return reject("O reembolso integral exige cobrança paga e sem confirmação pendente.");
      if (finance.payouts.some((entry) => entry.status === "paid" && entry.lines.some((line) => line.chargeId === charge.id))) return reject("Estorne o repasse vinculado antes de reembolsar esta cobrança.");
      for (const entry of related.filter(isReceived)) { entry.status = "refunded"; entry.refundedAt = at; entry.refundDate = clinic.referenceDate; }
    }
    return finish("charge", charge.id, `${command.type === "cancel-charge" ? "Cancelamento" : "Reembolso integral simulado"}: ${command.reason.trim()}`);
  }
  if (command.type === "payment") {
    const charge = finance.charges.find((entry) => entry.id === command.chargeId);
    if (!charge || !canReadCharge(actor, charge) || !method.safeParse(command.method).success || !cents.min(1).safeParse(command.amountCents).success || !["reported", "confirmed", "failed", "cancelled"].includes(command.outcome)) return reject("Pagamento indisponível. Confira cobrança, valor e perfil.");
    if (actor.role === "reception" && (command.method !== "cash" || command.outcome !== "reported")) return reject("A recepção pode somente informar pagamento presencial, sujeito à conferência do financeiro.");
    if (!manager && !["patient", "reception"].includes(actor.role)) return reject("Pagamento indisponível nesta experiência.");
    const state = chargeState(data, charge), part = chargeInstallments(data, charge).find((entry) => entry.number === command.installment);
    if (charge.emission !== "issued" || !state.remaining || !part || !part.remaining) return reject("A parcela não possui saldo disponível para pagamento.");
    if (charge.installments > 1 && command.method !== "card") return reject("As parcelas desta cobrança usam cartão simulado.");
    if (finance.transactions.some((entry) => entry.chargeId === charge.id && entry.status === "reported")) return reject("Existe um pagamento informado aguardando conferência para esta cobrança.");
    if (command.outcome === "confirmed" && command.amountCents > part.remaining) return reject("O valor confirmado não pode superar o saldo da parcela.");
    const received = command.outcome === "confirmed";
    const transaction: FinancialTransaction = { id: `tx-${number}`, chargeId: charge.id, installment: command.installment, method: command.method, amountCents: command.amountCents, reportedCents: command.amountCents, status: command.outcome, date: clinic.referenceDate, refundDate: null, receiptId: received ? `REC-${number}` : null, createdAt: at, confirmedAt: received ? at : null, reconciledAt: null, refundedAt: null };
    finance.transactions.push(transaction);
    return finish("transaction", transaction.id, `${received ? "Confirmação simulada" : command.outcome === "reported" ? "Pagamento informado para conferência" : command.outcome === "failed" ? "Falha de pagamento simulada" : "Tentativa de pagamento cancelada"} · ${charge.id} · parcela ${command.installment}.`);
  }
  if (["confirm-transaction", "reconcile", "cancel-transaction", "adjust-transaction"].includes(command.type) && "id" in command) {
    const transaction = finance.transactions.find((entry) => entry.id === command.id);
    const charge = finance.charges.find((entry) => entry.id === transaction?.chargeId);
    if (!transaction || !charge || charge.emission !== "issued") return reject("Transação indisponível.");
    if (command.type === "reconcile") {
      if (transaction.status !== "confirmed") return reject("Somente pagamentos confirmados podem ser conciliados, uma única vez.");
      transaction.status = "reconciled"; transaction.reconciledAt = at;
    } else {
      if (transaction.status !== "reported") return reject("Somente pagamentos informados podem ser conferidos, ajustados ou cancelados.");
      const part = chargeInstallments(data, charge).find((entry) => entry.number === transaction.installment)!;
      if (command.type === "adjust-transaction") {
        if (!reasonValid(command.reason) || !cents.min(1).safeParse(command.amountCents).success || command.amountCents > part.remaining) return reject("Informe valor dentro do saldo da parcela e justificativa do ajuste.");
        transaction.amountCents = command.amountCents;
        return finish("transaction", transaction.id, `Valor informado ${(transaction.reportedCents / 100).toFixed(2)} ajustado para ${(transaction.amountCents / 100).toFixed(2)}: ${command.reason.trim()}`);
      }
      if (command.type === "cancel-transaction") transaction.status = "cancelled";
      else {
        if (transaction.amountCents > part.remaining) return reject("Valor informado acima do saldo da parcela. Registre um ajuste antes de confirmar.");
        transaction.status = "confirmed"; transaction.confirmedAt = at; transaction.receiptId = `REC-${transaction.id.toUpperCase()}`;
      }
    }
    return finish("transaction", transaction.id, command.type === "reconcile" ? "Conciliação demonstrativa concluída." : command.type === "cancel-transaction" ? "Pagamento informado cancelado na conferência." : "Pagamento confirmado na conferência; recibo fictício disponível.");
  }
  if (command.type === "create-package") {
    const parsed = packageInputSchema.safeParse(command.input); if (!parsed.success) return reject(parsed.error.issues[0].message);
    const input = parsed.data, service = services.find((entry) => entry.id === input.serviceId);
    if (!service || !service.active || !service.professionalIds.some(id=>data.admin.staff.some(p=>p.id===id&&p.active)) || !data.patients.some((entry) => entry.id === input.patientId && entry.status === "active")) return reject("Selecione paciente ativo e serviço cadastrado.");
    if (finance.packages.some((entry) => entry.patientId === input.patientId && entry.serviceId === input.serviceId && entry.status === "active" && packageUses(data, entry).length < entry.quantity)) return reject("O paciente já possui pacote ativo com sessões disponíveis neste serviço.");
    const id = `pkg-${number}`;
    finance.packages.push({ id, patientId: input.patientId, serviceId: input.serviceId, professionalId: service.professionalId, name: input.name, quantity: input.quantity, totalCents: input.totalCents, status: "active", createdAt: at });
    if (input.createCharge) finance.charges.push({ id: `charge-${number}`, patientId: input.patientId, serviceId: input.serviceId, professionalId: service.professionalId, appointmentId: null, packageId: id, description: input.name, amountCents: input.totalCents, discountCents: 0, dueDate: input.dueDate, method: input.method, installments: input.installments, emission: "issued", createdAt: at, updatedAt: at, revision: 1 });
    return finish("package", id, `Pacote cadastrado com ${input.quantity} sessões; ${input.createCharge ? "cobrança emitida por escolha explícita" : "sem cobrança individual gerada"}. Uso depende de lançamento manual de atendimento realizado.`);
  }
  if (command.type === "use-package") {
    const pack = finance.packages.find((entry) => entry.id === command.packageId && entry.status === "active");
    const appointment = data.appointments.find((entry) => entry.id === command.appointmentId);
    if (!pack || !appointment || appointment.status !== "completed" || appointment.patientId !== pack.patientId || appointment.serviceId !== pack.serviceId || appointment.professionalId !== pack.professionalId) return reject("Selecione atendimento realizado do mesmo paciente, profissional e serviço.");
    const used = packageUses(data, pack);
    if (used.length >= pack.quantity) return reject("Todas as sessões deste pacote já foram utilizadas.");
    if (finance.packageUses.some((entry) => entry.appointmentId === appointment.id && !entry.reversedAt) || finance.charges.some((entry) => entry.appointmentId === appointment.id && entry.emission !== "cancelled")) return reject("Atendimento já possui cobrança individual ou utilização em pacote.");
    const position = Array.from({ length: pack.quantity }, (_, index) => index + 1).find((index) => !used.some((entry) => entry.position === index))!;
    finance.packageUses.push({ id: `use-${number}`, packageId: pack.id, appointmentId: appointment.id, position, at, reversedAt: null });
    return finish("package", pack.id, `Sessão ${position} vinculada manualmente a ${appointment.id}.`);
  }
  if (command.type === "reverse-use") {
    const use = finance.packageUses.find((entry) => entry.id === command.id && !entry.reversedAt);
    if (!use || !reasonValid(command.reason)) return reject("Selecione uma utilização ativa e informe o motivo.");
    if (finance.payouts.some((entry) => entry.status === "paid" && entry.lines.some((line) => line.useId === use.id))) return reject("Estorne o repasse vinculado antes de desfazer a utilização.");
    use.reversedAt = at; return finish("package", use.packageId, `Utilização ${use.appointmentId} desfeita: ${command.reason.trim()}`);
  }
  if (command.type === "cancel-package") {
    const pack = finance.packages.find((entry) => entry.id === command.id && entry.status === "active");
    if (!pack || !reasonValid(command.reason) || packageUses(data, pack).length) return reject("Informe o motivo e desfaça as utilizações antes de cancelar o pacote.");
    const charge = finance.charges.find((entry) => entry.packageId === pack.id && entry.emission !== "cancelled");
    if (charge && finance.transactions.some((entry) => entry.chargeId === charge.id && ["reported", "confirmed", "reconciled"].includes(entry.status))) return reject("Conclua a conferência ou reembolse a cobrança antes de cancelar o pacote.");
    pack.status = "cancelled"; if (charge && !chargeState(data, charge).refunded) { charge.emission = "cancelled"; charge.revision++; charge.updatedAt = at; }
    return finish("package", pack.id, `Pacote cancelado; cobranças sem recebimento também canceladas: ${command.reason.trim()}`);
  }
  if (command.type === "save-rule") {
    const rule = command.rule;
    if (!professionals.some((entry) => entry.id === rule.professionalId) || !["percentage", "fixed"].includes(rule.mode) || !Number.isInteger(rule.value) || rule.value < 0 || rule.value > (rule.mode === "percentage" ? 10000 : 1_000_000)) return reject("Informe percentual de 0 a 100% ou valor fixo de até R$ 10.000,00.");
    finance.payoutRules = finance.payoutRules.map((entry) => entry.professionalId === rule.professionalId ? { ...rule } : entry);
    return finish("rule", rule.professionalId, "Regra administrativa de repasse atualizada. Apurações existentes preservam sua regra original.");
  }
  if (command.type === "create-payout") {
    if (!/^202[67]-(0[1-9]|1[0-2])$/.test(command.month) || command.month > clinic.referenceDate.slice(0, 7) || !Number.isInteger(command.adjustmentCents) || Math.abs(command.adjustmentCents) > 1_000_000 || command.adjustmentCents !== 0 && !reasonValid(command.reason)) return reject("Informe competência até outubro de 2026 e justifique ajustes (limite absoluto R$ 10.000,00).");
    const rule = finance.payoutRules.find((entry) => entry.professionalId === command.professionalId);
    if (!rule || finance.payouts.some((entry) => entry.professionalId === command.professionalId && entry.month === command.month && entry.status !== "reversed")) return reject("Já existe apuração ativa para este profissional/competência, ou o vínculo é inválido.");
    const lines = eligiblePayoutLines(data, command.professionalId, command.month, rule);
    if (!lines.length || payoutTotal(lines, command.adjustmentCents) < 0) return reject("Sem atendimentos realizados com cobrança paga e conciliada, ou ajuste resulta em valor negativo.");
    const id = `payout-${number}`;
    finance.payouts.push({ id, professionalId: command.professionalId, month: command.month, rule: { ...rule }, lines, adjustmentCents: command.adjustmentCents, reason: command.reason.trim(), status: "pending", createdAt: at, paidAt: null });
    return finish("payout", id, "Apuração criada com regra e atendimentos preservados. Pagamento do repasse ainda não registrado.");
  }
  if (command.type === "pay-payout" || command.type === "reverse-payout") {
    const payout = finance.payouts.find((entry) => entry.id === command.id && entry.status !== "reversed");
    if (!payout) return reject("Apuração indisponível.");
    if (command.type === "pay-payout") {
      if (payout.status !== "pending") return reject("O repasse já foi registrado como pago.");
      if (JSON.stringify(eligiblePayoutLines(data, payout.professionalId, payout.month, payout.rule)) !== JSON.stringify(payout.lines)) return reject("A base de recebimentos mudou. Cancele a apuração e gere outra antes de pagar.");
      payout.status = "paid"; payout.paidAt = at;
    } else {
      if (!reasonValid(command.reason)) return reject("Informe o motivo do cancelamento/estorno.");
      payout.status = "reversed";
    }
    return finish("payout", payout.id, command.type === "pay-payout" ? "Pagamento de repasse registrado exclusivamente na simulação; nenhum valor transferido." : `Apuração cancelada/estornada: ${command.reason.trim()}`);
  }
  return reject("Operação financeira indisponível.");
}

const timestamp = z.iso.datetime({ offset: true });
const chargeSchema = z.object({ id: z.string(), patientId: z.string(), serviceId: z.string(), professionalId: z.string(), appointmentId: z.string().nullable(), packageId: z.string().nullable(), description: z.string().min(5).max(160), amountCents: cents.min(100), discountCents: cents, dueDate, method, installments: z.number().int().min(1).max(12), emission: z.enum(["draft", "issued", "cancelled"]), createdAt: timestamp, updatedAt: timestamp, revision: z.number().int().positive() });
const transactionSchema = z.object({ id: z.string(), chargeId: z.string(), installment: z.number().int().min(1).max(12), method, amountCents: cents.min(1), reportedCents: cents.min(1), status: z.enum(["reported", "confirmed", "reconciled", "failed", "cancelled", "refunded"]), date: z.iso.date(), refundDate: z.iso.date().nullable(), receiptId: z.string().nullable(), createdAt: timestamp, confirmedAt: timestamp.nullable(), reconciledAt: timestamp.nullable(), refundedAt: timestamp.nullable() });
const ruleSchema = z.object({ professionalId: z.string(), mode: z.enum(["percentage", "fixed"]), value: cents });
const lineSchema = z.object({ appointmentId: z.string(), chargeId: z.string(), useId: z.string().nullable(), baseCents: cents, amountCents: cents });
const financeSchema = z.object({ charges: z.array(chargeSchema).max(5000), transactions: z.array(transactionSchema).max(5000), packages: z.array(z.object({ id: z.string(), patientId: z.string(), serviceId: z.string(), professionalId: z.string(), name: z.string().min(5).max(120), quantity: z.number().int().min(1).max(100), totalCents: cents.min(100), status: z.enum(["active", "cancelled"]), createdAt: timestamp })).max(5000), packageUses: z.array(z.object({ id: z.string(), packageId: z.string(), appointmentId: z.string(), position: z.number().int().min(1).max(100), at: timestamp, reversedAt: timestamp.nullable() })).max(5000), payoutRules: z.array(ruleSchema).max(500), payouts: z.array(z.object({ id: z.string(), professionalId: z.string(), month: z.string().regex(/^202[67]-(0[1-9]|1[0-2])$/), rule: ruleSchema, lines: z.array(lineSchema).max(2000), adjustmentCents: z.number().int().min(-1_000_000).max(1_000_000), reason: z.string().max(500), status: z.enum(["pending", "paid", "reversed"]), createdAt: timestamp, paidAt: timestamp.nullable() })).max(5000), events: z.array(z.object({ id: z.string(), entityId: z.string(), kind: z.enum(["charge", "transaction", "package", "payout", "rule"]), message: z.string().max(1000), actor: z.string().max(80), at: timestamp })).max(5000) });
export function validFinanceData(data: ClinicData) {
 const services=getServices(data.admin),professionals=getProfessionals(data.admin);
  if (!financeSchema.safeParse(data.finance).success) return false;
  const f: FinanceData = data.finance;
  for (const [prefix, entries] of [["charge", f.charges], ["tx", f.transactions], ["pkg", f.packages], ["use", f.packageUses], ["payout", f.payouts], ["fin", f.events]] as const) {
    if (new Set(entries.map((entry) => entry.id)).size !== entries.length || entries.some((entry) => !new RegExp(`^${prefix}-[\\w-]+$`).test(entry.id) || new RegExp(`^${prefix}-\\d+$`).test(entry.id) && Number(entry.id.slice(prefix.length + 1)) >= data.nextId)) return false;
  }
  if (new Set(f.payoutRules.map((entry) => entry.professionalId)).size !== professionals.length || f.payoutRules.some((entry) => !professionals.some((p) => p.id === entry.professionalId) || entry.value > (entry.mode === "percentage" ? 10000 : 1_000_000))) return false;
  for (const charge of f.charges) {
    if (!data.patients.some((entry) => entry.id === charge.patientId) || !services.some((entry) => entry.id === charge.serviceId && entry.professionalIds.includes(charge.professionalId)) || !chargeInputSchema.safeParse(charge).success || charge.appointmentId && charge.packageId) return false;
    if (charge.appointmentId && !data.appointments.some((entry) => entry.id === charge.appointmentId && entry.patientId === charge.patientId && entry.serviceId === charge.serviceId && entry.professionalId === charge.professionalId)) return false;
    if (charge.packageId && !f.packages.some((entry) => entry.id === charge.packageId && entry.patientId === charge.patientId && entry.serviceId === charge.serviceId && entry.totalCents === netCharge(charge))) return false;
    const siblings = f.charges.filter((entry) => entry.id !== charge.id && entry.emission !== "cancelled" && charge.emission !== "cancelled" && (charge.appointmentId ? entry.appointmentId === charge.appointmentId : charge.packageId ? entry.packageId === charge.packageId : false)); if (siblings.length) return false;
    const refunded = f.transactions.filter((entry) => entry.chargeId === charge.id && entry.status === "refunded").reduce((sum, entry) => sum + entry.amountCents, 0);
    if (refunded && (refunded !== netCharge(charge) || f.transactions.some((entry) => entry.chargeId === charge.id && (isReceived(entry) || entry.status === "reported")))) return false;
    if (f.transactions.filter((entry) => entry.chargeId === charge.id && entry.status === "reported").length > 1) return false;
    if (chargeInstallments(data, charge).some((part) => part.received > part.amountCents)) return false;
  }
  for (const entry of f.transactions) {
    const charge = f.charges.find((item) => item.id === entry.chargeId);
    if (!charge || entry.installment > charge.installments || (isReceived(entry) || entry.status === "refunded" || entry.status === "reported") && charge.emission !== "issued" || entry.date > clinic.referenceDate || entry.refundDate && entry.refundDate > clinic.referenceDate) return false;
    const completed = isReceived(entry) || entry.status === "refunded";
    if (completed !== Boolean(entry.confirmedAt && entry.receiptId) || (entry.status === "reconciled" && !entry.reconciledAt) || (entry.status === "refunded") !== Boolean(entry.refundedAt && entry.refundDate)) return false;
  }
  for (const pack of f.packages) {
    if (!data.patients.some((entry) => entry.id === pack.patientId) || !services.some((entry) => entry.id === pack.serviceId && entry.professionalIds.includes(pack.professionalId))) return false;
    const uses = f.packageUses.filter((entry) => entry.packageId === pack.id && !entry.reversedAt);
    if (uses.length > pack.quantity || new Set(uses.map((entry) => entry.position)).size !== uses.length || pack.status === "cancelled" && uses.length) return false;
  }
  for (const use of f.packageUses) {
    const pack = f.packages.find((entry) => entry.id === use.packageId), appointment = data.appointments.find((entry) => entry.id === use.appointmentId);
    if (!pack || !appointment || appointment.patientId !== pack.patientId || appointment.serviceId !== pack.serviceId || appointment.professionalId !== pack.professionalId || use.position > pack.quantity || !use.reversedAt && (appointment.status !== "completed" || f.packageUses.some((entry) => entry.id !== use.id && entry.appointmentId === use.appointmentId && !entry.reversedAt) || f.charges.some((entry) => entry.appointmentId === use.appointmentId && entry.emission !== "cancelled"))) return false;
  }
  for (const payout of f.payouts) {
    if (payout.rule.professionalId !== payout.professionalId || !f.payoutRules.some((entry) => entry.professionalId === payout.professionalId) || payoutTotal(payout.lines, payout.adjustmentCents) < 0 || payout.status === "paid" && !payout.paidAt || f.payouts.some((entry) => entry.id !== payout.id && entry.status !== "reversed" && payout.status !== "reversed" && entry.professionalId === payout.professionalId && entry.month === payout.month)) return false;
    if (payout.lines.some((line) => !data.appointments.some((entry) => entry.id === line.appointmentId && entry.professionalId === payout.professionalId) || !f.charges.some((entry) => entry.id === line.chargeId))) return false;
  }
  return true;
}

