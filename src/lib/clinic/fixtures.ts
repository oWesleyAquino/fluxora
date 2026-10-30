import { createAdminSeed } from "../admin/seed";
import { createProjectSeed } from "../projects/seed";
import type { Appointment, AppointmentStatus, ClinicData, Patient } from "./types";
import { createFinanceSeed } from "../finance/seed";
import { createPortalSeed } from "../portal/seed";

// All identities are invented characters. Contacts use reserved, non-operational domains.
export const clinic = {
  name: "Clínica Aurora", timezone: "America/Sao_Paulo",
  referenceDate: "2026-10-29", referenceTime: "09:00",
  doctorId: "pro-camila", portalPatientId: "pat-ana",
} as const;

export const professionals = [
  { id: "pro-camila", name: "Dra. Camila Nunes", specialty: "Medicina", initials: "CN" },
  { id: "pro-rafael", name: "Dr. Rafael Costa", specialty: "Fisioterapia", initials: "RC" },
  { id: "pro-beatriz", name: "Dra. Beatriz Lima", specialty: "Psicologia", initials: "BL" },
  { id: "pro-marina", name: "Dra. Marina Oliveira", specialty: "Nutrição", initials: "MO" },
] as const;

const patientSeeds = [
  { id: "pat-ana", name: "Ana Martins", email: "ana.martins@pacientes.example", phone: "(00) 00000-0101" },
  { id: "pat-carlos", name: "Carlos Oliveira", email: "carlos.oliveira@pacientes.example", phone: "(00) 00000-0102" },
  { id: "pat-juliana", name: "Juliana Costa", email: "juliana.costa@pacientes.example", phone: "(00) 00000-0103" },
  { id: "pat-pedro", name: "Pedro Almeida", email: "pedro.almeida@pacientes.example", phone: "(00) 00000-0104" },
  { id: "pat-fernanda", name: "Fernanda Ribeiro", email: "fernanda.ribeiro@pacientes.example", phone: "(00) 00000-0105" },
  { id: "pat-lucas", name: "Lucas Ferreira", email: "lucas.ferreira@pacientes.example", phone: "(00) 00000-0106" },
  { id: "pat-mariana", name: "Mariana Souza", email: "mariana.souza@pacientes.example", phone: "(00) 00000-0107" },
  { id: "pat-ricardo", name: "Ricardo Mendes", email: "ricardo.mendes@pacientes.example", phone: "(00) 00000-0108" },
  { id: "pat-patricia", name: "Patrícia Gomes", email: "patricia.gomes@pacientes.example", phone: "(00) 00000-0109" },
  { id: "pat-eduardo", name: "Eduardo Rocha", email: "eduardo.rocha@pacientes.example", phone: "(00) 00000-0110" },
  { id: "pat-gabriela", name: "Gabriela Santos", email: "gabriela.santos@pacientes.example", phone: "(00) 00000-0111" },
  { id: "pat-bruno", name: "Bruno Carvalho", email: "bruno.carvalho@pacientes.example", phone: "(00) 00000-0112" },
] as const;

export const patients: Patient[] = patientSeeds.map((entry, index) => ({
  ...entry, birthDate: ["1988-05-14", "1977-11-02", "1992-03-21", "1980-08-09", "1995-12-17", "1989-01-04", "1984-06-23", "1968-09-15", "1972-04-30", "1990-07-12", "2000-02-18", "2009-08-19"][index],
  address: "", emergencyName: "", emergencyPhone: "",
  guardianName: index === 11 ? "Helena Carvalho" : "", guardianPhone: index === 11 ? "(00) 00000-0212" : "",
  administrativeNotes: index === 0 ? "Prefere contato por e-mail para confirmações." : "",
  status: "active", createdAt: `2026-09-${String(index + 1).padStart(2, "0")}T12:00:00Z`, updatedAt: `2026-09-${String(index + 1).padStart(2, "0")}T12:00:00Z`,
}));

export const services = [
  { id: "svc-consulta", name: "Consulta médica", professionalId: "pro-camila", duration: 45, amountCents: 32000 },
  { id: "svc-retorno", name: "Consulta de retorno", professionalId: "pro-camila", duration: 45, amountCents: 18000 },
  { id: "svc-fisio", name: "Sessão de fisioterapia", professionalId: "pro-rafael", duration: 60, amountCents: 16000 },
  { id: "svc-psico", name: "Sessão de psicologia", professionalId: "pro-beatriz", duration: 50, amountCents: 22000 },
  { id: "svc-nutri", name: "Consulta de nutrição", professionalId: "pro-marina", duration: 40, amountCents: 24000 },
] as const;

export const rooms = [
  { id: "room-01", name: "Sala 01", description: "Consultório médico", professionalIds: ["pro-camila"] },
  { id: "room-02", name: "Sala 02", description: "Fisioterapia", professionalIds: ["pro-rafael"] },
  { id: "room-03", name: "Sala 03", description: "Psicologia", professionalIds: ["pro-beatriz"] },
  { id: "room-04", name: "Sala 04", description: "Nutrição", professionalIds: ["pro-marina"] },
];

