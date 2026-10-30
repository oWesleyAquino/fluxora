"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { AppointmentStatusBadge, appointmentTones, appointmentStatusText } from "@/components/ui/status";

import { patientById, timeRange } from "@/lib/clinic/selectors";
import type { Appointment } from "@/lib/clinic/types";
import { AppointmentPanel } from "./appointment-panel";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import type { PatientRole } from "@/lib/clinic/patients";

export function AppointmentList({ appointments, editable = false, showProfessional = false, role, onSaved }: {
  appointments: Appointment[];
  editable?: boolean;
  showProfessional?: boolean;
  onSaved?: (message: string) => void;
  role?: PatientRole;
}) {
const { serviceById, roomById, professionalById, clinic } = useClinicCatalog();

  const { data } = useClinicData();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [panelVersion, setPanelVersion] = useState(0);
  return (
    <>
      {appointments.length === 0 ? <p className="empty-state">Nenhum agendamento para os filtros selecionados.</p> : (
        <div className="timeline-list">
          {appointments.map((entry) => (
            <button key={entry.id} type="button" className={`timeline-item appointment-trigger status-${entry.status === "arrived" && data.encounters.some(e => e.appointmentId === entry.id && e.status === "draft") ? "info" : appointmentTones[entry.status]}`} data-status={entry.status}
              data-appointment-id={entry.id}
              aria-label={`${timeRange(entry)} · ${patientById(entry.patientId, data.patients).name} · ${serviceById(entry.serviceId).name} · ${appointmentStatusText(entry.status, entry.status === "arrived" && data.encounters.some(e => e.appointmentId === entry.id && e.status === "draft"))}`}
              aria-haspopup="dialog" aria-expanded={open && selectedId === entry.id}
              onClick={() => { setSelectedId(entry.id); setPanelVersion((value) => value + 1); setOpen(true); }}>
              <time className="timeline-time">{entry.time}</time>
              <span className="timeline-event"><span className="timeline-marker" aria-hidden="true" />
                <span><strong>{patientById(entry.patientId, data.patients).name}</strong>
                  <span>{serviceById(entry.serviceId).name} · {roomById(entry.roomId).name}</span>
                  {showProfessional && <span>{professionalById(entry.professionalId).name}</span>}
                </span>
              </span>
              <span className="appointment-state"><AppointmentStatusBadge status={entry.status} inProgress={entry.status === "arrived" && data.encounters.some(e => e.appointmentId === entry.id && e.status === "draft")}/><ArrowUpRight size={15} aria-hidden="true" /></span>
            </button>
          ))}
        </div>
      )}
      <AppointmentPanel key={panelVersion} open={open} appointmentId={selectedId} newDate={clinic.referenceDate}
        editable={editable} role={role} onClose={() => setOpen(false)} onSaved={onSaved} />
    </>
  );
}

