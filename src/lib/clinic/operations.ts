import { validAdminData } from "../admin/validation";
import { getProfessionals, getServices } from "../admin/catalog";
import { schedulingRestriction, appointmentUnit } from "../admin/scheduling";
import type { AdminData } from "../admin/types";
import { validProjectData } from "../projects/validation";
import { clinic, patients, professionals as initialProfessionals, rooms as initialRooms, services as initialServices } from "./fixtures";
import { occupiesSlot, patientById, statusLabels, toMinutes } from "./selectors";
import type { Appointment, AppointmentInput, ClinicData, MutationResult } from "./types";
import { patientSchema, contactSchema } from "./patients";
import { validClinicalData } from "./clinical";
import { validFinanceData } from "../finance/operations";
import { validPortalData } from "../portal/validation";

export function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value && value >= "2026-01-01" && value <= "2027-12-31";
}

export function validateAppointment(input: AppointmentInput, directory = patients, admin?: AdminData, historical = false): string | null {
  const professionals = admin ? getProfessionals(admin) : undefined;
  const services = admin ? getServices(admin) : undefined;
  const rooms = admin?.rooms;
  if(admin && input.unitId && !admin.units.some(u=>u.id===input.unitId))return "Unidade indisponível neste cadastro.";
  if (!directory.some((entry) => entry.id === input.patientId) || !(professionals ?? initialProfessionals).some((entry) => entry.id === input.professionalId)) return "Selecione paciente e profissional cadastrados.";
  const service = (services ?? initialServices).find((entry) => entry.id === input.serviceId);
  if (!service || !("professionalIds" in service ? (service.professionalIds as string[]).includes(input.professionalId) : service.professionalId === input.professionalId)) return "O serviço deve pertencer ao profissional selecionado.";
  if (!(admin?.services.find(s=>s.id===input.serviceId)?.modality === "remote" && !input.roomId) && !(rooms ?? initialRooms).some((entry) => entry.id === input.roomId && (historical || entry.professionalIds.includes(input.professionalId)))) return "Selecione uma sala compatível com o profissional.";
  if (!isValidDate(input.date)) return "Informe uma data válida entre 2026 e 2027.";
  const weekday = new Date(`${input.date}T12:00:00Z`).getUTCDay();
  if (!admin && (weekday === 0 || weekday === 6)) return "A clínica atende de segunda a sexta-feira.";
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time)) return "Informe um horário válido.";
  if (!Number.isInteger(input.duration) || input.duration < 15 || input.duration > 120 || input.duration % 5 !== 0) return "A duração deve ser de 15 a 120 minutos, em intervalos de 5 minutos.";
  const start = toMinutes(input.time), end = start + input.duration;
  if (!admin && !((start >= 480 && end <= 720) || (start >= 780 && end <= 1080))) return "Use o horário de funcionamento: 08:00–12:00 ou 13:00–18:00.";
  if (typeof input.status !== "string" || !Object.hasOwn(statusLabels, input.status)) return "Selecione uma situação válida.";
  if (admin && !historical) return schedulingRestriction(admin, input);
  return null;
}

export function appointmentConflict(entries: readonly Appointment[], input: AppointmentInput, ignoreId?: string) {
  if (!occupiesSlot(input as Appointment)) return null;
  const start = toMinutes(input.time), end = start + input.duration;
  const overlap = entries.find((entry) => entry.id !== ignoreId && entry.date === input.date && occupiesSlot(entry) &&
    toMinutes(entry.time) < end && toMinutes(entry.time) + entry.duration > start &&
    (entry.professionalId === input.professionalId || entry.patientId === input.patientId || Boolean(input.roomId) && entry.roomId === input.roomId));
  if (!overlap) return null;
  if (overlap.patientId === input.patientId) return "Este paciente já possui um agendamento nesse intervalo.";
  if (overlap.professionalId === input.professionalId) return "O profissional já possui um agendamento nesse intervalo.";
  return "A sala já está reservada nesse intervalo.";
}

