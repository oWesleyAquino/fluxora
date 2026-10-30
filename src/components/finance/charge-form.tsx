"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

import { money, patientById, shortDate } from "@/lib/clinic/selectors";
import { chargeInputSchema } from "@/lib/finance/operations";
import { methodLabels } from "@/lib/finance/selectors";
import type { Charge, ChargeInput, PaymentMethod } from "@/lib/finance/types";
import { decimalInput, financeBase, moneyInput, useUnsavedChanges, type FinanceAudience } from "./shared";
import styles from "./finance.module.css";

export function ChargeForm({ audience, charge }: { audience: FinanceAudience; charge?: Charge }) {
const { services, serviceById, clinic } = useClinicCatalog();

  const { data, financial, storageError } = useClinicData(); const params = useSearchParams(); const prefix = useId(); const router = useRouter(); const notify = useToast();
  const appointment = data.appointments.find((entry) => entry.id === params.get("agendamento"));
  const [input, setInput] = useState<ChargeInput>(() => ({ patientId: charge?.patientId ?? appointment?.patientId ?? params.get("paciente") ?? "", serviceId: charge?.serviceId ?? appointment?.serviceId ?? services[0].id, appointmentId: charge?.appointmentId ?? appointment?.id ?? null, description: charge?.description ?? (appointment ? serviceById(appointment.serviceId).name : "Consulta médica"), amountCents: charge?.amountCents ?? appointment?.amountCents ?? services[0].amountCents, discountCents: charge?.discountCents ?? 0, dueDate: charge?.dueDate ?? clinic.referenceDate, method: charge?.method ?? "pix", installments: charge?.installments ?? 1 }));
  const [amount, setAmount] = useState(decimalInput(input.amountCents)); const [discount, setDiscount] = useState(decimalInput(input.discountCents));
  const [step, setStep] = useState(0); const [errors, setErrors] = useState<Record<string, string>>({}); const [error, setError] = useState(""); const [dirty, setDirty] = useState(false); const [saving, setSaving] = useState(false);
  useUnsavedChanges(dirty);
  const base = financeBase(audience);
  function update<K extends keyof ChargeInput>(key: K, value: ChargeInput[K]) { setInput((previous) => ({ ...previous, [key]: value })); setDirty(true); }
  function review() {
    const value = { ...input, amountCents: moneyInput(amount), discountCents: moneyInput(discount) }; const parsed = chargeInputSchema.safeParse(value);
    if (!parsed.success) { const fields = Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message])); if (!input.patientId) fields.patientId = "Selecione um paciente."; setErrors(fields); setError("Revise os campos indicados."); document.getElementById(`${prefix}-${Object.keys(fields)[0]}`)?.focus(); return; }
    setInput(parsed.data); setErrors({}); setError(""); setStep(1);
  }
  function save(issue: boolean) { setSaving(true); const result = financial({ type: "save-charge", input, id: charge?.id, revision: charge?.revision, issue }); if (!result.ok) { setError(result.error ?? "Não foi possível salvar."); setSaving(false); return; } setDirty(false); notify(issue ? "Cobrança emitida na demonstração. Nenhum envio externo foi realizado." : "Cobrança salva como rascunho."); router.push(`${base}/cobrancas/${charge?.id ?? `charge-${data.nextId}`}`); }
  function fieldError(key: string) { return errors[key] ? <span className={styles.error} id={`${prefix}-${key}-error`}>{errors[key]}</span> : null; }
  const attrs = (key: string) => ({ id: `${prefix}-${key}`, "aria-invalid": Boolean(errors[key]), "aria-describedby": errors[key] ? `${prefix}-${key}-error` : undefined });
  return <Card className={styles.panel}><div className={styles.heading}><div><h2>{charge ? "Editar cobrança" : "Nova cobrança"}</h2><p className={styles.muted}>1. Dados administrativos → 2. Revisão e confirmação</p></div><Link href={`${base}/cobrancas`}>Voltar às cobranças</Link></div>
    <p className={styles.muted}>Campos com * são obrigatórios. Não inclua informações clínicas. Desconto autorizado nesta demonstração: até 50%.</p><p role="status" className={styles.muted}>{dirty ? "Alterações não salvas" : "Sem alterações pendentes"}</p>
    <form noValidate onSubmit={(event) => { event.preventDefault(); if (step === 0) review(); }}>
      {step === 0 ? <div className={styles.fields}>
        <label className={styles.field}>Paciente *<select {...attrs("patientId")} aria-label="Paciente da cobrança" value={input.patientId} onChange={(event) => { update("patientId", event.target.value); update("appointmentId", null); }}><option value="">Selecione um paciente</option>{data.patients.filter((entry) => entry.status === "active").map((entry) => <option value={entry.id} key={entry.id}>{entry.name} · {entry.id.toUpperCase()}</option>)}</select>{fieldError("patientId")}</label>
        <label className={styles.field}>Serviço *<select {...attrs("serviceId")} aria-label="Serviço da cobrança" value={input.serviceId} onChange={(event) => { const service = serviceById(event.target.value); update("serviceId", service.id); update("description", service.name); update("appointmentId", null); setAmount(decimalInput(service.amountCents)); }} >{services.map((entry) => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</select>{fieldError("serviceId")}</label>
        <label className={styles.field}>Agendamento relacionado<select aria-label="Agendamento da cobrança" value={input.appointmentId ?? ""} onChange={(event) => update("appointmentId", event.target.value || null)}><option value="">Sem agendamento individual</option>{data.appointments.filter((entry) => entry.patientId === input.patientId && entry.serviceId === input.serviceId && !["cancelled", "no-show"].includes(entry.status)).map((entry) => <option value={entry.id} key={entry.id}>{shortDate(entry.date)} · {entry.time} · {entry.id.toUpperCase()}</option>)}</select><small>O vínculo é conferido ao salvar; não cria nem altera registros clínicos.</small></label>
        <label className={styles.field}>Descrição administrativa *<input {...attrs("description")} value={input.description} maxLength={160} onChange={(event) => update("description", event.target.value)} />{fieldError("description")}</label>
        <label className={styles.field}>Valor (R$) *<input {...attrs("amountCents")} inputMode="decimal" value={amount} onChange={(event) => { setAmount(event.target.value); setDirty(true); }} />{fieldError("amountCents")}</label>
        <label className={styles.field}>Desconto autorizado (R$)<input {...attrs("discountCents")} inputMode="decimal" value={discount} onChange={(event) => { setDiscount(event.target.value); setDirty(true); }} />{fieldError("discountCents")}</label>
        <label className={styles.field}>Vencimento *<input {...attrs("dueDate")} type="date" min="2026-01-01" max="2027-12-31" value={input.dueDate} onChange={(event) => update("dueDate", event.target.value)} />{fieldError("dueDate")}</label>
        <label className={styles.field}>Forma de pagamento *<select aria-label="Forma da cobrança" value={input.method} onChange={(event) => { update("method", event.target.value as PaymentMethod); update("installments", 1); }}>{Object.entries(methodLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label>
        <label className={styles.field}>Quantidade de parcelas<select aria-label="Quantidade de parcelas" disabled={input.method !== "card"} value={input.installments} onChange={(event) => update("installments", Number(event.target.value))}>{Array.from({ length: 12 }, (_, index) => <option key={index} value={index + 1}>{index + 1}{index === 0 ? " · à vista" : " · mensais, sem juros simulados"}</option>)}</select>{fieldError("installments")}</label>
      </div> : <><h3>Revisar cobrança</h3><dl className={styles.meta}><div><dt>Paciente</dt><dd>{patientById(input.patientId, data.patients).name}</dd></div><div><dt>Serviço</dt><dd>{serviceById(input.serviceId).name}</dd></div><div><dt>Vínculo</dt><dd>{input.appointmentId?.toUpperCase() ?? "Sem agendamento individual"}</dd></div><div><dt>Descrição</dt><dd>{input.description}</dd></div><div><dt>Valor e desconto</dt><dd>{money(input.amountCents)} − {money(input.discountCents)}</dd></div><div><dt>Total líquido</dt><dd>{money(input.amountCents - input.discountCents)}</dd></div><div><dt>Primeiro vencimento</dt><dd>{shortDate(input.dueDate)}</dd></div><div><dt>Condição</dt><dd>{methodLabels[input.method]} · {input.installments} parcela(s) mensais</dd></div></dl><p className={styles.muted}>A emissão registra uma cobrança na sessão. Não envia boleto, Pix ou mensagem ao paciente.</p></>}
      {error && <p role="alert" className={styles.error}>{error}</p>}<div className={styles.actions}>{step === 0 ? <Button type="submit">Revisar cobrança</Button> : <><Button disabled={Boolean(storageError) || saving} onClick={() => save(true)}>{saving ? "Salvando…" : charge?.emission === "issued" ? "Confirmar alterações" : "Confirmar emissão"}</Button>{charge?.emission !== "issued" && <Button variant="outline" disabled={Boolean(storageError) || saving} onClick={() => save(false)}>Salvar rascunho</Button>}<Button variant="ghost" onClick={() => setStep(0)}>Voltar aos dados</Button></>}</div>
    </form>
  </Card>;
}
