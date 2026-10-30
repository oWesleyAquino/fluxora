import type { AdminData } from "../admin/types";
import { getCollaborators } from "../admin/catalog";
import { allowed } from "../admin/permissions";
import { professionals } from "../clinic/fixtures";
import { demoAccounts } from "../demo-auth";
import type { Project, ProjectActor, Task, Sector } from "./types";
// References to the existing identities; no additional user accounts or credentials.
export function collaborators(admin?:AdminData) {
    if (admin) return getCollaborators(admin);
    return [
        ...professionals.map(p => ({ id: p.id, name: p.name, sector: "Equipe assistencial" as Sector })),
        { id: "account-reception", name: demoAccounts.reception.name, sector: "Recepção" as Sector },
        { id: "account-finance", name: demoAccounts.finance.name, sector: "Financeiro" as Sector },
    ];
}
export const collaboratorName = (id: string | null, admin?:AdminData) => id ? collaborators(admin).find(p => p.id === id)?.name ?? "Colaborador indisponível" : "Responsabilidade do setor";
export function actorId(actor: ProjectActor) { return actor.role === "doctor" ? collaborators(actor.admin).some(p => p.id === actor.professionalId) ? actor.professionalId : null : actor.role === "reception" ? "account-reception" : actor.role === "finance" ? "account-finance" : null; }
export const isProjectAdmin = (actor: ProjectActor) => actor.role === "doctor" && actor.professionalId === "pro-camila" && (!actor.admin || allowed(actor.admin,actor,"projects.manage"));
export function actorSector(actor: ProjectActor): Sector | null { if(actor.admin)return actor.admin.staff.find(s=>s.id===actorId(actor))?.sectorId??null;return actor.role === "doctor" ? "Equipe assistencial" : actor.role === "reception" ? "Recepção" : actor.role === "finance" ? "Financeiro" : null; }
export function canViewProject(actor: ProjectActor, project: Project) { const id = actorId(actor), sector = actorSector(actor); if(actor.admin&&!allowed(actor.admin,actor,"projects.view"))return false;return Boolean(id && (isProjectAdmin(actor) || project.managerId === id || project.participants.includes(id) || sector && project.sharedSectors.includes(sector))); }
export const canManageProject = (actor: ProjectActor, project: Project) => (!actor.admin||allowed(actor.admin,actor,"projects.manage")) && canViewProject(actor, project) && (isProjectAdmin(actor) || project.managerId === actorId(actor));
export function canEditTask(actor: ProjectActor, project: Project, task: Task) { const id = actorId(actor); return (!actor.admin||allowed(actor.admin,actor,"projects.edit")) && canViewProject(actor, project) && !task.archived && project.status !== "archived" && project.status !== "completed" && (canManageProject(actor, project) || task.assigneeId === id || task.participants.includes(id!) || task.assigneeId === null && task.sector === actorSector(actor)); }
export const taskIsMine = (actor: ProjectActor, task: Task) => task.assigneeId === actorId(actor) || task.participants.includes(actorId(actor) ?? "") || task.assigneeId === null && task.sector === actorSector(actor);
export function canParticipate(project: Pick<Project, "managerId" | "participants" | "sharedSectors">, id: string, admin?:AdminData) { const person = collaborators(admin).find(p => p.id === id); return id === "pro-camila" || project.managerId === id || project.participants.includes(id) || Boolean(person && project.sharedSectors.includes(person.sector)); }
