"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Drawer } from "@/components/ui/drawer";
import { useToast } from "@/components/ui/toast";
import { authorizedProfessional, clinicalModels } from "@/lib/clinic/clinical";

import { patientById, shortDate, timeRange, timestampDate } from "@/lib/clinic/selectors";
import type { Appointment, ClinicalEncounter } from "@/lib/clinic/types";
import { ClinicalUnavailable } from "./clinical-workspace";
import { ClinicalHistory } from "./clinical-history";
import { ClinicalDocuments } from "./clinical-documents";
import { AppointmentBillingLink } from "@/components/finance/integrations";
import styles from "./clinical.module.css";

export function EncounterScreen({ appointmentId }: { appointmentId: string }) {
const { clinic } = useClinicCatalog();

  const { data, ready, clinical, storageError } = useClinicData();
  const { role, clinicalProfessionalId, resetVersion, exploring } = useDemoSession();
  const [error, setError] = useState("");
  if (!ready) return <p role="status">Carregando atendimento…</p>;
  const appointment = data.appointments.find((entry) => entry.id === appointmentId && entry.professionalId === clinicalProfessionalId);
  if (!authorizedProfessional({ role, professionalId: clinicalProfessionalId, exploring }) || !appointment) return <ClinicalUnavailable />;
  const record = data.encounters.find((entry) => entry.appointmentId === appointmentId);
  return record ? <EncounterEditor key={`${record.id}:${resetVersion}`} appointment={appointment} record={record} /> : <div className={styles.stack}>
    <EncounterHeader appointment={appointment} />
    <Card className={styles.panel}><h2>Iniciar registro</h2><p>O rascunho será vinculado a este agendamento e ao profissional responsável. O registro não será disponibilizado ao paciente automaticamente.</p>
      <p className={styles.note}>Modelo demonstrativo, não validado para prática clínica. Preencha somente informações sintéticas.</p>
      {appointment.date > clinic.referenceDate && <p>O atendimento estará disponível na data do agendamento.</p>}
      {["requested", "cancelled", "no-show"].includes(appointment.status) && <p>Este agendamento não está liberado para atendimento. Solicitações dependem de confirmação da recepção.</p>}
      {error && <p className="storage-error" role="alert">{error}</p>}
      <Button disabled={Boolean(storageError) || appointment.date > clinic.referenceDate || ["requested", "cancelled", "no-show"].includes(appointment.status)} onClick={() => { const result = clinical({ type: "start", appointmentId }); if (!result.ok) setError(result.error ?? "Não foi possível iniciar."); }}>Iniciar atendimento</Button>
    </Card>
    <Card className={styles.panel}><ClinicalHistory patientId={appointment.patientId} /></Card>
  </div>;
}

function EncounterHeader({ appointment }: { appointment: Appointment }) {
const { professionalById, serviceById, roomById } = useClinicCatalog();

  const { data } = useClinicData();
  const patient = patientById(appointment.patientId, data.patients);
  const professional = professionalById(appointment.professionalId);
  return <Card className={styles.panel}>
    <div className="page-heading"><div><p className="eyebrow">Atendimento · {appointment.id.toUpperCase()}</p><h1>{patient.name}</h1><p>{professional.name} · {professional.specialty}</p></div><Link href="/workspace/medico/atendimentos">Todos os atendimentos</Link></div>
    <dl className={styles.meta}><div><dt>Agendamento</dt><dd>{shortDate(appointment.date)} · {timeRange(appointment)}</dd></div><div><dt>Serviço e local</dt><dd>{serviceById(appointment.serviceId).name} · {roomById(appointment.roomId).name}</dd></div><div><dt>Paciente</dt><dd>{patient.id.toUpperCase()} · <Link href={`/workspace/medico/pacientes/${patient.id}`}>Abrir ficha do paciente</Link></dd></div></dl>
    <AppointmentBillingLink appointment={appointment} role="doctor" />
  </Card>;
}

