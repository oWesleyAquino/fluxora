"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import Link from "next/link";
import { useState } from "react";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";

import { money, patientById, shortDate, timestampDate } from "@/lib/clinic/selectors";
import { cashEvents, chargeState, financeMetrics } from "@/lib/finance/selectors";
import { downloadCsv, financeBase, type FinanceAudience } from "./shared";
import styles from "./finance.module.css";

export function FinanceDashboard({ audience, report = false }: { audience: FinanceAudience; report?: boolean }) {
const { services, professionals, permitted } = useClinicCatalog();

  const { data } = useClinicData(); const [start, setStart] = useState("2026-10-01"); const [end, setEnd] = useState("2026-10-31");
  const valid = Boolean(start && end && start <= end), metrics = financeMetrics(data, start, end), cash = cashEvents(data, start, end), base = financeBase(audience);
  const serviceTotals = services.map((service) => ({ ...service, value: cash.filter((event) => data.finance.charges.find((charge) => charge.id === event.chargeId)?.serviceId === service.id).reduce((sum, event) => sum + event.amountCents, 0) }));
  const dates = valid ? Math.floor((Date.parse(`${end}T12:00:00Z`) - Date.parse(`${start}T12:00:00Z`)) / 86400000) + 1 : 0;
  const buckets = Array.from({ length: Math.min(7, Math.max(0, dates)) }, (_, index) => {
    const first = new Date(Date.parse(`${start}T12:00:00Z`) + Math.floor(index * dates / Math.min(7, dates)) * 86400000).toISOString().slice(0, 10);
    const last = new Date(Date.parse(`${start}T12:00:00Z`) + (Math.floor((index + 1) * dates / Math.min(7, dates)) - 1) * 86400000).toISOString().slice(0, 10);
    return { first, last, value: cash.filter((entry) => entry.date >= first && entry.date <= last).reduce((sum, entry) => sum + entry.amountCents, 0) };
  });
  const max = Math.max(1, ...buckets.map((entry) => Math.abs(entry.value)));
  const cancelledAppointments = data.finance.charges.filter((entry) => chargeState(data, entry).remaining > 0 && data.appointments.some((appointment) => appointment.id === entry.appointmentId && ["cancelled", "no-show"].includes(appointment.status)));
  return <div className={styles.stack}><Card className={styles.panel}><h2>{report ? "Relatórios financeiros" : "Operação do período"}</h2><div className={styles.fields}><label className={styles.field}>Período financeiro de<input type="date" min="2026-01-01" max="2028-12-31" value={start} onChange={(event) => setStart(event.target.value)} /></label><label className={styles.field}>Período financeiro até<input type="date" min="2026-01-01" max="2028-12-31" value={end} onChange={(event) => setEnd(event.target.value)} /></label></div><p className={styles.muted}>Recebimentos líquidos por data financeira; a receber/vencidas consideram somente parcelas com vencimento no período. Horário de referência do cenário: 29/10/2026, 09:00.</p>{!valid && <p className={styles.error} role="alert">Informe um intervalo válido.</p>}</Card>
    {valid && <><div className={styles.stats}>{[{ label: "Recebimentos do período", value: money(metrics.received), detail: "Confirmados, líquidos de estornos" }, { label: "A receber no período", value: money(metrics.outstanding), detail: "Saldo das parcelas emitidas" }, { label: "Cobranças vencidas", value: money(metrics.overdueCents), detail: `${metrics.overdue.length} cobranças exigem atenção` }, { label: "Pagamentos para conferir", value: String(metrics.pending.length), detail: "Informados ou confirmados sem conciliação" }].map((stat) => <Card className={styles.stat} key={stat.label} data-finance-stat={stat.label}><span className={styles.muted}>{stat.label}</span><strong>{stat.value}</strong><span className={styles.muted}>{stat.detail}</span></Card>)}</div>
      {!report && <Card className={styles.panel}><h2>Ações prioritárias</h2><ul className={styles.list}><li className={styles.item}><div><strong>Conferir pagamentos</strong><p>{metrics.pending.length} transações pendentes neste período.</p></div><Link className={styles.link} href={`${base}/conciliacao`}>Abrir conciliação</Link></li><li className={styles.item}><div><strong>Revisar vencimentos</strong><p>{metrics.overdue.length} cobranças com parcelas vencidas.</p></div><Link className={styles.link} href={`${base}/cobrancas`}>Abrir cobranças</Link></li>{cancelledAppointments.map((entry) => <li className={styles.item} key={entry.id}><div><strong>Agendamento encerrado com saldo pendente</strong><p>{patientById(entry.patientId, data.patients).name} · {entry.id.toUpperCase()}</p></div><Link className={styles.link} href={`${base}/cobrancas/${entry.id}`}>Revisar cobrança</Link></li>)}</ul></Card>}
      <div className={styles.split}><Card className={styles.panel}><h2>Recebimentos por período</h2><p className={styles.muted}>Valores líquidos. Use foco, toque ou hover para consultar cada intervalo.</p><figure className={styles.chart} aria-label="Gráfico de recebimentos líquidos">{buckets.map((entry) => <Tooltip key={entry.first} content={`${shortDate(entry.first)} a ${shortDate(entry.last)}: ${money(entry.value)}`}>
        {(id) => <div className={styles.chartColumn} tabIndex={0} role="group" aria-describedby={id} aria-label={`Recebimentos de ${shortDate(entry.first)} a ${shortDate(entry.last)}: ${money(entry.value)}`}><span style={{ height: 150, display: "flex", alignItems: "end" }} aria-hidden="true"><span className={styles.bar} style={{ height: `${Math.abs(entry.value) / max * 100}%`, background: entry.value < 0 ? "var(--danger)" : undefined }} /></span><span>{shortDate(entry.first).slice(0, 5)}</span></div>}
      </Tooltip>)}</figure></Card><Card className={styles.panel}><h2>Receita recebida por serviço</h2><ul className={styles.list}>{serviceTotals.map((entry) => <li key={entry.id}><div className={styles.heading}><span>{entry.name}</span><strong className={styles.numeric}>{money(entry.value)}</strong></div><span className={styles.serviceBar} aria-hidden="true" style={{ width: `${Math.abs(entry.value) / Math.max(1, ...serviceTotals.map((service) => Math.abs(service.value))) * 100}%` }} /></li>)}</ul></Card></div>
      {report ? <Card className={styles.panel}><h2>Resumo por profissional</h2><p className={styles.muted}>Recebimentos agrupados pelo vínculo administrativo do serviço. A elegibilidade para repasse é apurada separadamente por competência.</p><ul className={styles.list}>{professionals.map((entry) => {
        const received = cash.filter((event) => data.finance.charges.find((charge) => charge.id === event.chargeId)?.professionalId === entry.id).reduce((sum, event) => sum + event.amountCents, 0);
        return <li key={entry.id} className={styles.item}><strong>{entry.name}</strong><span>Recebido no período {money(received)}</span></li>;
      })}</ul><Button variant="outline" disabled={!permitted("finance.export")} onClick={() => downloadCsv("fluxora-relatorio-financeiro-sintetico", [["Período inicial", "Período final", "Serviço", "Recebido líquido (centavos)"], ...serviceTotals.map((entry) => [start, end, entry.name, entry.value])])}>Exportar relatório sintético</Button></Card> : <Card className={styles.panel}><h2>Atividades financeiras recentes</h2><ol className="activity-list">{data.finance.events.slice(0, 8).map((entry) => <li key={entry.id}><span>{entry.message}</span><span>{entry.actor} · {timestampDate(entry.at)}</span></li>)}</ol></Card>}
    </>}
  </div>;
}
