"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";

import Link from "next/link";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AppointmentStatusBadge } from "@/components/ui/status";
import { Badge } from "@/components/ui/badge";
import { Drawer } from "@/components/ui/drawer";
import { useToast } from "@/components/ui/toast";
import { AppointmentList } from "@/components/scheduling/appointment-list";
import { AppointmentPanel } from "@/components/scheduling/appointment-panel";

import { ageAt, canManagePatients, canViewPatient, contactSchema, patientBase, patientPath, type PatientRole } from "@/lib/clinic/patients";
import { dateLabel, occupiesSlot, shortDate, timestampDate, sortAppointments, timeRange } from "@/lib/clinic/selectors";
import type { Patient } from "@/lib/clinic/types";
import { ClinicalHistory } from "@/components/clinical/clinical-history";
import { ClinicalDocuments } from "@/components/clinical/clinical-documents";
import { PatientFinanceSummary } from "@/components/finance/integrations";

const fieldNames: Record<string, string> = { name: "Nome", birthDate: "Nascimento", phone: "Telefone", email: "E-mail", address: "Endereço", emergencyName: "Contato de emergência", emergencyPhone: "Telefone de emergência", guardianName: "Responsável legal", guardianPhone: "Telefone do responsável", administrativeNotes: "Observações administrativas", status: "Situação" };

