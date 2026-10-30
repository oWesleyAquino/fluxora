"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";

import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import Link from "next/link";
import { patientPath, type PatientRole } from "@/lib/clinic/patients";

import { dateLabel, patientById, shortDate, sortAppointments, statusLabels, timeRange } from "@/lib/clinic/selectors";

export function PatientDetails({ patientId, doctorOnly = false, role = doctorOnly ? "doctor" : "reception" }: { patientId: string; doctorOnly?: boolean; role?: PatientRole }) {
const { serviceById, professionalById, clinic } = useClinicCatalog();

  const { data } = useClinicData();
  const { clinicalProfessionalId } = useDemoSession();
  const patient = patientById(patientId, data.patients);
  const records = sortAppointments(data.appointments.filter((entry) => entry.patientId === patientId && (!doctorOnly || entry.professionalId === clinicalProfessionalId)));
  return (
    <>
      <h3>{patient.name}</h3>
      <p><Link href={patientPath(role, patient.id)}>Abrir ficha completa</Link></p>
      <dl className="appointment-details">
        <div><dt>E-mail</dt><dd>{patient.email}</dd></div>
        <div><dt>Telefone</dt><dd>{patient.phone}</dd></div>
        <div><dt>Identificação</dt><dd>{patient.id.toUpperCase()}</dd></div>
      </dl>
      <h4>Histórico de agendamentos</h4>
      <p className="form-help">{doctorOnly ? "Compromissos vinculados à sua agenda." : "Datas, serviços e situações administrativas."}</p>
      {records.length === 0 ? <p className="empty-state">Nenhum agendamento para este paciente.</p> : (
        <ol className="patient-history">
          {records.map((entry) => (
            <li key={entry.id}>
              <strong>{shortDate(entry.date)} · {timeRange(entry)}</strong>
              <span>{serviceById(entry.serviceId).name}</span>
              <span>{professionalById(entry.professionalId).name} · {statusLabels[entry.status]}</span>
            </li>
          ))}
        </ol>
      )}
      <p className="form-help">Referência da agenda: {dateLabel(clinic.referenceDate)}.</p>
    </>
  );
}

