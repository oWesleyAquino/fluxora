"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";

import { ProjectsSummary } from "@/components/projects/summary";
import Link from "next/link";
import { useState } from "react";
import { CalendarDays, Clock3, UsersRound, CircleCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AppointmentStatusBadge } from "@/components/ui/status";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { AppointmentList } from "@/components/scheduling/appointment-list";
import { DoctorAppointments } from "./doctor-appointments";
import { WeekChart } from "./week-chart";

import { dateLabel, occupiesSlot, patientById, shortDate, sortAppointments, statusLabels, timeRange } from "@/lib/clinic/selectors";
import type { DemoRole } from "@/lib/demo-auth";

function Stat({ label, value, detail, four = false }: { label: string; value: string; detail: string; four?: boolean }) {
  const Icon = label.includes("aguardando") ? UsersRound : label.includes("Próximo") ? Clock3 : label.includes("disponíveis") ? CircleCheck : CalendarDays;
  return <Card className={`stat-card ${four ? "grid-span-3" : "grid-span-4"}`}><span className="stat-top"><span className="stat-label">{label}</span><span className="stat-symbol"><Icon size={17} aria-hidden="true" /></span></span><strong className="stat-value">{value}</strong><span className="stat-detail">{detail}</span></Card>;
}
function Panel({ title, description, children, wide = false }: { title: string; description: string; children: React.ReactNode; wide?: boolean }) {
  return <Card className={wide ? "grid-span-7" : "grid-span-5"}><CardHeader><div><CardTitle>{title}</CardTitle><CardDescription>{description}</CardDescription></div></CardHeader><CardContent>{children}</CardContent></Card>;
}
function Rows({ rows }: { rows: { label: string; value: string }[] }) {
  return <div>{rows.map((row) => <div className="summary-row" key={row.label}><span className="summary-row-label">{row.label}</span><span className="summary-row-value">{row.value}</span></div>)}</div>;
}