function appointment(id: string, patientId: string, serviceId: string, date: string, time: string,
  status: AppointmentStatus, paid = false): Appointment {
  const service = services.find((entry) => entry.id === serviceId)!;
  return {
    id, patientId, serviceId, date, time, status, unitId: "unit-aurora",
    professionalId: service.professionalId,
    roomId: rooms.find((room) => room.professionalIds.includes(service.professionalId))!.id,
    duration: service.duration, amountCents: service.amountCents, financialStatus: paid ? "paid" : "open",
  };
}

const appointments: Appointment[] = [
  appointment("apt-001", "pat-mariana", "svc-consulta", "2026-10-29", "08:00", "completed", true),
  appointment("apt-002", "pat-ricardo", "svc-consulta", "2026-10-29", "08:45", "arrived"),
  appointment("apt-003", "pat-ana", "svc-retorno", "2026-10-29", "09:30", "confirmed"),
  appointment("apt-004", "pat-carlos", "svc-consulta", "2026-10-29", "10:15", "confirmed"),
  appointment("apt-005", "pat-juliana", "svc-consulta", "2026-10-29", "11:00", "scheduled"),
  appointment("apt-006", "pat-pedro", "svc-retorno", "2026-10-29", "13:00", "confirmed"),
  appointment("apt-007", "pat-fernanda", "svc-consulta", "2026-10-29", "14:00", "scheduled"),
  appointment("apt-008", "pat-lucas", "svc-retorno", "2026-10-29", "15:30", "confirmed"),
  appointment("apt-009", "pat-gabriela", "svc-fisio", "2026-10-29", "09:00", "confirmed"),
  appointment("apt-010", "pat-eduardo", "svc-fisio", "2026-10-29", "10:00", "scheduled"),
  appointment("apt-011", "pat-patricia", "svc-psico", "2026-10-29", "09:00", "confirmed"),
  appointment("apt-012", "pat-bruno", "svc-nutri", "2026-10-29", "09:20", "confirmed"),
  appointment("apt-013", "pat-mariana", "svc-nutri", "2026-10-29", "11:00", "scheduled"),
  appointment("apt-014", "pat-carlos", "svc-fisio", "2026-10-30", "09:00", "confirmed"),
  appointment("apt-015", "pat-ana", "svc-nutri", "2026-10-30", "14:00", "confirmed"),
  appointment("apt-016", "pat-pedro", "svc-consulta", "2026-10-30", "09:30", "scheduled"),
  appointment("apt-017", "pat-juliana", "svc-retorno", "2026-10-30", "10:15", "confirmed"),
  appointment("apt-018", "pat-fernanda", "svc-consulta", "2026-10-30", "11:00", "confirmed"),
  appointment("apt-019", "pat-lucas", "svc-consulta", "2026-10-30", "13:00", "scheduled"),
  appointment("apt-psico-history", "pat-patricia", "svc-psico", "2026-10-28", "09:00", "completed", true),
  appointment("apt-nutri-history", "pat-bruno", "svc-nutri", "2026-10-28", "08:00", "completed", true),
];

// Administrative history only: no clinical findings, diagnoses or professional documents.
for (const [dayIndex, date] of ["2026-10-26", "2026-10-27", "2026-10-28"].entries()) {
  for (let index = 0; index < 5 + dayIndex; index++) {
    const time = ["08:00", "08:45", "09:30", "10:15", "11:00", "13:00", "14:00"][index];
    appointments.push(appointment(`apt-history-${dayIndex}-${index}`, patients[(index + dayIndex) % patients.length].id,
      index % 2 ? "svc-retorno" : "svc-consulta", date, time, "completed", index !== 4));
  }
  appointments.push(appointment(`apt-fisio-${dayIndex}`, patients[8 + dayIndex].id, "svc-fisio", date, "10:00", "completed", true));
}

export const initialClinicData: ClinicData = {
  version: 7, nextId: 1000, patients, patientChanges: [], contactRequests: [], appointments, encounters: [], clinicalDocuments: [], finance: createFinanceSeed(appointments), portal: createPortalSeed(), work: createProjectSeed(), admin: createAdminSeed(),
  activities: [
    { id: "activity-001", appointmentId: "apt-002", message: "Marina Costa registrou a chegada de Ricardo Mendes.", at: "2026-10-29T08:50:00-03:00" },
    { id: "activity-002", appointmentId: "apt-003", message: "Marina Costa confirmou o retorno de Ana Martins às 09:30.", at: "2026-10-29T08:30:00-03:00" },
    { id: "activity-003", appointmentId: "apt-012", message: "Marina Costa reservou a Sala 04 para Bruno Carvalho.", at: "2026-10-28T16:20:00-03:00" },
  ],
};