function EncounterEditor({ appointment, record }: { appointment: Appointment; record: ClinicalEncounter }) {
const { clinic, professionalById } = useClinicCatalog();

  const { clinical, storageError } = useClinicData();
  const [fields, setFields] = useState({ ...record.fields });
  const [base, setBase] = useState(JSON.stringify(record.fields));
  const [revision, setRevision] = useState(record.revisions.length);
  const [review, setReview] = useState(false);
  const [amending, setAmending] = useState(false);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState(false);
  const prefix = useId();
  const notify = useToast();
  const finalized = record.status === "finalized";
  const unavailable = ["cancelled", "no-show"].includes(appointment.status);
  const future = `${appointment.date}T${appointment.time}` > `${clinic.referenceDate}T${clinic.referenceTime}`;
  const dirty = !finalized && JSON.stringify(fields) !== base;
  const model = clinicalModels[record.professionalId];
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    const navigate = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!target || event.defaultPrevented || target.getAttribute("href")?.startsWith("#")) return;
      if (!window.confirm("Há alterações não salvas no atendimento. Sair e descartar essas alterações?")) { event.preventDefault(); event.stopPropagation(); }
    };
    window.addEventListener("beforeunload", unload); document.addEventListener("click", navigate, true);
    return () => { window.removeEventListener("beforeunload", unload); document.removeEventListener("click", navigate, true); };
  }, [dirty]);

  function persist(finalize = false) {
    const result = clinical({ type: finalize ? "finalize" : "save", encounterId: record.id, fields, expectedRevision: revision });
    if (!result.ok) { setError(result.error ?? "Não foi possível salvar."); return; }
    setFields(Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value.trim()])));
    setBase(JSON.stringify(Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value.trim()]))));
    setRevision(revision + 1); setError(""); setReview(false);
    notify(finalize ? "Atendimento finalizado. Agenda e histórico atualizados. Nenhuma assinatura foi realizada." : "Rascunho salvo nesta sessão.");
  }
  function openReview() {
    setInvalid(true);
    const missing = model.find((field) => fields[field.key].trim().length < 3);
    if (missing) { setError("Revise os campos indicados antes de finalizar."); document.getElementById(`${prefix}-${missing.key}`)?.focus(); return; }
    setError(""); setReview(true);
  }
  return <div className={styles.stack}>
    <EncounterHeader appointment={appointment} />
    <Card className={styles.panel}>
      <Badge tone={finalized ? "success" : "primary"}>{finalized ? "Finalizado · sem assinatura" : "Rascunho"}</Badge>
      <h2 style={{ marginTop: 16 }}>Registro de {professionalById(record.professionalId).specialty}</h2>
      <p className={styles.note}>Modelo demonstrativo, sem validação clínica. Não insira dados reais. Salvar preserva o rascunho; finalizar encerra o registro. Assinatura profissional não está implementada.</p>
      {unavailable && !finalized && <p className="action-notice">Agendamento encerrado pela recepção. O rascunho foi preservado somente para consulta.</p>}
      {future && !finalized && <p className="action-notice">Horário futuro em relação ao cenário (29/10/2026, 09:00). Você pode preparar um rascunho; a finalização ainda está indisponível.</p>}
      {!finalized && <p role="status" className={styles.muted}>{dirty ? "Alterações não salvas" : `Último salvamento: ${timestampDate(record.updatedAt)}`}</p>}
      <form onSubmit={(event) => { event.preventDefault(); persist(); }}>
        <div className={styles.fields}>{model.map((field) => <div className={styles.field} key={field.key}>
          {finalized || unavailable ? <><h3>{field.label}</h3><p className={styles.text}>{record.fields[field.key] || "Não preenchido no rascunho."}</p></> : <><label htmlFor={`${prefix}-${field.key}`}>{field.label} *</label><textarea id={`${prefix}-${field.key}`} rows={5} maxLength={5000} value={fields[field.key]} onChange={(event) => setFields({ ...fields, [field.key]: event.target.value })} aria-invalid={invalid && fields[field.key].trim().length < 3} aria-describedby={`${prefix}-${field.key}-help`} /><small id={`${prefix}-${field.key}-help`}>{invalid && fields[field.key].trim().length < 3 ? "Preencha ao menos 3 caracteres para finalizar." : "Até 5.000 caracteres. Obrigatório somente para finalizar."}</small></>}
        </div>)}</div>
        {error && !review && !amending && <p className="storage-error" role="alert">{error}</p>}
        {!finalized && !unavailable && <div className={styles.actions}><Button type="submit" disabled={Boolean(storageError)}>Salvar rascunho</Button><Button variant="outline" disabled={Boolean(storageError) || future} onClick={openReview}>Revisar e finalizar</Button></div>}
      </form>
      {finalized && <><p className={styles.muted}>Finalizado em {timestampDate(record.finalizedAt!)}. O conteúdo original é preservado; correções são adicionadas como retificações.</p><Button variant="outline" disabled={Boolean(storageError)} onClick={() => { setError(""); setAmending(true); }}>Adicionar retificação</Button></>}
    </Card>
    <Card className={styles.panel}><h2>Histórico de alterações</h2><ol className={styles.history}>{record.revisions.map((entry, index) => <li key={entry.id}><details><summary>Revisão {index + 1} · {entry.action === "amended" ? "Retificação" : entry.action === "finalized" ? "Finalização" : "Rascunho"} · {timestampDate(entry.at)}</summary><p>{professionalById(record.professionalId).name}</p>{entry.action === "amended" ? <><h3>Motivo</h3><p className={styles.text}>{entry.reason}</p><h3>Retificação</h3><p className={styles.text}>{entry.note}</p></> : model.map((field) => <div key={field.key}><h3>{field.label}</h3><p className={styles.text}>{entry.fields[field.key] || "Não preenchido."}</p></div>)}</details></li>)}</ol></Card>
    <Card className={styles.panel}><ClinicalHistory patientId={record.patientId} excludeId={record.id} /></Card>
    {finalized && <ClinicalDocuments encounterId={record.id} />}
    <Drawer open={review} onClose={() => setReview(false)} title="Revisar e finalizar atendimento" description="Finalizar encerra o registro; não assina nem libera documentos ao paciente.">
      <div className={styles.review}>{model.map((field) => <section key={field.key}><h3>{field.label}</h3><p className={styles.text}>{fields[field.key]}</p></section>)}</div><p className={styles.note}>Após finalizar, o conteúdo original ficará bloqueado. Correções serão feitas por retificação.</p>
      {error && <p role="alert" className="storage-error">{error}</p>}
      <div className={styles.actions}><Button disabled={Boolean(storageError)} onClick={() => persist(true)}>Confirmar finalização</Button><Button variant="outline" onClick={() => setReview(false)}>Continuar editando</Button></div>
    </Drawer>
    <Drawer open={amending} onClose={() => setAmending(false)} title="Retificar registro finalizado" description="A retificação será acrescentada ao histórico, preservando o texto original.">
      <form onSubmit={(event) => { event.preventDefault(); const result = clinical({ type: "amend", encounterId: record.id, reason, note, expectedRevision: revision }); if (!result.ok) { setError(result.error ?? "Não foi possível retificar."); return; } setRevision(revision + 1); setReason(""); setNote(""); setError(""); setAmending(false); notify("Retificação adicionada ao histórico."); }}>
        <div className={styles.stack}><label className={styles.field}>Motivo da retificação<input value={reason} onChange={(event) => setReason(event.target.value)} minLength={5} maxLength={500} required /></label><label className={styles.field}>Texto da retificação<textarea rows={6} value={note} onChange={(event) => setNote(event.target.value)} minLength={5} maxLength={5000} required /></label></div>
        {error && <p role="alert" className="storage-error">{error}</p>}<div className={styles.actions}><Button type="submit" disabled={Boolean(storageError)}>Salvar retificação</Button></div>
      </form>
    </Drawer>
  </div>;
}
