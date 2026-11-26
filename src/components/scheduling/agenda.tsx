"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useDemoSession } from "@/components/providers/demo-session-provider";

import { addDays, dateLabel, shortDate, sortAppointments, statusLabels, weekDates } from "@/lib/clinic/selectors";
import { isValidDate } from "@/lib/clinic/operations";
import { AppointmentList } from "./appointment-list";
import { AppointmentPanel } from "./appointment-panel";

export function Agenda({ role }: { role: "doctor" | "reception" }) {
  return <Suspense fallback={<p role="status">Carregando agenda…</p>}><AgendaFromLocation role={role} /></Suspense>;
}
function AgendaFromLocation({ role }: { role: "doctor" | "reception" }) {
const { clinic } = useClinicCatalog();

  const { resetVersion, clinicalProfessionalId } = useDemoSession();
  const params = useSearchParams();
  const requested = params.get("data");
  const date = requested && isValidDate(requested) ? requested : clinic.referenceDate;
  return <AgendaContent key={`${resetVersion}:${date}:${role === "doctor" ? clinicalProfessionalId : "team"}`} role={role} initialDate={date} />;
}

function AgendaContent({ role, initialDate }: { role: "doctor" | "reception"; initialDate: string }) {
const { professionals, clinic, rooms, admin, preferences, permitted, authorizedUnits } = useClinicCatalog();

  const { data, ready, storageError } = useClinicData();
  const { clinicalProfessionalId } = useDemoSession();
  const [date, setDate] = useState<string>(initialDate);
  const [view, setView] = useState<"day" | "week">(preferences.agendaView);
  const [professional, setProfessional] = useState(role === "doctor" ? clinicalProfessionalId : "");
  const [room, setRoom] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [version, setVersion] = useState(0);
  const [notice, setNotice] = useState("");
  const [dateError, setDateError] = useState("");
  const dates = view === "day" ? [date] : weekDates(date);
  const entries = sortAppointments(data.appointments.filter((entry) => dates.includes(entry.date) && authorizedUnits.includes(entry.unitId??rooms.find(r=>r.id===entry.roomId)?.unitId??"") &&
    (!professional || entry.professionalId === professional) && (!room || entry.roomId === room) && (!status || entry.status === status)));
  // Names are directory data, not free-form clinical content.
  const filtered = entries.filter((entry) => {
    const patient = data.patients.find((patient) => patient.id === entry.patientId);
    return patient?.name.toLocaleLowerCase("pt-BR").includes(search.trim().toLocaleLowerCase("pt-BR"));
  });
  const closedDay = !admin.organization.hours.some(p=>p.days.includes(new Date(`${date}T12:00:00Z`).getUTCDay()));
  function chooseDate(value: string) {
    if (!isValidDate(value)) { setDateError("Escolha uma data válida entre 2026 e 2027."); return; }
    setDate(value); setDateError(""); setNotice("");
  }
  return (
    <>
      <div className="page-heading">
        <div><h1>{role === "doctor" ? "Minha agenda" : "Agenda da recepção"}</h1>
          <p>{role === "doctor" ? `${professionals.find((entry) => entry.id === clinicalProfessionalId)!.name} · Seus horários, pacientes e salas de atendimento.` : "Organize os agendamentos da equipe da Clínica Aurora."}</p></div>
        {role === "reception" && <Button disabled={!ready || Boolean(storageError) || closedDay || !permitted("agenda.edit")} onClick={(event) => { event.currentTarget.focus({ preventScroll: true }); setVersion((value) => value + 1); setCreating(true); }}><Plus size={16} aria-hidden="true" />Novo agendamento</Button>}
      </div>
      <Card className="agenda-toolbar">
        <div className="agenda-date-controls">
          <Button size="icon" variant="outline" aria-label="Período anterior" disabled={!isValidDate(addDays(date, view === "day" ? -1 : -7))} onClick={() => chooseDate(addDays(date, view === "day" ? -1 : -7))}><ChevronLeft size={16} aria-hidden="true" /></Button>
          <label>Data da agenda<input type="date" min="2026-01-01" max="2027-12-31" value={date} onChange={(event) => chooseDate(event.target.value)} /></label>
          <Button size="icon" variant="outline" aria-label="Próximo período" disabled={!isValidDate(addDays(date, view === "day" ? 1 : 7))} onClick={() => chooseDate(addDays(date, view === "day" ? 1 : 7))}><ChevronRight size={16} aria-hidden="true" /></Button>
          <Button variant="ghost" onClick={() => chooseDate(clinic.referenceDate)}>Hoje</Button>
        </div>
        <div className="segmented-control" role="group" aria-label="Visualização da agenda">
          <Button aria-pressed={view === "day"} variant={view === "day" ? "primary" : "ghost"} onClick={() => setView("day")}>Dia</Button>
          <Button aria-pressed={view === "week"} variant={view === "week" ? "primary" : "ghost"} onClick={() => setView("week")}>Semana</Button>
        </div>
        <div className="agenda-filters">
          {role === "reception" && <label>Profissional<select aria-label="Profissional" value={professional} onChange={(event) => { setProfessional(event.target.value); setRoom(""); }}>
            <option value="">Toda a equipe</option>{professionals.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
          </select></label>}
          <label>Sala<select aria-label="Sala" value={room} onChange={(event) => setRoom(event.target.value)}><option value="">Todas as salas</option>
            {rooms.filter((entry) => !professional || entry.professionalIds.includes(professional)).map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
          </select></label>
          <label>Situação<select aria-label="Situação" value={status} onChange={(event) => setStatus(event.target.value)}><option value="">Todas as situações</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label>Paciente<input type="search" placeholder="Buscar por nome" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        </div>
      </Card>
      {dateError && <p role="alert" className="storage-error">{dateError}</p>}
      {notice && <p role="status" className="action-notice">{notice}</p>}
      <div className="agenda-summary"><h2>{view === "day" ? preferences.calendarFormat==="weekday"?dateLabel(date,true):dateLabel(date) : `${shortDate(dates[0])} a ${shortDate(dates[6])}`}</h2><span>{filtered.length} agendamentos</span></div>
      <div className={view === "week" ? "agenda-week" : "agenda-day"}>
        {dates.map((day) => (
          <Card key={day} className="agenda-day-card">
            {view === "week" && <h3>{dateLabel(day, true)}</h3>}
            <AppointmentList appointments={filtered.filter((entry) => entry.date === day)} editable={role === "reception"} showProfessional onSaved={setNotice} />
          </Card>
        ))}
      </div>
      {closedDay && view === "day" && <p className="form-help">Não há expediente geral configurado para este dia. Escolha outra data ou consulte a gestão.</p>}
      {role === "doctor" && <p className="form-help">Para ajustes de horário ou cancelamentos, utilize a experiência da recepção.</p>}
      <AppointmentPanel key={version} open={creating} appointmentId={null} editable newDate={date} onClose={() => setCreating(false)} onSaved={setNotice} />
    </>
  );
}


