import { allowed } from "../admin/permissions";
import type { DemoRole } from "../demo-auth";
import { clinic } from "../clinic/fixtures";
import type { Appointment, AppointmentInput, ClinicData, MutationResult } from "../clinic/types";
import { appointmentConflict, isValidDate, saveAppointment, validateAppointment } from "../clinic/operations";
import { availableSlots } from "../clinic/selectors";
import { preferenceSchema } from "./validation";
import type { PortalBooking, PortalCommand } from "./types";

export const portalPolicy = { leadHours: 24, approvalRequired: true, unit: "Clínica Aurora · unidade única", address: "Alameda das Acácias, 120 · endereço cenográfico", contact: "recepcao@clinica-aurora.example", phone: "(00) 00000-0200" } as const;
export const canOperatePortal = (role: DemoRole) => role === "patient" || role === "visitor";
export function portalChangeRestriction(data: ClinicData, entry: Appointment) {
  if (entry.patientId !== clinic.portalPatientId || !["requested", "scheduled", "confirmed"].includes(entry.status)) return "Somente consultas futuras solicitadas, agendadas ou confirmadas podem ser alteradas pelo portal.";
  const hours = (Date.parse(`${entry.date}T${entry.time}:00-03:00`) - Date.parse(`${clinic.referenceDate}T${clinic.referenceTime}:00-03:00`)) / 3600000;
  if (hours <= 0 || entry.status !== "requested" && hours < portalPolicy.leadHours) return "Alterações com menos de 24 horas de antecedência devem ser tratadas com a recepção. A consulta não foi alterada.";
  if (data.encounters.some((item) => item.appointmentId === entry.id)) return "Este agendamento já possui registro de atendimento. Procure a recepção.";
  const charges = new Set(data.finance.charges.filter((item) => item.appointmentId === entry.id).map((item) => item.id));
  if (entry.financialStatus === "paid" || data.finance.transactions.some((item) => charges.has(item.chargeId) && ["reported", "confirmed", "reconciled"].includes(item.status))) return "Há pagamento informado ou confirmado neste agendamento. A recepção precisa analisar a alteração e as condições financeiras.";
  return null;
}
export function bookingCandidates(data:ClinicData,input:PortalBooking):AppointmentInput[]{
 const service=data.admin.services.find(s=>s.id===input.serviceId&&s.active&&s.online);if(!service)return [];
 return service.professionalIds.filter(id=>(!input.professionalId||id===input.professionalId)&&data.admin.staff.some(s=>s.id===id&&s.active&&s.agendaVisible)).flatMap(professionalId=>service.unitIds.filter(id=>(!input.unitId||id===input.unitId)&&data.admin.units.some(u=>u.id===id&&u.active)&&data.admin.staff.find(s=>s.id===professionalId)?.unitIds.includes(id)).flatMap(unitId=>{
  const roomIds=service.modality==="remote"?[""]:data.admin.rooms.filter(r=>r.active&&r.unitId===unitId&&r.professionalIds.includes(professionalId)&&(!input.roomId||r.id===input.roomId)).map(r=>r.id);
  return roomIds.map(roomId=>({patientId:clinic.portalPatientId,serviceId:service.id,professionalId,unitId,roomId,date:input.date,time:input.time,duration:service.duration,status:"requested" as const}));
 }));
}
export function bookingInput(data:ClinicData,input:PortalBooking,ignoreId?:string):AppointmentInput|null{return bookingCandidates(data,input).find(candidate=>!validateAppointment(candidate,data.patients,data.admin)&&!appointmentConflict(data.appointments,candidate,ignoreId))??null;}
export function portalSlots(data:ClinicData,serviceId:string,professionalId:string,date:string,ignoreId?:string,unitId?:string){
 if(!isValidDate(date)||date<clinic.referenceDate)return [];
 const appointments=data.appointments.filter(e=>e.id!==ignoreId);
 const slots=bookingCandidates(data,{serviceId,professionalId,date,time:"09:00",unitId}).flatMap(candidate=>availableSlots(appointments,candidate.professionalId,date,candidate.duration,data.admin,{serviceId,unitId:candidate.unitId,roomId:candidate.roomId}).filter(time=>!validateAppointment({...candidate,time},data.patients,data.admin)&&!appointmentConflict(appointments,{...candidate,time})));
 return [...new Set(slots)].sort();
}
export function mutatePortal(data: ClinicData, role: DemoRole, command: PortalCommand): MutationResult {
  const fail = (error: string): MutationResult => ({ ok: false, error });
  if (!canOperatePortal(role) || !allowed(data.admin,{role,professionalId:clinic.doctorId},"portal.edit")) return fail("Para realizar ações no portal, escolha a experiência do paciente em /demo.");
  if (data.nextId >= 999990) return fail("Limite da demonstração atingido. Restaure os dados iniciais.");
  const at = new Date().toISOString();
  if (command.type === "book" || command.type === "reschedule" || command.type === "cancel") {
    const previous = command.type !== "book" ? data.appointments.find((entry) => entry.id === command.id && entry.patientId === clinic.portalPatientId) : undefined;
    if (command.type !== "book") { if (!previous) return fail("Consulta indisponível para este paciente."); const reason = portalChangeRestriction(data, previous); if (reason) return fail(reason); }
    const input = command.type === "cancel" ? { ...previous!, status: "cancelled" as const } : bookingInput(data,command.input,previous?.id);
    if (!input) return fail("Selecione um serviço e um profissional compatível.");
    if (command.type === "reschedule" && (input.serviceId !== previous!.serviceId || input.professionalId !== previous!.professionalId)) return fail("Reagendamentos preservam serviço e profissional. Para trocar, consulte a recepção.");
    if (command.type === "reschedule" && input.date === previous!.date && input.time === previous!.time) return fail("Escolha uma data ou horário diferente para reagendar.");
    if (command.type !== "cancel" && !portalSlots(data, input.serviceId, input.professionalId, input.date, previous?.id, input.unitId).includes(input.time)) return fail("Este horário não está mais disponível. Consulte os horários e escolha outra opção.");
    const result = saveAppointment(data, input, previous?.id); if (!result.ok) return result;
    const action = command.type === "book" ? "solicitou uma consulta" : command.type === "reschedule" ? "solicitou reagendamento" : "cancelou a consulta pelo portal";
    return { ok: true, data: { ...result.data, activities: result.data.activities.map((entry, index) => index === 0 ? { ...entry, message: `Ana Martins ${action}: ${input.date.split("-").reverse().join("/")} às ${input.time}. ${command.type === "cancel" ? "" : "Aguardando confirmação da recepção."}` } : entry) } };
  }
  if (command.type === "read") {
    if (command.id !== "all" && !data.portal.notifications.some((entry) => entry.id === command.id && entry.patientId === clinic.portalPatientId)) return fail("Notificação indisponível.");
    return { ok: true, data: { ...data, nextId: data.nextId + 1, portal: { ...data.portal, notifications: data.portal.notifications.map((entry) => command.id === "all" || entry.id === command.id ? { ...entry, readAt: entry.readAt ?? at } : entry) } } };
  }
  if (command.type === "preferences") {
    const parsed = preferenceSchema.safeParse(command.input); if (!parsed.success) return fail("Revise as preferências selecionadas.");
    return { ok: true, data: { ...data, nextId: data.nextId + 1, portal: { ...data.portal, preferences: parsed.data } } };
  }
  if (command.type === "upload") {
    if (!command.synthetic || !data.appointments.some((entry) => entry.id === command.appointmentId && entry.patientId === clinic.portalPatientId)) return fail("Vincule uma consulta própria e confirme o uso de conteúdo exclusivamente sintético.");
    if (data.portal.uploads.length >= 500 || command.title.trim().length < 3 || command.title.length > 120 || !command.filename.toLowerCase().endsWith(".txt") || command.filename.length > 120 || command.content.trim().length < 10 || command.content.length > 10000 || command.content.includes("\u0000")) return fail("Use título de 3 a 120 caracteres e arquivo .txt sintético com 10 a 10.000 caracteres.");
    if (data.portal.uploads.some((entry) => entry.appointmentId === command.appointmentId && entry.filename === command.filename && entry.content === command.content.trim())) return fail("Este arquivo já foi recebido para esta consulta.");
    return { ok: true, data: { ...data, nextId: data.nextId + 1, portal: { ...data.portal, uploads: [{ id: `upload-${data.nextId}`, patientId: clinic.portalPatientId, appointmentId: command.appointmentId, title: command.title.trim(), filename: command.filename, content: command.content.trim(), createdAt: at }, ...data.portal.uploads] } } };
  }
  return fail("Operação indisponível.");
}
