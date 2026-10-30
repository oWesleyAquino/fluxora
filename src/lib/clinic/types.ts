import type { AdminData } from "../admin/types";
import type { ProjectData } from "../projects/types";
import type { FinanceData } from "../finance/types";
import type { PortalData } from "../portal/types";
export type AppointmentStatus = "requested" | "scheduled" | "confirmed" | "arrived" | "completed" | "cancelled" | "no-show";
export type Appointment = {
  id: string;
  patientId: string;
  professionalId: string;
  serviceId: string;
  roomId: string;
  unitId?: string;
  date: string;
  time: string;
  duration: number;
  status: AppointmentStatus;
  financialStatus: "paid" | "open";
  amountCents: number;
};
export type AppointmentInput = Pick<Appointment,
  "patientId" | "professionalId" | "serviceId" | "roomId" | "unitId" | "date" | "time" | "duration" | "status">;
export type AdminActivity = { id: string; appointmentId: string; message: string; at: string };
export type PatientInput = {
  name: string; birthDate: string; phone: string; email: string; address: string;
  emergencyName: string; emergencyPhone: string; guardianName: string; guardianPhone: string;
  administrativeNotes: string; status: "active" | "inactive";
};
export type Patient = PatientInput & { id: string; createdAt: string; updatedAt: string };
export type PatientChange = { id: string; patientId: string; actor: "doctor" | "reception"; at: string; fields: string[] };
export type ContactRequest = { id: string; patientId: string; phone: string; email: string; address: string; at: string; status: "pending" | "applied" };
export type ClinicalRevision = { id: string; at: string; action: "draft" | "finalized" | "amended"; fields: Record<string, string>; reason: string; note: string };
export type ClinicalEncounter = { id: string; appointmentId: string; patientId: string; professionalId: string; status: "draft" | "finalized"; fields: Record<string, string>; createdAt: string; updatedAt: string; finalizedAt: string | null; revisions: ClinicalRevision[] };
export type ClinicalDocument = { id: string; encounterId: string; patientId: string; professionalId: string; category: "guidance" | "request" | "attachment" | "prescription" | "exam" | "result" | "declaration"; title: string; content: string; filename: string; createdAt: string; readyAt: string | null; releasedAt: string | null; events: { action: "created" | "reviewed" | "released" | "revoked"; at: string }[] };
export type ClinicData = { version: 7; nextId: number; patients: Patient[]; patientChanges: PatientChange[]; contactRequests: ContactRequest[]; appointments: Appointment[]; activities: AdminActivity[]; encounters: ClinicalEncounter[]; clinicalDocuments: ClinicalDocument[]; finance: FinanceData; portal: PortalData; work: ProjectData; admin: AdminData };
export type MutationResult = { ok: true; data: ClinicData } | { ok: false; error: string };