export function ClinicDashboard({ role }: { role: Exclude<DemoRole, "visitor" | "finance"> }) {
  const { resetVersion } = useDemoSession();
  return <DashboardContent key={resetVersion} role={role} />;
}
function DashboardContent({ role }: { role: Exclude<DemoRole, "visitor" | "finance"> }) {
const { services, clinic, availableSlots, professionalById, serviceById, roomById } = useClinicCatalog();

  const { data } = useClinicData();
  const { clinicalProfessionalId } = useDemoSession();
  const slotDuration = services.find((entry) => entry.professionalId === clinicalProfessionalId)?.duration ?? 45;
  const [notice, setNotice] = useState("");
  const today = sortAppointments(data.appointments.filter((entry) => entry.date === clinic.referenceDate));
  const activeToday = today.filter(occupiesSlot);
  const doctorToday = activeToday.filter((entry) => entry.professionalId === clinicalProfessionalId);
  const next = doctorToday.find((entry) => entry.time >= clinic.referenceTime && !["completed", "cancelled", "no-show"].includes(entry.status));
  const titles = { doctor: "Minha rotina clínica", reception: "Rotina da recepção", finance: "Resumo financeiro", patient: `Olá, ${patientById(clinic.portalPatientId, data.patients).name.split(" ")[0]}` };
  const descriptions = {
    doctor: "Acompanhe seus atendimentos e compromissos de hoje.",
    reception: "Organize horários, confirmações e chegadas da Clínica Aurora.",
    finance: "Acompanhe os valores vinculados aos agendamentos da clínica.",
    patient: "Acompanhe seus próximos compromissos na Clínica Aurora.",
  };
  const own = sortAppointments(data.appointments.filter((entry) => entry.patientId === clinic.portalPatientId));
  const futureOwn = own.filter((entry) => occupiesSlot(entry) && !["completed", "no-show"].includes(entry.status) && `${entry.date}T${entry.time}` >= `${clinic.referenceDate}T${clinic.referenceTime}`);
  return (
    <>
      <div className="page-heading"><div><h1>{titles[role]}</h1><p>{descriptions[role]}</p></div>
        {(role === "doctor" || role === "reception") && <Button asChild variant="outline"><Link href={`/workspace/${role === "doctor" ? "medico" : "recepcao"}/agenda`}>Abrir agenda</Link></Button>}
      </div>
      {notice && <p role="status" className="action-notice">{notice}</p>}
      <div className="dashboard-grid">
        {role === "doctor" && <>
          <Stat four label="Consultas agendadas" value={String(doctorToday.length).padStart(2, "0")} detail="Na sua agenda de hoje" />
          <Stat four label="Próximo atendimento" value={next?.time ?? "—"} detail={next ? patientById(next.patientId, data.patients).name : "Sem novos horários hoje"} />
          <Stat four label="Pacientes aguardando" value={String(doctorToday.filter((entry) => entry.status === "arrived").length).padStart(2, "0")} detail="Chegadas registradas pela recepção" />
          <Stat four label="Horários disponíveis" value={String(availableSlots(data.appointments, clinicalProfessionalId, clinic.referenceDate, slotDuration).length).padStart(2, "0")} detail={`Janelas de ${slotDuration} minutos a partir das 09:00`} />
          <Panel wide title="Próximos atendimentos" description={`${dateLabel(clinic.referenceDate)} · ${professionalById(clinicalProfessionalId).name}`}><DoctorAppointments /></Panel>
          <Panel title="Consultas da semana" description="Agendamentos por dia, sem cancelamentos e faltas."><WeekChart /></Panel>
        </>}
        {role === "reception" && <>
          <Stat label="Agendamentos de hoje" value={String(activeToday.length).padStart(2, "0")} detail="Medicina, fisioterapia, psicologia e nutrição" />
          <Stat label="Confirmações pendentes" value={String(activeToday.filter((entry) => entry.status === "scheduled").length).padStart(2, "0")} detail="Horários com situação Agendada" />
          <Stat label="Pacientes aguardando" value={String(activeToday.filter((entry) => entry.status === "arrived").length).padStart(2, "0")} detail="Chegadas registradas hoje" />
          <Panel wide title="Próximos horários" description="Equipe e salas de atendimento."><AppointmentList appointments={activeToday.filter((entry) => entry.time >= clinic.referenceTime && entry.status !== "completed").slice(0, 6)} editable showProfessional onSaved={setNotice} /></Panel>
          <Panel title="Atividades administrativas" description="Últimas atualizações da agenda."><ol className="activity-list">{data.activities.slice(0, 5).map((entry) => <li key={entry.id}><span>{entry.message}</span><time dateTime={entry.at}>{new Intl.DateTimeFormat("pt-BR", { timeZone: clinic.timezone, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(entry.at))}</time></li>)}</ol></Panel>
        </>}
        {role === "patient" && <>
          <Card className="grid-span-12"><CardHeader><div><CardTitle>Próximos compromissos</CardTitle><CardDescription>Confira horários, profissionais e locais.</CardDescription></div></CardHeader><CardContent>
            {futureOwn.length === 0 ? <p className="empty-state">Você não tem consultas agendadas. Entre em contato com a recepção.</p> : futureOwn.map((entry) => <article key={entry.id} className="portal-next-visit" data-appointment-id={entry.id}>
              <div><strong>{serviceById(entry.serviceId).name}</strong><p>{professionalById(entry.professionalId).name}</p><p>{roomById(entry.roomId).name} · {entry.duration} minutos</p><AppointmentStatusBadge status={entry.status}/></div>
              <div className="portal-date">{dateLabel(entry.date, true)}<br />{timeRange(entry)}</div>
            </article>)}
          </CardContent></Card>
          <Panel wide title="Histórico de consultas" description="Seus compromissos anteriores e cancelamentos."><Rows rows={own.filter((entry) => ["completed", "cancelled", "no-show"].includes(entry.status)).reverse().map((entry) => ({ label: `${shortDate(entry.date)} · ${serviceById(entry.serviceId).name}`, value: statusLabels[entry.status] }))} /></Panel>
          <Panel title="Seus contatos" description={`Cadastro de ${patientById(clinic.portalPatientId, data.patients).name}.`}><p>{patientById(clinic.portalPatientId, data.patients).email}</p><p>{patientById(clinic.portalPatientId, data.patients).phone}</p><p><Link href="/portal/paciente/cadastro">Consultar cadastro e solicitar alterações</Link></p></Panel>
          <Card className="grid-span-12"><CardContent><h2>Documentos e orientações</h2><p>Consulte somente os documentos disponibilizados para você pelo profissional responsável.</p><Link href="/portal/paciente/documentos">Abrir meus documentos</Link></CardContent></Card>
          <Card className="grid-span-12"><CardContent><h2>Cobranças e pacotes</h2><p>Consulte seus vencimentos, simule pagamentos e visualize recibos fictícios.</p><Link href="/portal/paciente/financeiro">Abrir meu financeiro</Link></CardContent></Card>
        </>}
      </div>
      {(role === "doctor" || role === "reception") && <div className="dashboard-followup"><ProjectsSummary audience={role} /></div>}
    </>
  );
}

