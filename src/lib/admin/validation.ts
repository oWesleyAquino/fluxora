import { z } from "zod";
import type { AdminData, AdminEntity } from "./types";
import type { ClinicData } from "../clinic/types";
export const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Informe horário válido.");
export const dateSchema = z.iso.date().refine(d => d >= "2026-01-01" && d <= "2028-12-31", "Use datas entre 2026 e 2028.");
const name = z.string().trim().min(3, "Use pelo menos 3 caracteres.").max(120), id = z.string().min(1).max(120), revision = z.number().int().positive();
export const emailSchema = z.string().trim().email().refine(v => v.endsWith(".example"), "Use um e-mail sintético terminado em .example.");
export const phoneSchema = z.string().regex(/^\(00\) \d{5}-\d{4}$/, "Use telefone cenográfico no formato (00) 00000-0000.");
export const hoursSchema = z.array(z.object({ days: z.array(z.number().int().min(0).max(6)).min(1).max(7).refine(v => new Set(v).size === v.length), start: timeSchema, end: timeSchema }).refine(v => v.start < v.end, "O fim precisa ser posterior ao início.")).max(28).refine(list => list.every((p, i) => list.every((q, j) => i === j || !p.days.some(d => q.days.includes(d)) || p.start >= q.end || q.start >= p.end)), "Os intervalos de funcionamento não podem se sobrepor.");
const names = z.array(id).max(200).refine(v => new Set(v).size === v.length, "Não repita vínculos.");
export const namedSchema = z.object({ name, active: z.boolean() });
export const unitSchema = namedSchema.extend({ address: z.string().max(240), phone: phoneSchema, hours: hoursSchema });
export const staffSchema = namedSchema.extend({ email: emailSchema, functionName: name, sectorId: id.nullable(), unitIds: names, profession: z.string().min(3).max(120).nullable(), specialtyId: id.nullable(), initials: z.string().min(1).max(4), defaultDuration: z.number().int().min(15).max(120).multipleOf(5), hours: hoursSchema, agendaVisible: z.boolean() });
export const roomSchema = namedSchema.extend({ unitId: id, description: z.string().max(500), capacity: z.number().int().min(1).max(100), resources: z.array(z.string().min(1).max(100)).max(30), professionalIds: names });
export const serviceSchema = namedSchema.extend({ category: name, description: z.string().max(2000), duration: z.number().int().min(15).max(120).multipleOf(5), amountCents: z.number().int().min(0).max(10000000), professionalIds: names, unitIds: names, modality: z.enum(["onsite", "remote"]), online: z.boolean(), hours: hoursSchema });
export const blockSchema = z.object({ target: z.enum(["organization", "unit", "professional", "room", "service"]), targetId: id, date: dateSchema, endDate: dateSchema, start: timeSchema, end: timeSchema, reason: z.string().trim().min(5).max(300), active: z.boolean() }).refine(v => v.date <= v.endDate && v.start < v.end, "Revise as datas e os horários do bloqueio.");
export const userSchema = z.object({ label: name, role: z.enum(["doctor", "reception", "finance", "patient"]), personId: id, unitIds: names, active: z.boolean(), fixed: z.boolean() });
export const organizationSchema = z.object({ id: z.literal("org-aurora"), name, displayName: name, phone: phoneSchema, email: emailSchema, address: z.string().max(240), timezone: z.literal("America/Sao_Paulo"), logo: z.enum(["aurora", "initials"]), accent: z.enum(["violet", "neutral"]), legalId: z.null(), hours: hoursSchema, revision });
export const preferenceSchema = z.object({ displayName: z.string().trim().max(120), navigation: z.enum(["expanded", "compact"]), home: z.string().max(120), notifications: z.boolean(), calendarFormat: z.enum(["day-month", "weekday"]), agendaView: z.enum(["day", "week"]) });
export const entitySchemas = { units: unitSchema, staff: staffSchema, rooms: roomSchema, services: serviceSchema, sectors: namedSchema, specialties: namedSchema, blocks: blockSchema, users: userSchema };
export function validAdminData(data: ClinicData) {
    const a = data.admin;
    if (!a || !organizationSchema.safeParse(a.organization).success)
        return false;
    for (const entity of Object.keys(entitySchemas) as AdminEntity[]) {
        const records = a[entity];
        if (!Array.isArray(records) || records.length > (entity === "blocks" ? 1000 : 500) || new Set(records.map(r => r.id)).size !== records.length || !records.every(r => entitySchemas[entity].safeParse(r).success && id.safeParse(r.id).success && revision.safeParse(r.revision).success))
            return false;
    }
    if (!a.staff.some(s => s.id === "pro-camila" && s.active && s.profession !== null))
        return false;
    const units = (ids: string[]) => ids.every(id => a.units.some(u => u.id === id));
    const staff = (ids: string[]) => ids.every(id => a.staff.some(s => s.id === id && s.profession !== null));
    if (!a.staff.every(s => units(s.unitIds) && (!s.sectorId || a.sectors.some(r => r.id === s.sectorId)) && (!s.specialtyId || a.specialties.some(r => r.id === s.specialtyId))))
        return false;
    if (!a.rooms.every(r => units([r.unitId]) && staff(r.professionalIds)) || !a.services.every(s => units(s.unitIds) && staff(s.professionalIds)))
        return false;
    if (!a.blocks.every(b => blockTargetExists(a, b.target, b.targetId)))
        return false;
    if (!a.users.every(u => units(u.unitIds) && (u.role === "patient" ? data.patients.some(p => p.id === u.personId) : a.staff.some(s => s.id === u.personId))))
        return false;
    if (!["doctor", "reception", "finance", "patient"].every(role => a.users.some(u => u.id === `user-${role}` && u.role === role && u.fixed && u.active && u.personId === (role === "doctor" ? "pro-camila" : role === "patient" ? "pat-ana" : `account-${role}`))))
        return false;
    if (!z.record(z.string(), preferenceSchema).safeParse(a.preferences).success || !z.array(z.object({ id, authorId: id, at: z.iso.datetime({ offset: true }), action: id, resource: id, resourceId: id, summary: z.string().max(500) })).max(10000).safeParse(a.events).success || new Set(a.events.map(e => e.id)).size !== a.events.length)
        return false;
    const capabilities = ["agenda.view", "agenda.edit", "patients.view", "patients.create", "patients.edit", "clinical.view", "clinical.edit", "clinical.export", "finance.view", "finance.manage", "finance.export", "projects.view", "projects.edit", "projects.manage", "portal.view", "portal.edit", "admin.manage"];
    if (!a.overrides || typeof a.overrides !== "object" || Object.entries(a.overrides).some(([role, values]) => !["doctor", "professional", "reception", "finance", "patient", "visitor"].includes(role) || !values || Object.entries(values).some(([key, value]) => !capabilities.includes(key) || typeof value !== "boolean" || key === "admin.manage")))
        return false;
    return [...a.units, ...a.rooms, ...a.staff, ...a.services, ...a.sectors, ...a.specialties, ...a.blocks, ...a.users].every(r => { const m = /^(?:unit|room|pro|staff|service|sector|specialty|block|user)-(\d+)$/.exec(r.id); return !m || Number(m[1]) < data.nextId; });
}
export function blockTargetExists(a: AdminData, target: string, id: string) { return target === "organization" ? id === a.organization.id : target === "unit" ? a.units.some(r => r.id === id) : target === "professional" ? a.staff.some(r => r.id === id && r.profession !== null) : target === "room" ? a.rooms.some(r => r.id === id) : a.services.some(r => r.id === id); }