export function PatientProfile({ role, patientId }: { role: PatientRole; patientId: string }) {
  const { data, ready } = useClinicData();
  const { resetVersion } = useDemoSession();
  if (!ready) return <p role="status">Carregando ficha…</p>;
  if (!canViewPatient(data, role, patientId)) return <div className="empty-state"><div><h1>Ficha indisponível</h1><p>Paciente não encontrado nesta experiência.</p><Link href={role === "patient" ? "/portal/paciente" : patientBase(role)}>Voltar</Link></div></div>;
  return <Profile key={`${patientId}:${resetVersion}`} role={role} patient={data.patients.find((entry) => entry.id === patientId)!} />;
}
function Profile({ role, patient }: { role: PatientRole; patient: Patient }) {
const { clinic, serviceById, professionalById } = useClinicCatalog();

  const { data, ready, storageError, applyRequest } = useClinicData();
  const { clinicalProfessionalId } = useDemoSession();
  const [tab, setTab] = useState("summary");
  const [creating, setCreating] = useState(false);
  const [version, setVersion] = useState(0);
  const [preview, setPreview] = useState<"registration" | "arrival" | null>(null);
  const [requestError, setRequestError] = useState("");
  const id = useId();
  const notify = useToast();
  const finance = role === "finance";
  const manage = canManagePatients(role);
  const records = sortAppointments(data.appointments.filter((entry) => entry.patientId === patient.id && (role !== "doctor" || entry.professionalId === clinicalProfessionalId)));
  const upcoming = records.filter((entry) => occupiesSlot(entry) && !["completed", "no-show"].includes(entry.status) && `${entry.date}T${entry.time}` >= `${clinic.referenceDate}T${clinic.referenceTime}`);
  const tabs = [ { id: "summary", label: "Resumo" }, ...(!finance ? [{ id: "appointments", label: "Consultas" }] : []),
    { id: "data", label: "Dados cadastrais" }, ...(!finance ? [{ id: "documents", label: "Documentos" }] : []),
    ...(["finance", "doctor", "patient"].includes(role) ? [{ id: "finance", label: "Financeiro" }] : []),
    ...(role === "doctor" ? [{ id: "clinical", label: "Registros clínicos" }] : []) ];
  const agendaBase = `/workspace/${role === "doctor" ? "medico" : "recepcao"}/agenda`;
  function agendaAction() { setVersion((value) => value + 1); setCreating(true); }
  return <>
    <div className="page-heading patient-profile-heading"><div><p className="eyebrow">{patient.id.toUpperCase()} · {patient.status === "active" ? "Cadastro ativo" : "Cadastro inativo"}</p><h1>{patient.name}</h1>
      <p>{finance ? "Identificação para cobrança" : `${ageAt(patient.birthDate)} anos · ${patient.phone}`}</p></div>
      <div className="profile-actions">{manage && <Button asChild variant="outline"><Link href={`${patientPath(role, patient.id)}/editar`}>Editar cadastro</Link></Button>}
        {role === "reception" && <Button disabled={patient.status !== "active" || !ready || Boolean(storageError)} onClick={agendaAction}>Agendar consulta</Button>}
        {role !== "patient" && <Link href={patientBase(role)}>Todos os pacientes</Link>}
      </div>
    </div>
    <div role="tablist" aria-label="Ficha do paciente" className="patient-tabs" onKeyDown={(event) => {
      const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
      if (!keys.includes(event.key)) return;
      event.preventDefault();
      const current = tabs.findIndex((entry) => entry.id === tab);
      const index = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (current + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      setTab(tabs[index].id); event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[index]?.focus();
    }}>
      {tabs.map((entry) => <button key={entry.id} id={`${id}-${entry.id}`} type="button" role="tab" aria-selected={tab === entry.id} aria-controls={`${id}-panel`} tabIndex={tab === entry.id ? 0 : -1} onClick={() => setTab(entry.id)}>{entry.label}</button>)}
    </div>
    <Card className="patient-tab-panel" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`} tabIndex={0}>
      {tab === "summary" && <>
        <h2>{finance ? "Identificação e cobrança" : "Visão geral"}</h2>
        {finance ? <><p>{patient.id.toUpperCase()} · {patient.name}</p><p>{patient.email || "E-mail não informado"} · {patient.phone}</p><p>Consulte os valores vinculados na aba Financeiro.</p></> : <>
          <h3>Próxima consulta</h3>{upcoming[0] ? <div className="profile-next"><strong>{dateLabel(upcoming[0].date)} · {timeRange(upcoming[0])}</strong><p>{serviceById(upcoming[0].serviceId).name} · {professionalById(upcoming[0].professionalId).name}</p><AppointmentStatusBadge status={upcoming[0].status}/>{role !== "patient" && <p><Link href={`${agendaBase}?data=${upcoming[0].date}`}>Ver na agenda</Link></p>}</div> : <p>Nenhuma consulta futura.</p>}
          <h3>Histórico recente</h3><AppointmentList role={role} appointments={records.filter((entry) => ["completed", "cancelled", "no-show"].includes(entry.status)).reverse().slice(0, 3)} />
          <h3>Profissionais relacionados</h3><ul>{[...new Set(records.map((entry) => entry.professionalId))].map((professionalId) => <li key={professionalId}>{professionalById(professionalId).name} · {professionalById(professionalId).specialty}</li>)}</ul>
          <h3>Informações administrativas</h3><p>{patient.administrativeNotes || "Sem observações administrativas."}</p>
          {role === "patient" && <p>Para ajustes de horário, procure a recepção. A atualização de contatos pode ser solicitada em Dados cadastrais.</p>}
        </>}
      </>}
      {tab === "appointments" && <><h2>Consultas</h2><p className="form-help">{role === "doctor" ? "Histórico restrito aos seus agendamentos nesta experiência." : "Histórico cronológico de agendamentos."}</p>
        {records.map((entry) => <section className="profile-appointment" key={entry.id}><h3>{shortDate(entry.date)} · {timeRange(entry)}</h3><AppointmentList role={role} appointments={[entry]} editable={role === "reception"} showProfessional />{role !== "patient" && <Link href={`${agendaBase}?data=${entry.date}`}>Abrir este dia na agenda</Link>}</section>)}
        {records.length === 0 && <p>Nenhum agendamento registrado.</p>}
      </>}
      {tab === "data" && <>
        <h2>Dados cadastrais</h2><dl className="appointment-details"><div><dt>Identificação</dt><dd>{patient.id.toUpperCase()}</dd></div><div><dt>Nome</dt><dd>{patient.name}</dd></div>
          <div><dt>Telefone</dt><dd>{patient.phone}</dd></div><div><dt>E-mail</dt><dd>{patient.email || "Não informado"}</dd></div>
          {!finance && <><div><dt>Data de nascimento</dt><dd>{shortDate(patient.birthDate)} · {ageAt(patient.birthDate)} anos</dd></div><div><dt>Endereço</dt><dd>{patient.address || "Não informado"}</dd></div><div><dt>Contato de emergência</dt><dd>{patient.emergencyName ? `${patient.emergencyName} · ${patient.emergencyPhone}` : "Não informado"}</dd></div><div><dt>Responsável legal</dt><dd>{patient.guardianName ? `${patient.guardianName} · ${patient.guardianPhone}` : "Não se aplica"}</dd></div><div><dt>Cadastro desde</dt><dd>{timestampDate(patient.createdAt)}</dd></div></>}
        </dl>
        {manage && <><h3>Histórico cadastral</h3><ol className="activity-list">{data.patientChanges.filter((entry) => entry.patientId === patient.id).map((entry) => <li key={entry.id}><strong>{entry.actor === "doctor" ? "Dra. Camila Nunes" : "Marina Costa"} · {timestampDate(entry.at)}</strong><span>{entry.fields.map((field) => fieldNames[field] ?? field).join(", ")}</span></li>)}</ol>{!data.patientChanges.some((entry) => entry.patientId === patient.id) && <p>Sem alterações desde o cadastro inicial.</p>}
          <h3>Solicitações de contato</h3>{data.contactRequests.filter((entry) => entry.patientId === patient.id).map((entry) => <div key={entry.id} className="contact-request"><p>{entry.phone} · {entry.email || "Sem e-mail"}</p><p>{entry.address || "Sem endereço"}</p><p>{entry.status === "pending" ? "Pendente de análise" : "Aplicada ao cadastro"}</p>{entry.status === "pending" && <Button disabled={Boolean(storageError)} onClick={() => { const result = applyRequest(entry.id, role); if (result.ok) { setRequestError(""); notify("Contatos solicitados aplicados ao cadastro."); } else setRequestError(result.error ?? "Não foi possível aplicar."); }}>Aplicar contatos solicitados</Button>}</div>)}
          {requestError && <p role="alert" className="storage-error">{requestError}</p>}
        </>}
        {role === "patient" && <ContactRequestForm patient={patient} />}
      </>}
      {tab === "documents" && <><h2>Documentos administrativos</h2><p className="form-help">Informativos de cadastro e recepção, sem validade clínica.</p><ul className="document-list">
        <li><div><strong>Resumo cadastral</strong><span>Cadastro · {timestampDate(patient.updatedAt)}</span></div><Button variant="outline" onClick={() => setPreview("registration")}>Visualizar resumo cadastral</Button></li>
        <li><div><strong>Orientações de chegada</strong><span>Recepção · 26/10/2026</span></div><Button variant="outline" onClick={() => setPreview("arrival")}>Visualizar orientações</Button></li>
        <li><div><strong>Comprovantes e anexos</strong><span>Nenhum arquivo disponível. Envio de documentos não implementado.</span></div><Badge>Indisponível</Badge></li>
      </ul>{(role === "doctor" || role === "patient") && <ClinicalDocuments patientId={patient.id} portal={role === "patient"} />}</>}
      {tab === "finance" && <PatientFinanceSummary role={role} patientId={patient.id} />}
      {tab === "clinical" && <ClinicalHistory patientId={patient.id} />}
    </Card>
    <AppointmentPanel key={version} role={role} open={creating} appointmentId={null} patientId={patient.id} editable={role === "reception"} newDate={clinic.referenceDate} onClose={() => setCreating(false)} onSaved={(message) => notify(message)} />
    <Drawer open={preview !== null} onClose={() => setPreview(null)} title="Pré-visualização administrativa" description="Clínica Aurora · informativo sem validade clínica">
      {preview === "registration" ? <><h3>Resumo cadastral</h3><p>{patient.name} · {patient.id.toUpperCase()}</p><p>{patient.phone}</p><p>{patient.email || "Sem e-mail cadastrado"}</p><p>Conferência administrativa. Não constitui documento de identificação ou documento médico.</p></> : <><h3>Orientações de chegada</h3><p>Chegue com 10 minutos de antecedência e procure a recepção para confirmar a sala. Para remarcações, consulte a equipe administrativa.</p><p>Não há instruções clínicas neste informativo.</p></>}
    </Drawer>
  </>;
}

function ContactRequestForm({ patient }: { patient: Patient }) {
  const prefix = useId();
  const { data, requestContacts, storageError } = useClinicData();
  const notify = useToast();
  const [error, setError] = useState("");
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(contactSchema), defaultValues: { phone: patient.phone, email: patient.email, address: patient.address } });
  const pending = data.contactRequests.some((entry) => entry.patientId === patient.id && entry.status === "pending");
  return <form className="contact-request-form" noValidate onSubmit={handleSubmit((input) => { const result = requestContacts(input); if (result.ok) { setError(""); notify("Solicitação registrada nesta demonstração para análise da recepção."); } else setError(result.error ?? "Não foi possível registrar."); })}>
    <h3>Solicitar atualização de contatos</h3><p className="form-help">Solicitação local para análise da recepção. Não envia mensagens externas. Use DDD 00 e e-mail .example.</p>
    {(["phone", "email", "address"] as const).map((field) => <div className="patient-field" key={field}><label htmlFor={`${prefix}-${field}`}>{({ phone: "Novo telefone", email: "Novo e-mail", address: "Novo endereço" })[field]}</label><input id={`${prefix}-${field}`} type={field === "phone" ? "tel" : field === "email" ? "email" : "text"} {...register(field)} aria-required={field === "phone"} aria-invalid={Boolean(errors[field])} aria-describedby={errors[field] ? `${prefix}-${field}-error` : undefined} />{errors[field] && <span id={`${prefix}-${field}-error`} className="field-error">{errors[field]?.message}</span>}</div>)}
    {pending && <p className="action-notice">Solicitação pendente de análise pela recepção.</p>}{error && <p role="alert" className="storage-error">{error}</p>}
    <Button type="submit" disabled={pending || Boolean(storageError)}>Solicitar alteração</Button>
  </form>;
}

