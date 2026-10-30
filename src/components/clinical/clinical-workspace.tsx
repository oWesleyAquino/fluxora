"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";

import Link from "next/link";
import { useState } from "react";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { authorizedProfessional } from "@/lib/clinic/clinical";

import { patientById, shortDate, sortAppointments, timeRange } from "@/lib/clinic/selectors";
import styles from "./clinical.module.css";

export const encounterPath = (appointmentId: string) => `/workspace/medico/atendimentos/${appointmentId}`;
export function ClinicalWorkspace({ recordsOnly = false }: { recordsOnly?: boolean }) {
const { professionalById, clinic, professionals, serviceById } = useClinicCatalog();

  const { data, ready, storageError } = useClinicData();
  const { role, clinicalProfessionalId, selectClinicalProfessional, exploring } = useDemoSession();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const notify = useToast();
  const actor = { role, professionalId: clinicalProfessionalId, exploring };
  if (!ready) return <p role="status">Carregando atendimentos…</p>;
  if (!authorizedProfessional(actor)) return <ClinicalUnavailable />;
  const professional = professionalById(clinicalProfessionalId);
  const entries = sortAppointments(data.appointments.filter((entry) => {
    const record = data.encounters.find((item) => item.appointmentId === entry.id);
    return entry.professionalId === clinicalProfessionalId && entry.date <= clinic.referenceDate && !["requested", "cancelled", "no-show"].includes(entry.status) &&
      (!recordsOnly || record) && (filter === "all" || filter === "pending" && !record || record?.status === filter) &&
      `${patientById(entry.patientId, data.patients).name} ${entry.id}`.toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR"));
  })).reverse();
  return <div className={styles.stack}>
    <div className="page-heading"><div><h1>{recordsOnly ? "Prontuários" : "Atendimentos"}</h1><p>{recordsOnly ? "Histórico por atendimento, limitado ao vínculo profissional selecionado." : "Prepare, registre e acompanhe seus atendimentos."}</p></div><Link href={recordsOnly ? "/workspace/medico/atendimentos" : "/workspace/medico/prontuarios"}>{recordsOnly ? "Ver atendimentos" : "Consultar prontuários"}</Link></div>
    <Card className={styles.panel}>
      {exploring ? <label className={styles.scope}>Profissional em demonstração<select value={clinicalProfessionalId} onChange={(event) => { if (!selectClinicalProfessional(event.target.value)) notify("Não foi possível alterar o profissional nesta sessão."); }}>
        {professionals.map((entry) => <option value={entry.id} key={entry.id}>{entry.name} · {entry.specialty}</option>)}
      </select><small className={styles.muted}>Cada experiência abre somente os registros do profissional selecionado.</small></label> : <h2>{professional.name} · {professional.specialty}</h2>}
      <p className={styles.note}>Modelos de registro demonstrativos, sem validação clínica. Use apenas conteúdo sintético. Não há diagnóstico automático, recomendação de tratamento ou assinatura profissional.</p>
      <div className={styles.fields}><label className={styles.field}>Buscar paciente ou agendamento<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <label className={styles.field}>Situação do registro<select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">Todas</option>{!recordsOnly && <option value="pending">Sem registro</option>}<option value="draft">Rascunhos</option><option value="finalized">Finalizados</option></select></label></div>
      {storageError && <p role="alert" className="storage-error">{storageError}</p>}
      <ul className={styles.list}>{entries.map((entry) => {
        const record = data.encounters.find((item) => item.appointmentId === entry.id);
        return <li key={entry.id} className={styles.item}><div><strong>{patientById(entry.patientId, data.patients).name}</strong><p>{shortDate(entry.date)} · {timeRange(entry)}</p><p className={styles.muted}>{serviceById(entry.serviceId).name} · {entry.id.toUpperCase()}</p><Badge tone={record?.status === "finalized" ? "success" : record ? "info" : "neutral"}>{record?.status === "finalized" ? "Finalizado" : record ? "Rascunho" : "Sem registro"}</Badge></div><Button asChild variant="outline"><Link href={encounterPath(entry.id)}>{record?.status === "finalized" ? "Consultar registro" : record ? "Retomar atendimento" : "Abrir atendimento"}</Link></Button></li>;
      })}</ul>
      {entries.length === 0 && <p className="empty-state">Nenhum atendimento encontrado neste vínculo e nos filtros selecionados.</p>}
    </Card>
  </div>;
}
export function ClinicalUnavailable() { return <Card className={styles.panel}><h1>Acesso clínico indisponível</h1><p>Esta experiência não possui autorização para o vínculo profissional solicitado.</p><Link href="/demo">Escolher experiência</Link></Card>; }
