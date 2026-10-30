"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import { useState } from "react";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status";
import { Drawer } from "@/components/ui/drawer";
import { useToast } from "@/components/ui/toast";

import { money, patientById, shortDate, timestampDate } from "@/lib/clinic/selectors";
import { chargeInstallments, methodLabels, transactionLabels } from "@/lib/finance/selectors";
import type { FinancialTransaction } from "@/lib/finance/types";
import { decimalInput, moneyInput, useFinancePermissions, type FinanceAudience } from "./shared";
import styles from "./finance.module.css";

export function Transactions({ audience, chargeId, reconciliation = false }: { audience: FinanceAudience; chargeId?: string; reconciliation?: boolean }) {
const { clinic } = useClinicCatalog();

  const { data, financial, storageError } = useClinicData(); const { manager } = useFinancePermissions(); const portal = audience === "patient";
  const [status, setStatus] = useState(reconciliation ? "pending" : ""); const [search, setSearch] = useState(""); const [selected, setSelected] = useState<string | null>(null); const [receipt, setReceipt] = useState(false); const [adjustment, setAdjustment] = useState(""); const [reason, setReason] = useState(""); const [error, setError] = useState(""); const notify = useToast();
  const visible = data.finance.transactions.filter((entry) => {
    const charge = data.finance.charges.find((item) => item.id === entry.chargeId)!;
    return (!chargeId || entry.chargeId === chargeId) && (!portal || charge.patientId === clinic.portalPatientId) && (!status || status === "pending" && ["reported", "confirmed"].includes(entry.status) || entry.status === status) && `${entry.id} ${charge.id} ${patientById(charge.patientId, data.patients).name}`.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR"));
  }).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const transaction = data.finance.transactions.find((entry) => entry.id === selected && (!portal || data.finance.charges.find((charge) => charge.id === entry.chargeId)?.patientId === clinic.portalPatientId));
  const charge = transaction && data.finance.charges.find((entry) => entry.id === transaction.chargeId)!;
  function run(type: "confirm-transaction" | "reconcile" | "cancel-transaction" | "adjust-transaction") {
    if (!transaction) return;
    const result = financial(type === "adjust-transaction" ? { type, id: transaction.id, amountCents: moneyInput(adjustment), reason } : { type, id: transaction.id });
    if (!result.ok) { setError(result.error ?? "Não foi possível atualizar."); return; } setError(""); notify(type === "reconcile" ? "Transação conciliada na demonstração." : type === "confirm-transaction" ? "Pagamento confirmado na simulação; recibo fictício disponível." : type === "adjust-transaction" ? "Ajuste administrativo registrado no histórico." : "Pagamento informado cancelado.");
  }
  return <Card className={styles.panel}><h2>{reconciliation ? "Conciliação demonstrativa" : portal ? "Meus pagamentos e recibos" : "Recebimentos"}</h2><p className={styles.muted}>Informado → confirmado → conciliado. Falhas e tentativas canceladas não liquidam cobranças.</p>
    <div className={styles.fields}><label className={styles.field}>Buscar transação<input type="search" value={search} placeholder="Paciente, cobrança ou transação" onChange={(event) => setSearch(event.target.value)} /></label><label className={styles.field}>Situação da transação<select aria-label="Situação da transação" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">Todas</option><option value="pending">Aguardando conferência/conciliação</option>{Object.entries(transactionLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label></div>
    <ul className={styles.list}>{visible.map((entry) => { const related = data.finance.charges.find((item) => item.id === entry.chargeId)!; return <li className={styles.item} key={entry.id} data-transaction-id={entry.id}><div><strong>{patientById(related.patientId, data.patients).name} · {money(entry.amountCents)}</strong><p>{entry.chargeId.toUpperCase()} · parcela {entry.installment} · {methodLabels[entry.method]}</p><p className={styles.muted}>{shortDate(entry.date)} · {entry.id.toUpperCase()}</p><StatusBadge tone={entry.status === "failed" ? "danger" : entry.status === "reported" ? "info" : ["confirmed","reconciled"].includes(entry.status) ? "success" : "neutral"} icon={entry.status === "refunded" ? "refund" : entry.status === "cancelled" ? "cancel" : undefined}>{transactionLabels[entry.status]}</StatusBadge></div><Button variant="outline" onClick={() => { setSelected(entry.id); setReceipt(false); setError(""); setAdjustment(decimalInput(entry.amountCents)); setReason(""); }}>Detalhar transação</Button></li>; })}</ul>{!visible.length && <p className="empty-state">Nenhuma transação para os filtros selecionados.</p>}
    <Drawer open={Boolean(transaction)} onClose={() => setSelected(null)} title={receipt ? "Recibo demonstrativo" : "Detalhes da transação"} description={receipt ? "Documento fictício, sem validade fiscal ou comprovação de pagamento real." : "Conferência local de transações sintéticas."}>
      {transaction && charge && (receipt ? <Receipt transaction={transaction} onBack={() => setReceipt(false)} /> : <>
        <h3>{patientById(charge.patientId, data.patients).name}</h3><StatusBadge tone={transaction.status === "failed" ? "danger" : transaction.status === "reported" ? "info" : ["confirmed","reconciled"].includes(transaction.status) ? "success" : "neutral"} icon={transaction.status === "refunded" ? "refund" : transaction.status === "cancelled" ? "cancel" : undefined}>{transactionLabels[transaction.status]}</StatusBadge>
        <dl className={styles.meta}><div><dt>Transação</dt><dd>{transaction.id.toUpperCase()}</dd></div><div><dt>Cobrança</dt><dd>{charge.id.toUpperCase()} · parcela {transaction.installment}</dd></div><div><dt>Valor informado</dt><dd>{money(transaction.reportedCents)}</dd></div><div><dt>Valor conferido</dt><dd>{money(transaction.amountCents)}</dd></div><div><dt>Forma</dt><dd>{methodLabels[transaction.method]}</dd></div><div><dt>Data do cenário</dt><dd>{shortDate(transaction.date)}</dd></div><div><dt>Confirmado</dt><dd>{transaction.confirmedAt ? timestampDate(transaction.confirmedAt) : "Aguardando confirmação"}</dd></div><div><dt>Conciliado</dt><dd>{transaction.reconciledAt ? timestampDate(transaction.reconciledAt) : "Não conciliado"}</dd></div></dl>
        {transaction.status === "reported" && <p className={styles.watermark}>Diferença em relação ao saldo da parcela: {money(transaction.amountCents - chargeInstallments(data, charge).find((entry) => entry.number === transaction.installment)!.remaining)}. Um valor menor pode ser confirmado como pagamento parcial; ajustes exigem justificativa.</p>}
        {manager && !portal && transaction.status === "reported" && <><h3>Ajustar valor informado</h3><div className={styles.stack}><label className={styles.field}>Valor conferido (R$)<input inputMode="decimal" value={adjustment} onChange={(event) => setAdjustment(event.target.value)} /></label><label className={styles.field}>Justificativa do ajuste<input value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} /></label></div><div className={styles.actions}><Button variant="outline" disabled={Boolean(storageError)} onClick={() => run("adjust-transaction")}>Registrar ajuste</Button><Button disabled={Boolean(storageError)} onClick={() => run("confirm-transaction")}>Confirmar pagamento informado</Button><Button variant="ghost" disabled={Boolean(storageError)} onClick={() => run("cancel-transaction")}>Cancelar pagamento informado</Button></div></>}
        {manager && !portal && transaction.status === "confirmed" && <div className={styles.actions}><Button disabled={Boolean(storageError)} onClick={() => run("reconcile")}>Conciliar transação</Button></div>}
        {transaction.receiptId && <div className={styles.actions}><Button variant="outline" onClick={() => setReceipt(true)}>Ver recibo fictício</Button></div>}
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <h3>Histórico da transação</h3><p className={styles.muted}>Registrada em {timestampDate(transaction.createdAt)}.</p><ol className="activity-list">{data.finance.events.filter((entry) => entry.entityId === transaction.id).map((entry) => <li key={entry.id}><span>{entry.message}</span><span>{entry.actor} · {timestampDate(entry.at)}</span></li>)}</ol>
      </>)}
    </Drawer>
  </Card>;
}
function Receipt({ transaction, onBack }: { transaction: FinancialTransaction; onBack: () => void }) {
  const { data } = useClinicData(); const charge = data.finance.charges.find((entry) => entry.id === transaction.chargeId)!;
  return <><p className={styles.watermark}>RECIBO FICTÍCIO — SEM VALIDADE FISCAL. NÃO COMPROVA MOVIMENTAÇÃO DE DINHEIRO OU PAGAMENTO REAL.</p><h3>Clínica Aurora</h3><p>{transaction.receiptId} · {patientById(charge.patientId, data.patients).name}</p><p>{money(transaction.amountCents)} · {methodLabels[transaction.method]} · {shortDate(transaction.date)}</p><p>{charge.id.toUpperCase()} · parcela {transaction.installment}</p><p>Situação: {transactionLabels[transaction.status]}</p><p className={styles.muted}>Sem CPF, dados bancários, documento fiscal ou assinatura profissional.</p><Button variant="outline" onClick={onBack}>Voltar à transação</Button></>;
}
