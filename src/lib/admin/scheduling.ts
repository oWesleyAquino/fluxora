import type { AdminData, TimePeriod } from "./types";
import type { AppointmentInput, Appointment } from "../clinic/types";
import { activeReferences } from "./catalog";
export const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
const contains = (hours: TimePeriod[], day: number, start: number, end: number) => hours.some(p => p.days.includes(day) && minutes(p.start) <= start && minutes(p.end) >= end);
export function appointmentUnit(a: AdminData, input: Pick<AppointmentInput, "unitId" | "roomId" | "serviceId">) { return input.unitId ?? a.rooms.find(r => r.id === input.roomId)?.unitId ?? a.services.find(s => s.id === input.serviceId)?.unitIds[0] ?? ""; }
export function schedulingRestriction(a: AdminData, input: AppointmentInput) {
    const unitId = appointmentUnit(a, input), service = a.services.find(s => s.id === input.serviceId), pro = a.staff.find(p => p.id === input.professionalId), unit = a.units.find(u => u.id === unitId);
    if (!activeReferences(a, input.serviceId, input.professionalId, unitId, input.roomId))
        return "Serviço, profissional, unidade ou sala indisponível para novos agendamentos. Revise os vínculos e a situação operacional.";
    const start = minutes(input.time), end = start + input.duration, day = new Date(`${input.date}T12:00:00Z`).getUTCDay();
    if (!contains(a.organization.hours, day, start, end) || !contains(unit!.hours, day, start, end) || !contains(pro!.hours, day, start, end) || service!.hours.length && !contains(service!.hours, day, start, end))
        return "Horário fora do funcionamento ou da escala disponível. Escolha outro intervalo; agendamentos existentes foram preservados.";
    const block = a.blocks.find(b => b.active && b.date <= input.date && b.endDate >= input.date && minutes(b.start) < end && minutes(b.end) > start && (b.target === "organization" || b.target === "unit" && b.targetId === unitId || b.target === "professional" && b.targetId === input.professionalId || b.target === "room" && input.roomId && b.targetId === input.roomId || b.target === "service" && b.targetId === input.serviceId));
    return block ? `Horário indisponível por bloqueio administrativo: ${block.reason}. Consulte a recepção para ajustar horários existentes.` : null;
}
export function affectedAppointments(a: AdminData, appointments: readonly Appointment[]) { return appointments.filter(p => !["cancelled", "no-show", "completed"].includes(p.status) && schedulingRestriction(a, p)); }
