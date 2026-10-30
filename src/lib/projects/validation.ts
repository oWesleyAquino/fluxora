import { z } from "zod";
import type { ClinicData } from "../clinic/types";


export const adminDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => { const d = new Date(`${v}T12:00:00Z`); return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v && v >= "2026-01-01" && v <= "2028-12-31"; }, "Informe uma data válida entre 2026 e 2028.");
const id = z.string().min(1).max(100), title = z.string().trim().min(3, "Use pelo menos 3 caracteres.").max(120), text = z.string().trim().max(5000), person = id;
const people = z.array(person).max(200).refine(v => new Set(v).size === v.length), sector = z.string().min(1).max(120), priority = z.enum(["low", "normal", "high", "urgent"]), stage = z.enum(["backlog", "todo", "doing", "review", "done"]), timestamp = z.iso.datetime({ offset: true });
const check = z.object({ id, title, done: z.boolean() });
const distinct = (items: readonly {
    id: string;
}[]) => new Set(items.map(i => i.id)).size === items.length;
export const projectSchema = z.object({ name: title, description: text, category: title, unit: title, unitId:id.optional(), sector, managerId: person, participants: people, sharedSectors: z.array(sector).max(100).refine(v => new Set(v).size === v.length), startDate: adminDate, dueDate: adminDate, status: z.enum(["planned", "active", "paused", "completed", "archived"]), priority, columns: z.array(z.object({ id: stage, name: z.string().trim().min(2).max(40) })).length(5).refine(v => distinct(v) && new Set(v.map(c => c.name.toLocaleLowerCase("pt-BR"))).size === 5, "Mantenha cinco etapas com nomes distintos."), milestones: z.array(check).max(50).refine(distinct) }).refine(v => v.startDate <= v.dueDate, { message: "O prazo deve ser igual ou posterior ao início.", path: ["dueDate"] });
export const taskSchema = z.object({ projectId: id, title, description: text, assigneeId: person.nullable(), participants: people, sector, priority, stage, dueDate: adminDate, checklist: z.array(check).max(50).refine(distinct), subtasks: z.array(check.extend({ assigneeId: person.nullable() })).max(50).refine(distinct) });
export const routineSchema = z.object({ name: title, projectId: id, sector, assigneeId: person.nullable(), frequency: z.enum(["daily", "weekly", "monthly"]), startDate: adminDate, nextDate: adminDate, active: z.boolean() }).refine(v => v.nextDate >= v.startDate, { message: "Próxima execução não pode anteceder o início.", path: ["nextDate"] });
const fileSchema = z.object({ id, filename: z.string().max(120).refine(v => v.toLowerCase().endsWith(".txt")), title, content: z.string().trim().min(10).max(10000).refine(v => !v.includes("\u0000")), authorId: person, at: timestamp });
const persistedProject = projectSchema.and(z.object({ id, revision: z.number().int().positive(), createdAt: timestamp, updatedAt: timestamp, attachments: z.array(fileSchema).max(20) }));
const persistedTask = taskSchema.extend({ id, revision: z.number().int().positive(), order: z.number().int().nonnegative(), createdAt: timestamp, updatedAt: timestamp, archived: z.boolean(), routineId: id.nullable(), occurrenceDate: adminDate.nullable(), attachments: z.array(fileSchema).max(20) });
const dataSchema = z.object({ projects: z.array(persistedProject).max(100), tasks: z.array(persistedTask).max(2000), comments: z.array(z.object({ id, taskId: id, authorId: person, at: timestamp, content: z.string().trim().min(2).max(2000) })).max(5000), events: z.array(z.object({ id, projectId: id, taskId: id.nullable(), authorId: person, at: timestamp, message: z.string().min(1).max(500) })).max(10000), routines: z.array(routineSchema.and(z.object({ id, revision: z.number().int().positive() }))).max(200) });
export function validProjectData(data: ClinicData) {
    const result = dataSchema.safeParse(data.work);
    if (!result.success)
        return false;
    const work = result.data;
    if(work.projects.some(p=>p.unitId&&!data.admin.units.some(u=>u.id===p.unitId)))return false;
    const peopleIds = new Set(data.admin.staff.map(s=>s.id));
    if ([...work.projects.flatMap(p=>[p.managerId,...p.participants]),...work.tasks.flatMap(t=>[t.assigneeId,...t.participants,...t.subtasks.map(s=>s.assigneeId)]),...work.comments.map(c=>c.authorId),...work.events.map(e=>e.authorId),...work.routines.map(r=>r.assigneeId)].some(id=>id&&!peopleIds.has(id)))return false;
    if (![work.projects, work.tasks, work.comments, work.events, work.routines].every(distinct))
        return false;
    const project = (id: string) => work.projects.find(p => p.id === id), task = (id: string) => work.tasks.find(t => t.id === id);
    if (!work.tasks.every(t => { const p = project(t.projectId); const r = work.routines.find(r => r.id === t.routineId); return p && t.dueDate >= p.startDate && t.dueDate <= p.dueDate && (t.routineId === null ? t.occurrenceDate === null : r && r.projectId === t.projectId && t.occurrenceDate !== null); }))
        return false;
    if (!work.routines.every(r => project(r.projectId)) || !work.comments.every(c => task(c.taskId)) || !work.events.every(e => project(e.projectId) && (!e.taskId || task(e.taskId)?.projectId === e.projectId)))
        return false;
    const occurrences = work.tasks.filter(t => t.routineId).map(t => `${t.routineId}/${t.occurrenceDate}`);
    if (new Set(occurrences).size !== occurrences.length)
        return false;
    for (const item of [...work.projects, ...work.tasks])
        if (!distinct(item.attachments))
            return false;
    return [...work.projects, ...work.tasks, ...work.routines, ...work.comments, ...work.projects.flatMap(p => p.attachments), ...work.tasks.flatMap(t => t.attachments)].every(item => { const match = /^(?:project|task|routine|comment|adminfile)-(\d+)$/.exec(item.id); return !match || Number(match[1]) < data.nextId; });
}
