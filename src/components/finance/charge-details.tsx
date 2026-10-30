"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import Link from "next/link";
import { useState } from "react";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { useToast } from "@/components/ui/toast";
import { money, patientById, shortDate, timestampDate } from "@/lib/clinic/selectors";
import { chargeInstallments, chargeState, emissionLabels, methodLabels } from "@/lib/finance/selectors";
import type { Charge, PaymentMethod } from "@/lib/finance/types";
import { ChargeBadge, decimalInput, financeBase, moneyInput, useFinancePermissions, type FinanceAudience } from "./shared";
import { ChargeForm } from "./charge-form";
import { Transactions } from "./transactions";
import styles from "./finance.module.css";

export function ChargeDetails({ audience, charge }: { audience: FinanceAudience; charge: Charge }) { return <Details key={`${charge.id}:${charge.revision}`} audience={audience} charge={charge} />; }
function Details({ audience, charge }: { audience: FinanceAudience; charge: Charge }) {
const { serviceById } = useClinicCatalog();

  const { data, financial, storageError } = useClinicData(); const { manager } = useFinancePermissions(); const notify = useToast();
  const [editing, setEditing] = useState(false); const [paying, setPaying] = useState(false); const [version, setVersion] = useState(0); const [action, setAction] = useState<"cancel-charge" | "refund-charge" | null>(null); const [reason, setReason] = useState(""); const [error, setError] = useState("");
  const portal = audience === "patient", reception = audience === "reception", manage = manager && !portal && !reception;
  const state = chargeState(data, charge), parts = chargeInstallments(data, charge), pending = data.finance.transactions.some((entry) => entry.chargeId === charge.id && entry.status === "reported");
  const canEdit = manage && !charge.packageId && charge.emission !== "cancelled" && !data.finance.transactions.some((entry) => entry.chargeId === charge.id && ["reported", "confirmed", "reconciled", "refunded"].includes(entry.status));
  if (editing) return <ChargeForm audience={audience} charge={charge} />;
  return <div className={styles.stack}><Card className={styles.panel}>
    <div className={styles.heading}><div><h2>{charge.id.toUpperCase()}</h2><p>{patientById(charge.patientId, data.patients).name} · {serviceById(charge.serviceId).name}</p><ChargeBadge charge={charge} /></div><Link href={`${financeBase(audience)}/cobrancas`}>Voltar às cobranças</Link></div>
    <dl className={styles.meta}><div><dt>Emissão</dt><dd>{emissionLabels[charge.emission]}</dd></div><div><dt>Valor líquido</dt><dd>{money(charge.amountCents - charge.discountCents)}</dd></div><div><dt>Desconto</dt><dd>{money(charge.discountCents)}</dd></div><div><dt>Recebido na simulação</dt><dd>{money(state.received)}</dd></div><div><dt>Saldo a receber</dt><dd>{money(state.remaining)}</dd></div><div><dt>Forma prevista</dt><dd>{methodLabels[charge.method]}</dd></div>{!reception && <><div><dt>Descrição administrativa</dt><dd>{charge.description}</dd></div><div><dt>Vínculo</dt><dd>{charge.appointmentId?.toUpperCase() ?? charge.packageId?.toUpperCase() ?? "Cobrança avulsa"}</dd></div></>}</dl>
    {charge.appointmentId && data.appointments.some((entry) => entry.id === charge.appointmentId && ["cancelled", "no-show"].includes(entry.status)) && <p className={styles.watermark}>Agendamento cancelado ou com ausência. O financeiro deve revisar esta cobrança; não houve cancelamento financeiro automático.</p>}
    <h3>Parcelas e vencimentos</h3><ul className={styles.list}>{parts.map((part) => <li className={styles.item} key={part.number}><span>Parcela {part.number} · {shortDate(part.dueDate)}</span><span className={styles.numeric}>{money(part.amountCents)} · saldo {money(state.refunded || charge.emission !== "issued" ? 0 : part.remaining)}</span></li>)}</ul>
    {pending && <p className={styles.watermark}>Pagamento informado aguardando conferência do financeiro. A cobrança ainda não foi liquidada por esse lançamento.</p>}
    {reception && charge.installments > 1 && <p className={styles.muted}>O registro presencial não está habilitado para cobranças parceladas. Consulte o financeiro.</p>}
    <div className={styles.actions}>{state.remaining > 0 && !pending && (!reception || charge.installments === 1) && <Button disabled={Boolean(storageError)||!portal&&!reception&&!manager} onClick={() => { setVersion(version + 1); setPaying(true); }}>{reception ? "Informar pagamento presencial" : "Simular pagamento"}</Button>}{canEdit && <Button variant="outline" onClick={() => setEditing(true)}>Editar cobrança</Button>}
      {manage && state.paid && <Button variant="outline" disabled={Boolean(storageError)} onClick={() => setAction("refund-charge")}>Simular reembolso integral</Button>}
      {manage && !state.paid && !state.refunded && !pending && charge.emission !== "cancelled" && state.received === 0 && <Button variant="ghost" disabled={Boolean(storageError)} onClick={() => setAction("cancel-charge")}>Cancelar cobrança</Button>}
    </div>
    {manage && <><h3>Histórico da cobrança</h3><ol className="activity-list">{data.finance.events.filter((entry) => entry.entityId === charge.id).map((entry) => <li key={entry.id}><span>{entry.message}</span><span>{entry.actor} · {timestampDate(entry.at)}</span></li>)}</ol></>}
  </Card>
    {!reception && <Transactions audience={audience} chargeId={charge.id} />}
    <PaymentPanel key={version} open={paying} onClose={() => setPaying(false)} charge={charge} reception={reception} />
    <Drawer open={action !== null} onClose={() => setAction(null)} title={action === "refund-charge" ? "Reembolso demonstrativo" : "Cancelar cobrança"} description="Operação local com histórico; nenhum valor será movimentado."><form onSubmit={(event) => { event.preventDefault(); if (!action) return; const result = financial({ type: action, id: charge.id, reason }); if (!result.ok) { setError(result.error ?? "Não foi possível atualizar."); return; } setError(""); setAction(null); notify(action === "refund-charge" ? "Reembolso integral registrado na simulação." : "Cobrança cancelada."); }}><label className={styles.field}>Motivo<input value={reason} onChange={(event) => setReason(event.target.value)} minLength={5} maxLength={500} required /></label>{error && <p role="alert" className={styles.error}>{error}</p>}<div className={styles.actions}><Button type="submit" disabled={Boolean(storageError)}>Confirmar {action === "refund-charge" ? "reembolso simulado" : "cancelamento"}</Button></div></form></Drawer>
  </div>;
}
function PaymentPanel({ charge, open, onClose, reception }: { charge: Charge; open: boolean; onClose: () => void; reception: boolean }) {
  const { data, financial, storageError } = useClinicData(); const parts = chargeInstallments(data, charge).filter((entry) => entry.remaining > 0);
  const [part, setPart] = useState(parts[0]?.number ?? 1); const [method, setMethod] = useState<PaymentMethod>(reception ? "cash" : charge.method); const [amount, setAmount] = useState(decimalInput(parts[0]?.remaining ?? 0)); const [error, setError] = useState(""); const notify = useToast();
  const instructions = { pix: "Não há chave ou QR Code Pix. Os controles abaixo registram apenas uma simulação local.", card: "Não informe número, validade ou código de cartão. Nenhum dado de cartão será solicitado ou processado.", boleto: "Não há código de barras ou boleto bancário. Nenhum documento pagável será emitido.", cash: "Registro administrativo local. A recepção informa o valor; o financeiro confere antes da confirmação." };
  function simulate(outcome: "reported" | "confirmed" | "failed" | "cancelled") {
    const result = financial({ type: "payment", chargeId: charge.id, installment: part, method, amountCents: moneyInput(amount), outcome });
    if (!result.ok) { setError(result.error ?? "Não foi possível registrar a simulação."); return; }
    notify(outcome === "confirmed" ? "Confirmação simulada registrada; nenhum pagamento real foi processado." : outcome === "reported" ? "Pagamento informado para conferência do financeiro." : outcome === "failed" ? "Falha simulada registrada. O saldo permanece pendente." : "Tentativa cancelada na simulação. O saldo permanece pendente."); onClose();
  }
  return <Drawer open={open} onClose={onClose} title={reception ? "Informar pagamento presencial" : "Simular pagamento"} description="Nenhuma operação bancária ou movimentação financeira real será realizada."><p>{charge.id.toUpperCase()} · {patientById(charge.patientId, data.patients).name}</p><div className={styles.stack}>
    <label className={styles.field}>Parcela do pagamento<select aria-label="Parcela do pagamento" value={part} onChange={(event) => { const selected = parts.find((entry) => entry.number === Number(event.target.value))!; setPart(selected.number); setAmount(decimalInput(selected.remaining)); }}>{parts.map((entry) => <option key={entry.number} value={entry.number}>{entry.number} · saldo {money(entry.remaining)} · {shortDate(entry.dueDate)}</option>)}</select></label>
    <label className={styles.field}>Forma do pagamento<select aria-label="Forma do pagamento" disabled={reception || charge.installments > 1} value={method} onChange={(event) => setMethod(event.target.value as PaymentMethod)}>{Object.entries(methodLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label>
    <label className={styles.field}>Valor do pagamento (R$)<input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
  </div><p className={styles.watermark}>{instructions[method]}</p>{error && <p role="alert" className={styles.error}>{error}</p>}<div className={styles.actions}>{!reception && <Button disabled={Boolean(storageError)} onClick={() => simulate("confirmed")}>Simular confirmação</Button>}<Button variant="outline" disabled={Boolean(storageError)} onClick={() => simulate("reported")}>{reception ? "Registrar valor informado" : "Informar para conferência"}</Button>{!reception && <><Button variant="ghost" disabled={Boolean(storageError)} onClick={() => simulate("failed")}>Simular falha</Button><Button variant="ghost" disabled={Boolean(storageError)} onClick={() => simulate("cancelled")}>Simular tentativa cancelada</Button></>}</div></Drawer>;
}