export function saveAppointment(data: ClinicData, input: AppointmentInput, id?: string): MutationResult {
  if ((!id && data.appointments.length >= 2000) || data.activities.length >= 5000) return { ok: false, error: "O limite de registros desta demonstração foi atingido. Reinicie a sessão para continuar." };
  const previous = id ? data.appointments.find((entry) => entry.id === id) : undefined;
  const schedulingChanged = !previous || (["patientId","professionalId","serviceId","roomId","date","time","duration","unitId"] as const).some(key=>previous[key]!==input[key]);
  const validation = validateAppointment(input, data.patients, data.admin, !schedulingChanged);
  if (validation) return { ok: false, error: validation };
  if (data.patients.find((entry) => entry.id === input.patientId)?.status === "inactive" && (!previous || previous.patientId !== input.patientId || previous.time !== input.time || previous.date !== input.date)) return { ok: false, error: "Reative o cadastro antes de criar ou remarcar consultas." };
  if (id && !previous) return { ok: false, error: "O agendamento não foi encontrado. Atualize a agenda." };
  if (previous && data.finance.charges.some((entry) => entry.appointmentId === previous.id) && ["patientId", "professionalId", "serviceId"].some((key) => previous[key as keyof AppointmentInput] !== input[key as keyof AppointmentInput])) return { ok: false, error: "Este agendamento possui histórico de cobrança. Preserve paciente, profissional e serviço; crie outro agendamento se necessário." };
  if (previous && data.encounters.some((entry) => entry.appointmentId === previous.id) && ["patientId", "professionalId", "serviceId", "roomId", "date", "time", "duration"].some((key) => previous[key as keyof AppointmentInput] !== input[key as keyof AppointmentInput])) return { ok: false, error: "Este agendamento possui um registro clínico. Preserve seu vínculo e horário; crie outro agendamento se necessário." };
  if (previous && ["completed", "cancelled", "no-show"].includes(previous.status)) return { ok: false, error: "Agendamentos encerrados são mantidos apenas para consulta." };
  if (previous?.financialStatus === "paid") return { ok: false, error: "Agendamentos com recebimento registrado não podem ser alterados nesta etapa." };
  if (previous?.status === "arrived" && input.status === "no-show") return { ok: false, error: "Um paciente com chegada registrada não pode ser marcado como não compareceu." };
  const moved = !previous || previous.date !== input.date || previous.time !== input.time;
  if (moved && `${input.date}T${input.time}` < `${clinic.referenceDate}T${clinic.referenceTime}`) return { ok: false, error: "Escolha um horário a partir de 29/10/2026 às 09:00, a referência deste cenário." };
  if (moved && previous?.status === "arrived" && input.status === "arrived") return { ok: false, error: "Ao remarcar, escolha a situação Agendada ou Confirmada." };
  if (["completed", "no-show"].includes(input.status) && `${input.date}T${input.time}` > `${clinic.referenceDate}T${clinic.referenceTime}`) return { ok: false, error: "Não é possível encerrar um horário futuro em relação à referência do cenário." };
  if (!previous && ["completed", "cancelled", "no-show"].includes(input.status)) return { ok: false, error: "Crie o agendamento antes de registrar uma situação de encerramento." };
  const conflict = appointmentConflict(data.appointments, input, id);
  if (conflict) return { ok: false, error: conflict };
  const appointment: Appointment = {
    ...input, unitId: appointmentUnit(data.admin,input), id: id ?? `apt-${data.nextId}`, financialStatus: previous?.financialStatus ?? "open",
    amountCents: (previous?.serviceId === input.serviceId ? previous.amountCents : undefined) ?? data.admin.services.find((entry) => entry.id === input.serviceId)!.amountCents,
  };
  const changedDate = previous && (previous.date !== input.date || previous.time !== input.time);
  const action = !previous ? "criou o agendamento" : input.status === "cancelled" ? "cancelou o agendamento" : changedDate ? "remarcou o agendamento" : "atualizou o agendamento";
  return { ok: true, data: {
    ...data, nextId: data.nextId + 1,
    appointments: previous ? data.appointments.map((entry) => entry.id === id ? appointment : entry) : [...data.appointments, appointment],
    activities: [{ id: `activity-${data.nextId}`, appointmentId: appointment.id,
      message: `Marina Costa ${action} de ${patientById(input.patientId, data.patients).name}: ${input.date.split("-").reverse().join("/")} às ${input.time} · ${statusLabels[input.status]}.`,
      at: new Date().toISOString() }, ...data.activities],
  } };
}

