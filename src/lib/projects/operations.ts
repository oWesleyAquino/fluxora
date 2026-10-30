import { allowed } from "../admin/permissions";
import type { ClinicData, MutationResult } from "../clinic/types";
import { clinic } from "../clinic/fixtures";
import { canViewProject, canManageProject, canEditTask, actorId, actorSector, isProjectAdmin, canParticipate, collaboratorName } from "./permissions";
import { projectSchema, taskSchema, routineSchema } from "./validation";
import { stages, priorities, projectStatuses } from "./types";
import type { ProjectActor, ProjectCommand, ProjectData, Task, ProjectEvent, Routine } from "./types";
export function nextRoutineDate(routine: Routine) { const d = new Date(`${routine.nextDate}T12:00:00Z`); if (routine.frequency === "monthly") {
    const year = d.getUTCFullYear(), month = d.getUTCMonth() + 1;
    const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return new Date(Date.UTC(year, month, Math.min(Number(routine.startDate.slice(8)), last), 12)).toISOString().slice(0, 10);
} d.setUTCDate(d.getUTCDate() + (routine.frequency === "weekly" ? 7 : 1)); return d.toISOString().slice(0, 10); }
export function mutateProjects(data: ClinicData, actor: ProjectActor, command: ProjectCommand): MutationResult {
    actor = {...actor,admin:data.admin};
    const reject = (error: string): MutationResult => ({ ok: false, error });
    const authorId = actorId(actor);
    if (!authorId)
        return reject("Acesso a projetos indisponível. Escolha um perfil de colaborador em /demo.");
    if (data.nextId >= 999990 || data.work.events.length > 9980)
        return reject("Limite da demonstração atingido. Restaure os dados iniciais.");
    if(!allowed(data.admin,actor,command.type==="project"||command.type==="routine"?"projects.manage":"projects.edit"))return reject("Ação desabilitada nas permissões demonstrativas.");
    const work: ProjectData = structuredClone(data.work), at = new Date().toISOString(), messages: {
        projectId: string;
        taskId: string | null;
        message: string;
    }[] = [];
    const event = (projectId: string, taskId: string | null, message: string) => messages.push({ projectId, taskId, message: message.slice(0, 500) });
    const finish = (): MutationResult => ({ ok: true, data: { ...data, nextId: data.nextId + 1, work: { ...work, events: [...messages.map((e, i): ProjectEvent => ({ ...e, id: `project-event-${data.nextId}-${i}`, authorId, at })), ...work.events] } } });
    const stale = "Este registro foi alterado desde a abertura. Feche e abra novamente para revisar a versão atual; suas alterações não foram salvas.";
    if (command.type === "project") {
        const parsed = projectSchema.safeParse(command.input);
        if (!parsed.success)
            return reject(parsed.error.issues[0].message);
        const input = parsed.data;
        const previous = work.projects.find(p => p.id === command.id);
        if (command.id && !previous)
            return reject("Projeto indisponível.");
        if (previous ? !canManageProject(actor, previous) : !isProjectAdmin(actor))
            return reject("Somente a gestão autorizada pode criar ou editar este projeto.");
        if (previous && previous.revision !== command.revision)
            return reject(stale);
        if (!previous && work.projects.length >= 100)
            return reject("Limite de projetos atingido.");
        const tasks = work.tasks.filter(t => t.projectId === previous?.id && !t.archived);
        if (tasks.some(t => t.dueDate < input.startDate || t.dueDate > input.dueDate))
            return reject("O período precisa abranger os prazos das tarefas existentes.");
        if (tasks.some(t => [t.assigneeId, ...t.participants, ...t.subtasks.map(s => s.assigneeId)].some(id => id && !canParticipate(input, id, data.admin))))
            return reject("Preserve o compartilhamento dos respons?veis das tarefas ou reatribua as atividades antes de remover participantes e setores.");
        if (input.status === "completed" && tasks.some(t => t.stage !== "done"))
            return reject("Conclua ou arquive as tarefas pendentes antes de concluir o projeto.");
        if (previous && !isProjectAdmin(actor) && input.managerId !== previous.managerId)
            return reject("Somente a administradora pode transferir a gestão do projeto.");
        const id = previous?.id ?? `project-${data.nextId}`;
        const record = { ...input, id, revision: (previous?.revision ?? 0) + 1, createdAt: previous?.createdAt ?? at, updatedAt: at, attachments: previous?.attachments ?? [] };
        work.projects = previous ? work.projects.map(p => p.id === id ? record : p) : [...work.projects, record];
        event(id, null, previous ? `Projeto atualizado: ${input.name}. Situação: ${projectStatuses[input.status]}. Equipe, etapas e marcos revisados.` : `Projeto criado: ${input.name}.`);
        return finish();
    }
    if (command.type === "task") {
        const parsed = taskSchema.safeParse(command.input);
        if (!parsed.success)
            return reject(parsed.error.issues[0].message);
        const input = parsed.data;
        const project = work.projects.find(p => p.id === input.projectId);
        if (!project || !canViewProject(actor, project) || ["archived", "completed"].includes(project.status))
            return reject("Projeto indisponível para alterações.");
        const previous = work.tasks.find(t => t.id === command.id);
        if (command.id && (!previous || previous.projectId !== project.id))
            return reject("Tarefa indisponível neste projeto.");
        if (previous && !canEditTask(actor, project, previous))
            return reject("Você pode atualizar somente tarefas próprias ou autorizadas.");
        if (previous && previous.revision !== command.revision)
            return reject(stale);
        if (!previous && work.tasks.length >= 2000)
            return reject("Limite de tarefas atingido.");
        if (input.dueDate < project.startDate || input.dueDate > project.dueDate)
            return reject("O prazo da tarefa deve estar dentro do período do projeto.");
        if (!canManageProject(actor, project)) {
            if (previous && (input.assigneeId !== previous.assigneeId || JSON.stringify(input.participants) !== JSON.stringify(previous.participants) || input.sector !== previous.sector))
                return reject("Somente a gestão do projeto pode alterar responsáveis, participantes ou setor.");
            if (!previous && (input.assigneeId !== authorId || input.sector !== actorSector(actor) || input.participants.length))
                return reject("Crie tarefas em seu setor e atribua a si; a gestão poderá distribuir outras responsabilidades.");
        }
        if ([input.assigneeId, ...input.participants, ...input.subtasks.map(s => s.assigneeId)].some(id => id && !canParticipate(project, id, data.admin)))
            return reject("Compartilhe o projeto com o respons?vel e os participantes antes de atribuir a tarefa.");
        if ([input.assigneeId,...input.participants,...input.subtasks.map(s=>s.assigneeId)].some(id=>id&&!data.admin.staff.some(s=>s.id===id&&s.active))) return reject("Selecione colaboradores ativos para a atribuição.");
        const id = previous?.id ?? `task-${data.nextId}`;
        const task: Task = { ...input, id, revision: (previous?.revision ?? 0) + 1, order: previous?.order ?? Math.max(-1, ...work.tasks.filter(t => t.projectId === project.id && t.stage === input.stage).map(t => t.order)) + 1, createdAt: previous?.createdAt ?? at, updatedAt: at, archived: false, routineId: previous?.routineId ?? null, occurrenceDate: previous?.occurrenceDate ?? null, attachments: previous?.attachments ?? [] };
        if (!previous)
            event(project.id, id, `Tarefa criada: ${task.title}.`);
        else {
            const labels = { title: "Título", description: "Descrição", assigneeId: "Responsável", participants: "Participantes", sector: "Setor", priority: "Prioridade", dueDate: "Prazo", stage: "Situação", checklist: "Checklist", subtasks: "Subtarefas" };
            for (const key of Object.keys(labels) as (keyof typeof labels)[])
                if (JSON.stringify(previous[key]) !== JSON.stringify(task[key])) {
                    const message = key === "stage" ? `Situação alterada: ${stages[previous.stage]} → ${stages[task.stage]}.` : key === "assigneeId" ? `Responsável alterado: ${collaboratorName(previous.assigneeId)} → ${collaboratorName(task.assigneeId)}.` : key === "priority" ? `Prioridade alterada: ${priorities[previous.priority]} → ${priorities[task.priority]}.` : key === "dueDate" ? `Prazo atualizado: ${previous.dueDate} → ${task.dueDate}.` : key === "checklist" || key === "subtasks" ? `${labels[key]} atualizado(a). ${task[key].filter(item => item.done).length}/${task[key].length} item(ns) concluído(s).` : `${labels[key]} atualizado(a).`;
                    event(project.id, id, message);
                }
            if (!messages.length)
                return reject("Não há alterações para salvar.");
        }
        work.tasks = previous ? work.tasks.map(t => t.id === id ? task : t) : [...work.tasks, task];
        return finish();
    }
    if (command.type === "routine") {
        const parsed = routineSchema.safeParse(command.input);
        if (!parsed.success)
            return reject(parsed.error.issues[0].message);
        const input = parsed.data;
        const project = work.projects.find(p => p.id === input.projectId), previous = work.routines.find(r => r.id === command.id);
        if (!project || !canManageProject(actor, project) || ["completed", "archived"].includes(project.status))
            return reject("A gestão do projeto configura suas rotinas.");
        if (command.id && (!previous || previous.projectId !== project.id))
            return reject("Rotina indisponível.");
        if (previous && command.revision !== previous.revision)
            return reject(stale);
        if (!previous && work.routines.length >= 200)
            return reject("Limite de rotinas atingido.");
        if (previous && work.tasks.some(t => t.routineId === previous.id && t.occurrenceDate! >= input.nextDate))
            return reject("A próxima execução deve ser posterior às ocorrências já geradas.");
        if (input.assigneeId && !canParticipate(project, input.assigneeId, data.admin))
            return reject("Compartilhe o projeto com o respons?vel antes de atribuir a rotina.");
        const routine = { ...input, id: previous?.id ?? `routine-${data.nextId}`, revision: (previous?.revision ?? 0) + 1 };
        work.routines = previous ? work.routines.map(r => r.id === routine.id ? routine : r) : [...work.routines, routine];
        event(project.id, null, `Rotina ${previous ? "atualizada" : "criada"}: ${routine.name}.`);
        return finish();
    }
    if (command.type === "generate") {
        const routine = work.routines.find(r => r.id === command.id), project = work.projects.find(p => p.id === routine?.projectId);
        if (!routine || !project || !canViewProject(actor, project) || !routine.active || project.status !== "active" || !(canManageProject(actor, project) || routine.assigneeId === authorId || !routine.assigneeId && routine.sector === actorSector(actor)))
            return reject("Rotina indisponível para execução neste perfil ou projeto.");
        if (command.revision !== routine.revision)
            return reject(stale);
        if (routine.nextDate > clinic.referenceDate)
            return reject("A próxima execução ainda não chegou na referência do cenário.");
        if (routine.nextDate < project.startDate || routine.nextDate > project.dueDate)
            return reject("A ocorrência está fora do período do projeto. Revise a rotina e o projeto.");
        if (work.tasks.some(t => t.routineId === routine.id && t.occurrenceDate === routine.nextDate))
            return reject("Esta ocorrência já foi gerada.");
        if (work.tasks.length >= 2000)
            return reject("Limite de tarefas atingido.");
        const id = `task-${data.nextId}`;
        work.tasks.push({ id, projectId: project.id, title: routine.name, description: `Ocorrência administrativa de ${routine.nextDate}. Gerada manualmente pela rotina ${routine.id}, sem automação externa.`, assigneeId: routine.assigneeId, participants: [], sector: routine.sector, priority: "normal", stage: "todo", dueDate: routine.nextDate, checklist: [], subtasks: [], revision: 1, order: Math.max(-1, ...work.tasks.filter(t => t.projectId === project.id && t.stage === "todo").map(t => t.order)) + 1, createdAt: at, updatedAt: at, archived: false, routineId: routine.id, occurrenceDate: routine.nextDate, attachments: [] });
        routine.nextDate = nextRoutineDate(routine);
        routine.revision++;
        event(project.id, id, `Tarefa recorrente gerada: ${routine.name}. Uma ocorrência por data.`);
        return finish();
    }
    const taskId = command.type === "comment" ? command.taskId : command.type === "attachment" || command.type === "remove-attachment" ? command.taskId : command.id;
    const task = work.tasks.find(t => t.id === taskId), project = work.projects.find(p => p.id === (command.type === "attachment" || command.type === "remove-attachment" ? command.projectId : task?.projectId));
    if (!project || !canViewProject(actor, project) || taskId && (!task || task.projectId !== project.id))
        return reject("Registro indisponível neste perfil.");
    if (command.type === "comment") {
        if (!task || task.archived || ["archived", "completed"].includes(project.status))
            return reject("Tarefa encerrada para comentários.");
        const content = command.content.trim();
        if (content.length < 2 || content.length > 2000 || work.comments.length >= 5000)
            return reject("Use comentário de 2 a 2.000 caracteres; limite da sessão: 5.000 comentários.");
        work.comments.push({ id: `comment-${data.nextId}`, taskId: task.id, authorId, at, content });
        event(project.id, task.id, "Comentário adicionado.");
        return finish();
    }
    if (command.type === "attachment" || command.type === "remove-attachment") {
        const target = task ?? project;
        if (task ? !canEditTask(actor, project, task) : !canManageProject(actor, project) || ["archived", "completed"].includes(project.status))
            return reject("Sem permissão para alterar anexos neste registro.");
        if (command.type === "attachment") {
            if (!command.synthetic || command.title.trim().length < 3 || command.title.length > 120 || !command.filename.toLowerCase().endsWith(".txt") || command.filename.length > 120 || command.content.trim().length < 10 || command.content.length > 10000 || command.content.includes("\u0000"))
                return reject("Confirme conteúdo sintético e use arquivo .txt de 10 a 10.000 caracteres, com título válido.");
            if (target.attachments.length >= 20)
                return reject("Limite de 20 anexos por registro.");
            if (target.attachments.some(a => a.filename === command.filename && a.content === command.content.trim()))
                return reject("Este arquivo já está anexado.");
            target.attachments.push({ id: `adminfile-${data.nextId}`, title: command.title.trim(), filename: command.filename, content: command.content.trim(), authorId, at });
            event(project.id, task?.id ?? null, "Anexo administrativo sintético adicionado.");
        }
        else {
            if (!target.attachments.some(a => a.id === command.attachmentId))
                return reject("Anexo indisponível.");
            target.attachments = target.attachments.filter(a => a.id !== command.attachmentId);
            event(project.id, task?.id ?? null, "Anexo administrativo removido mediante confirmação.");
        }
        target.revision++;
        target.updatedAt = at;
        return finish();
    }
    if (!task || !canEditTask(actor, project, task))
        return reject("Você pode alterar somente tarefas próprias ou autorizadas.");
    if (command.revision !== task.revision)
        return reject(stale);
    if (command.type === "archive-task") {
        if (!canManageProject(actor, project))
            return reject("Somente a gestão do projeto pode arquivar tarefas.");
        task.archived = true;
        task.revision++;
        task.updatedAt = at;
        event(project.id, task.id, "Tarefa arquivada mediante confirmação. Histórico preservado.");
        return finish();
    }
    if (command.type === "move") {
        if (!Object.hasOwn(stages, command.stage))
            return reject("Etapa inválida.");
        const before = work.tasks.find(t => t.id === command.beforeId);
        if (command.beforeId && (!before || before.archived || before.projectId !== task.projectId || before.stage !== command.stage || before.id === task.id))
            return reject("Posição de destino indisponível.");
        const previous = task.stage;
        const column = work.tasks.filter(t => t.id !== task.id && !t.archived && t.projectId === task.projectId && t.stage === command.stage).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
        const index = before ? column.findIndex(t => t.id === before.id) : column.length;
        column.splice(index, 0, task);
        column.forEach((t, i) => { if (t.id !== task.id && t.order !== i) {
            t.revision++;
            t.updatedAt = at;
        } t.order = i; });
        task.stage = command.stage;
        task.revision++;
        task.updatedAt = at;
        event(project.id, task.id, previous === task.stage ? "Ordem da tarefa alterada na coluna." : `Situação alterada: ${stages[previous]} → ${stages[task.stage]}.`);
        return finish();
    }
    return reject("Operação indisponível.");
}
