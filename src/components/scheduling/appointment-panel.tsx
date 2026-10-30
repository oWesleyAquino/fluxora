"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";

import { useState } from "react";
import Link from "next/link";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { authorizedProfessional } from "@/lib/clinic/clinical";
import { encounterPath } from "@/components/clinical/clinical-workspace";
import { AppointmentStatusBadge } from "@/components/ui/status";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { dateLabel, patientById, timeRange } from "@/lib/clinic/selectors";
import { AppointmentForm } from "./appointment-form";
import { PatientDetails } from "./patient-details";
import { canViewPatient, type PatientRole } from "@/lib/clinic/patients";
import { AppointmentBillingLink } from "@/components/finance/integrations";

export function AppointmentPanel({ open, appointmentId, newDate, patientId, editable = false, role = editable ? "reception" : "doctor", onClose, onSaved }: {
  open: boolean;
  appointmentId: string | null;
  newDate: string;
  patientId?: string;
  role?: PatientRole;
  editable?: boolean;
  onClose: () => void;
  onSaved?: (message: string) => void;
}) {
const { serviceById, professionalById, roomById } = useClinicCatalog();

  const { data, ready, save, storageError } = useClinicData();
  const session = useDemoSession();
  const [mode, setMode] = useState<"details" | "edit" | "patient" | "cancel">("details");
  const [error, setError] = useState("");
  const entry = role === "finance" ? undefined : data.appointments.find((item) => item.id === appointmentId && canViewPatient(data, role, item.patientId));
  const create = appointmentId === null && editable && role === "reception";
  const canEdit = role === "reception" && editable && entry && !["completed", "cancelled", "no-show"].includes(entry.status) && entry.financialStatus !== "paid";
  function close() { onClose(); }
  function saved(message: string) { onSaved?.(message); close(); }
  return (
    <Drawer open={open} onClose={close}
      title={create ? "Novo agendamento" : mode === "edit" ? "Editar agendamento" : mode === "patient" ? "Ficha administrativa" : "Agendamento"}
      description={create || mode === "edit" ? "Organize o horário, serviço e sala de atendimento." : "Clínica Aurora · informações administrativas"}>
      {(create || mode === "edit") && editable && open ? (
        <AppointmentForm appointment={entry} date={newDate} patientId={patientId} onSaved={() => saved("Agendamento salvo.")} onCancel={() => create ? close() : setMode("details")} />
      ) : entry ? (
        mode === "patient" ? <><PatientDetails patientId={entry.patientId} role={role} doctorOnly={role === "doctor"} /><Button variant="outline" onClick={() => setMode("details")}>Voltar ao agendamento</Button></> : (
          <>
            <AppointmentStatusBadge status={entry.status} inProgress={entry.status === "arrived" && data.encounters.some(e => e.appointmentId === entry.id && e.status === "draft")}/>
            <h3>{patientById(entry.patientId, data.patients).name}</h3>
            <p>{serviceById(entry.serviceId).name}</p>
            <dl className="appointment-details">
              <div><dt>Profissional</dt><dd>{professionalById(entry.professionalId).name}</dd></div>
              <div><dt>Especialidade</dt><dd>{professionalById(entry.professionalId).specialty}</dd></div>
              <div><dt>Data</dt><dd>{dateLabel(entry.date)}</dd></div>
              <div><dt>Horário</dt><dd>{timeRange(entry)}</dd></div>
              <div><dt>Duração</dt><dd>{entry.duration} minutos</dd></div>
              <div><dt>Local</dt><dd>{roomById(entry.roomId).name}</dd></div>
              <div><dt>Referência</dt><dd>{entry.id.toUpperCase()}</dd></div>
            </dl>
            <AppointmentBillingLink appointment={entry} role={role} onNavigate={close} />
            <div className="drawer-actions">
              <Button variant="outline" onClick={() => setMode("patient")}>Ver ficha administrativa</Button>
              {role === "doctor" && entry.professionalId === session.clinicalProfessionalId && authorizedProfessional({ role: session.role, professionalId: session.clinicalProfessionalId, exploring: session.exploring }) && !["requested", "cancelled", "no-show"].includes(entry.status) && <Button asChild><Link onClick={close} href={encounterPath(entry.id)}>{data.encounters.some((item) => item.appointmentId === entry.id) ? "Abrir registro de atendimento" : "Abrir atendimento"}</Link></Button>}
              {canEdit && entry.status === "requested" && <Button disabled={!ready || Boolean(storageError)} onClick={() => { const result = save({ ...entry, status: "confirmed" }, entry.id); if (result.ok) saved("Solicitação confirmada. Agenda do profissional atualizada."); else setError(result.error ?? "Não foi possível confirmar."); }}>Confirmar solicitação</Button>}
              {canEdit && <Button disabled={!ready || Boolean(storageError)} onClick={() => setMode("edit")}>Editar ou remarcar</Button>}
            </div>
            {canEdit && mode !== "cancel" && <Button className="cancel-action" variant="ghost" onClick={() => setMode("cancel")}>Cancelar agendamento</Button>}
            {canEdit && mode === "cancel" && (
              <div className="cancel-confirmation">
                <p>Cancelar este agendamento? O horário será liberado e o registro permanecerá no histórico.</p>
                <div className="drawer-actions">
                  <Button autoFocus disabled={!ready || Boolean(storageError)} onClick={() => {
                    const result = save({ ...entry, status: "cancelled" }, entry.id);
                    if (result.ok) saved("Agendamento cancelado. Horário liberado.");
                    else setError(result.error ?? "Não foi possível cancelar.");
                  }}>Confirmar cancelamento</Button>
                  <Button variant="outline" onClick={() => setMode("details")}>Manter agendamento</Button>
                </div>
              </div>
            )}
            {error && <p role="alert" className="storage-error">{error}</p>}
          </>
        )
      ) : <p>Agendamento não encontrado. Feche o painel e atualize a seleção.</p>}
    </Drawer>
  );
}

