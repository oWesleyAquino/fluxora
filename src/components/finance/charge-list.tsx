"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import Link from "next/link";
import { useState } from "react";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CellStack, DataTable, SecondaryText } from "@/components/ui/data-table";

import { money, patientById, shortDate } from "@/lib/clinic/selectors";
import { chargeInstallments, chargeState, emissionLabels, methodLabels } from "@/lib/finance/selectors";
import { ChargeBadge, downloadCsv, financeBase, useFinancePermissions, type FinanceAudience } from "./shared";
import styles from "./finance.module.css";

export function ChargeList({ audience, patientId }: { audience: FinanceAudience; patientId?: string }) {
const { clinic, serviceById, permitted } = useClinicCatalog();

  const { data } = useClinicData(); const { manager } = useFinancePermissions();
  const portal = audience === "patient", reception = audience === "reception", base = financeBase(audience);
  const [search, setSearch] = useState(""); const [status, setStatus] = useState(""); const [from, setFrom] = useState(""); const [to, setTo] = useState(""); const [sort, setSort] = useState("due"); const [page, setPage] = useState(0);
  const invalidDates = Boolean(from && to && from > to);
  const entries = data.finance.charges.filter((entry) => (!portal || entry.patientId === clinic.portalPatientId) && (!patientId || entry.patientId === patientId) &&
    `${patientById(entry.patientId, data.patients).name} ${entry.id}`.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")) &&
    (!status || chargeState(data, entry).label === status || entry.emission === status) && !invalidDates &&
    (!from && !to || chargeInstallments(data, entry).some((part) => (!from || part.dueDate >= from) && (!to || part.dueDate <= to))))
    .sort((a, b) => sort === "value" ? (b.amountCents - b.discountCents) - (a.amountCents - a.discountCents) : sort === "name" ? patientById(a.patientId, data.patients).name.localeCompare(patientById(b.patientId, data.patients).name, "pt-BR") : chargeState(data, a).nextDueDate.localeCompare(chargeState(data, b).nextDueDate));
  const pages = Math.max(1, Math.ceil(entries.length / 6)), current = Math.min(page, pages - 1), shown = entries.slice(current * 6, current * 6 + 6);
  const active = Boolean(search || status || from || to || sort !== "due");
  function change(action: () => void) { action(); setPage(0); }
  function clear() { setSearch(""); setStatus(""); setFrom(""); setTo(""); setSort("due"); setPage(0); }
  return <div className={styles.stack}>
    <div className={styles.heading}><div><h2>{portal ? "Minhas cobranças" : "Central de cobranças"}</h2><p className={styles.muted}>{reception ? "Situações administrativas e informação de pagamento presencial para conferência." : "Emissão, vencimento e liquidação são acompanhados separadamente."}</p></div>{manager && !portal && !reception && <Button asChild><Link href={`${base}/cobrancas/novo${patientId ? `?paciente=${patientId}` : ""}`}>Nova cobrança</Link></Button>}</div>
    <Card className={styles.panel}><label className={styles.field}>Buscar cobrança<input type="search" placeholder="Paciente ou número da cobrança" value={search} onChange={(event) => change(() => setSearch(event.target.value))} /></label>
      <details open className={styles.filtersMobile}><summary>Filtros e ordenação</summary><div className={styles.fields}>
        <label className={styles.field}>Situação da cobrança<select aria-label="Situação da cobrança" value={status} onChange={(event) => change(() => setStatus(event.target.value))}><option value="">Todas</option>{["Rascunho", "issued", "Pendente", "Parcialmente paga", "Paga", "Vencida", "Cancelada", "Reembolsada"].map((value) => <option value={value} key={value}>{value === "issued" ? "Emitida" : value}</option>)}</select></label>
        <label className={styles.field}>Vencimentos de<input type="date" value={from} onChange={(event) => change(() => setFrom(event.target.value))} /></label><label className={styles.field}>Vencimentos até<input type="date" value={to} onChange={(event) => change(() => setTo(event.target.value))} /></label>
        <label className={styles.field}>Ordenar cobranças<select aria-label="Ordenar cobranças" value={sort} onChange={(event) => change(() => setSort(event.target.value))}><option value="due">Próximo vencimento</option><option value="value">Maior valor</option><option value="name">Paciente: A–Z</option></select></label>
      </div></details>{invalidDates && <p role="alert" className={styles.error}>A data inicial deve ser anterior ou igual à final.</p>}
      <div className={styles.actions}>{active && <Button variant="outline" onClick={clear}>Limpar filtros</Button>}{manager && !portal && !reception && <Button variant="outline" disabled={!permitted("finance.export")} onClick={() => downloadCsv("fluxora-cobrancas-sinteticas", [["Cobrança", "Paciente", "Serviço", "Valor líquido (centavos)", "Saldo (centavos)", "Vencimento", "Emissão", "Liquidação", "Forma"], ...entries.map((entry) => [entry.id, patientById(entry.patientId, data.patients).name, serviceById(entry.serviceId).name, entry.amountCents - entry.discountCents, chargeState(data, entry).remaining, chargeState(data, entry).nextDueDate, emissionLabels[entry.emission], chargeState(data, entry).label, methodLabels[entry.method]])])}>Exportar CSV sintético</Button>}</div>
    </Card>
    <Card className={styles.tablePanel}><DataTable className={styles.table} columns={["12%", "14%", "16%", "12%", "11%", "21%", "7%", "7%"]} label="Cobranças; role horizontalmente para consultar todas as colunas"><caption className="sr-only">Cobranças da Clínica Aurora</caption><thead><tr>{["Cobrança", "Paciente", "Serviço", "Valor", "Vencimento", "Situação", "Forma", "Ações"].map((label) => <th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{shown.map((entry) => {
      const state = chargeState(data, entry); return <tr key={entry.id} data-charge-id={entry.id}>
        <td data-label="Cobrança"><CellStack><strong className={styles.identifier} title={entry.id.toUpperCase()}>{entry.id.replace(/^charge-apt-history-/, "Hist. ").replace(/^charge-/, "").toUpperCase()}</strong><SecondaryText>{emissionLabels[entry.emission]}</SecondaryText></CellStack></td>
        <td data-label="Paciente">{patientById(entry.patientId, data.patients).name}</td><td data-label="Serviço"><CellStack><span>{serviceById(entry.serviceId).name}</span>{entry.packageId && <SecondaryText>Pacote de sessões</SecondaryText>}</CellStack></td>
        <td data-label="Valor"><CellStack><strong className={styles.numeric}>{money(entry.amountCents - entry.discountCents)}</strong><SecondaryText>Saldo {money(state.remaining)}</SecondaryText></CellStack></td>
        <td data-label="Vencimento"><CellStack><span className={styles.numeric}>{shortDate(state.nextDueDate)}</span>{entry.installments > 1 && <SecondaryText>{entry.installments} parcelas</SecondaryText>}</CellStack></td>
        <td data-label="Situação"><ChargeBadge charge={entry} /></td><td data-label="Forma">{methodLabels[entry.method]}</td><td data-label="Ações"><Link className={styles.link} aria-label={`Abrir cobrança ${entry.id}`} href={`${base}/cobrancas/${entry.id}`}>Abrir</Link></td>
      </tr>;
    })}</tbody></DataTable>{!shown.length && <p className="empty-state">Nenhuma cobrança encontrada. Revise a busca e os filtros.</p>}
      <div className={styles.pager}><span aria-live="polite">{entries.length ? current * 6 + 1 : 0}–{Math.min((current + 1) * 6, entries.length)} de {entries.length} cobranças</span><nav aria-label="Paginação de cobranças"><Button variant="outline" disabled={current === 0} onClick={() => setPage(current - 1)}>Anterior</Button><Button variant="outline" disabled={current === pages - 1} onClick={() => setPage(current + 1)}>Próxima</Button></nav></div>
    </Card>
  </div>;
}