/** Validate persisted synthetic data before any selector or UI consumes it. */
export function isClinicData(value: unknown): value is ClinicData {
  if (!value || typeof value !== "object") return false;
  const data = value as ClinicData;
  if (data.version !== 7 || !Number.isSafeInteger(data.nextId) || data.nextId < 1000 || data.nextId > 1_000_000 || !Array.isArray(data.appointments) || !Array.isArray(data.activities) || data.appointments.length > 2000 || data.activities.length > 5000) return false;
  if (!Array.isArray(data.patients) || data.patients.length > 2000 || !Array.isArray(data.patientChanges) || data.patientChanges.length > 5000 || !Array.isArray(data.contactRequests) || data.contactRequests.length > 5000) return false;
  const patientIds = new Set<string>();
  for (const patient of data.patients) {
    if (!patient || typeof patient.id !== "string" || !/^pat-[\w-]+$/.test(patient.id) || patientIds.has(patient.id) || !patientSchema.safeParse(patient).success || typeof patient.createdAt !== "string" || typeof patient.updatedAt !== "string" || !Number.isFinite(Date.parse(patient.createdAt)) || !Number.isFinite(Date.parse(patient.updatedAt))) return false;
    if (/^pat-\d+$/.test(patient.id) && Number(patient.id.slice(4)) >= data.nextId) return false;
    patientIds.add(patient.id);
  }
  if (!patientIds.has(clinic.portalPatientId) || !validAdminData(data)) return false;
  if (!data.patientChanges.every((entry) => entry && patientIds.has(entry.patientId) && ["doctor", "reception"].includes(entry.actor) && typeof entry.id === "string" && typeof entry.at === "string" && Number.isFinite(Date.parse(entry.at)) && Array.isArray(entry.fields) && entry.fields.every((field) => typeof field === "string"))) return false;
  if (new Set(data.patientChanges.map((entry) => entry.id)).size !== data.patientChanges.length || new Set(data.contactRequests.map((entry) => entry?.id)).size !== data.contactRequests.length) return false;
  if (!data.contactRequests.every((entry) => entry && entry.patientId === clinic.portalPatientId && typeof entry.id === "string" && ["pending", "applied"].includes(entry.status) && typeof entry.at === "string" && Number.isFinite(Date.parse(entry.at)) && contactSchema.safeParse(entry).success)) return false;
  const ids = new Set<string>();
  for (const entry of data.appointments) {
    if (!entry || typeof entry !== "object" || typeof entry.id !== "string" || !/^apt-[\w-]+$/.test(entry.id) || ids.has(entry.id)) return false;
    if (typeof entry.date !== "string" || typeof entry.time !== "string" || validateAppointment(entry, data.patients, data.admin, true)) return false;
    if (!["open", "paid"].includes(entry.financialStatus) || (!Number.isInteger(entry.amountCents) || entry.amountCents < 0 || entry.amountCents > 10000000)) return false;
    ids.add(entry.id);
  }
  if (data.appointments.some((entry) => appointmentConflict(data.appointments, entry, entry.id))) return false;
  if ([...ids].some((id) => /^apt-\d+$/.test(id) && Number(id.slice(4)) >= data.nextId)) return false;
  const activityIds = new Set<string>();
  return validAdminData(data) && validProjectData(data) && validClinicalData(data) && validFinanceData(data) && validPortalData(data) && data.activities.every((entry) => {
    if (!entry || typeof entry.id !== "string" || !/^activity-[\w-]+$/.test(entry.id) || activityIds.has(entry.id) ||
      !ids.has(entry.appointmentId) || typeof entry.message !== "string" || entry.message.length > 500 ||
      typeof entry.at !== "string" || !Number.isFinite(Date.parse(entry.at))) return false;
    activityIds.add(entry.id);
    return !(/^activity-\d+$/.test(entry.id) && Number(entry.id.slice(9)) >= data.nextId);
  });
}
