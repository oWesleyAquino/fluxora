import type { AdminData } from "../admin/types";
import type { DemoRole } from "../demo-auth";
export const sectors = ["Recepção", "Administração", "Financeiro", "Operações", "Equipe assistencial", "Gestão"] as const;
export type Sector = string;
export const projectStatuses = { planned: "Planejado", active: "Ativo", paused: "Pausado", completed: "Concluído", archived: "Arquivado" } as const;
export const priorities = { low: "Baixa", normal: "Normal", high: "Alta", urgent: "Urgente" } as const;
export const stages = { backlog: "Backlog", todo: "A fazer", doing: "Em andamento", review: "Em revisão", done: "Concluído" } as const;
export type Stage = keyof typeof stages;
export type Priority = keyof typeof priorities;
export type ProjectActor = {
    role: DemoRole;
    professionalId: string;
    admin?: AdminData;
};
export type ProjectInput = {
    name: string;
    description: string;
    category: string;
    unit: string;
    unitId?: string;
    sector: Sector;
    managerId: string;
    participants: string[];
    sharedSectors: Sector[];
    startDate: string;
    dueDate: string;
    status: keyof typeof projectStatuses;
    priority: Priority;
    columns: {
        id: Stage;
        name: string;
    }[];
    milestones: {
        id: string;
        title: string;
        done: boolean;
    }[];
};
export type AdminAttachment = {
    id: string;
    filename: string;
    title: string;
    content: string;
    authorId: string;
    at: string;
};
export type Project = ProjectInput & {
    id: string;
    revision: number;
    createdAt: string;
    updatedAt: string;
    attachments: AdminAttachment[];
};
export type CheckItem = {
    id: string;
    title: string;
    done: boolean;
};
export type Subtask = CheckItem & {
    assigneeId: string | null;
};
export type TaskInput = {
    projectId: string;
    title: string;
    description: string;
    assigneeId: string | null;
    participants: string[];
    sector: Sector;
    priority: Priority;
    stage: Stage;
    dueDate: string;
    checklist: CheckItem[];
    subtasks: Subtask[];
};
export type Task = TaskInput & {
    id: string;
    revision: number;
    order: number;
    createdAt: string;
    updatedAt: string;
    archived: boolean;
    routineId: string | null;
    occurrenceDate: string | null;
    attachments: AdminAttachment[];
};
export type TaskComment = {
    id: string;
    taskId: string;
    authorId: string;
    at: string;
    content: string;
};
export type ProjectEvent = {
    id: string;
    projectId: string;
    taskId: string | null;
    authorId: string;
    at: string;
    message: string;
};
export const frequencies = { daily: "Diária", weekly: "Semanal", monthly: "Mensal" } as const;
export type RoutineInput = {
    name: string;
    projectId: string;
    sector: Sector;
    assigneeId: string | null;
    frequency: keyof typeof frequencies;
    startDate: string;
    nextDate: string;
    active: boolean;
};
export type Routine = RoutineInput & {
    id: string;
    revision: number;
};
export type ProjectData = {
    projects: Project[];
    tasks: Task[];
    comments: TaskComment[];
    events: ProjectEvent[];
    routines: Routine[];
};
export type ProjectCommand = {
    type: "project";
    input: ProjectInput;
    id?: string;
    revision?: number;
} | {
    type: "task";
    input: TaskInput;
    id?: string;
    revision?: number;
} | {
    type: "move";
    id: string;
    stage: Stage;
    beforeId?: string;
    revision: number;
} | {
    type: "archive-task";
    id: string;
    revision: number;
} | {
    type: "comment";
    taskId: string;
    content: string;
} | {
    type: "attachment";
    projectId: string;
    taskId?: string;
    filename: string;
    title: string;
    content: string;
    synthetic: boolean;
} | {
    type: "remove-attachment";
    projectId: string;
    taskId?: string;
    attachmentId: string;
} | {
    type: "routine";
    input: RoutineInput;
    id?: string;
    revision?: number;
} | {
    type: "generate";
    id: string;
    revision: number;
};
