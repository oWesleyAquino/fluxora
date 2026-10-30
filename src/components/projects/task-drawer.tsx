"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import { useState } from "react";
import Link from "next/link";
import { Drawer } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { StatusSelect, stageTones, DeadlineIndicator } from "@/components/ui/status";
import { Badge } from "@/components/ui/badge";
import { useUnsavedChanges } from "@/components/finance/shared";

import { timestampDate } from "@/lib/clinic/selectors";
import { actorId, actorSector, canEditTask, canManageProject, canViewProject } from "@/lib/projects/permissions";
import { priorities, stages, type Task, type TaskInput, type Project, type CheckItem, type Subtask } from "@/lib/projects/types";
import { Attachments, ChecklistEditor, PeoplePicker } from "./editors";
import { Field, ErrorNotice, useProjects } from "./shared";
import styles from "./projects.module.css";
export function taskInput(task: Task): TaskInput { return { projectId: task.projectId, title: task.title, description: task.description, assigneeId: task.assigneeId, participants: task.participants, sector: task.sector, priority: task.priority, stage: task.stage, dueDate: task.dueDate, checklist: task.checklist, subtasks: task.subtasks }; }
export function TaskDrawer({ id, projectId, base, onClose }: {
    id: string | null;
    projectId?: string;
    base: string;
    onClose: () => void;
}) {
    const { work, actor } = useProjects();
    const [dirty, setDirty] = useState(false);
    const task = work.tasks.find(t => t.id === id);
    const project = work.projects.find(p => p.id === (task?.projectId ?? projectId));
    const permitted = project && canViewProject(actor, project) && (!id || task);
    function close() { if (!dirty || window.confirm("Há alterações não salvas. Fechar e descartar a edição?")) {
        setDirty(false);
        onClose();
    } }
    return <Drawer open={Boolean(id || projectId)} onClose={close} title={id ? "Detalhes da tarefa" : "Criar tarefa"} description="Atividade administrativa interna. Não representa atendimento clínico nem plano de cuidado.">{permitted ? <TaskContent key={`${task?.id ?? "new"}:${task?.revision ?? 0}`} task={task} project={project} base={base} onDirty={setDirty} onSaved={() => { setDirty(false); if (!id)
        onClose(); }}/> : <p>Tarefa indisponível neste perfil. Consulte um projeto compartilhado com você.</p>}</Drawer>;
}
function TaskContent({ task, project, base, onDirty, onSaved }: {
    task?: Task;
    project: Project;
    base: string;
    onDirty: (dirty: boolean) => void;
    onSaved: () => void;
}) {
const { clinic, collaborators, sectors, collaboratorName , sectorName } = useClinicCatalog();

    const { work, actor, run, error, storageError } = useProjects();
    const initial = task ? taskInput(task) : { projectId: project.id, title: "", description: "", assigneeId: actorId(actor), participants: [], sector: actorSector(actor) ?? project.sector, priority: "normal" as const, stage: "todo" as const, dueDate: project.dueDate < clinic.referenceDate ? project.dueDate : project.startDate > clinic.referenceDate ? project.startDate : clinic.referenceDate, checklist: [], subtasks: [] };
    const [input, setInput] = useState<TaskInput>(initial);
    const [comment, setComment] = useState("");
    const [preview, setPreview] = useState(false);
    const [archive, setArchive] = useState(false);
    const [attachmentDirty, setAttachmentDirty] = useState(false);
    const manage = canManageProject(actor, project), editable = task ? canEditTask(actor, project, task) : !["completed", "archived"].includes(project.status);
    const dirty = JSON.stringify(input) !== JSON.stringify(initial);
    useUnsavedChanges(dirty || Boolean(comment));
    function update<K extends keyof TaskInput>(key: K, value: TaskInput[K]) { const next = { ...input, [key]: value }; setInput(next); onDirty(JSON.stringify(next) !== JSON.stringify(initial) || Boolean(comment) || attachmentDirty); }
    const events = work.events.filter(e => e.taskId === task?.id);
    return <div className={styles.stack}><div><p className={styles.muted}>{task?.id ?? "Nova tarefa"} · <Link href={`${base}/${project.id}`}>{project.name}</Link></p>{task?.archived && <Badge>Arquivada · somente consulta</Badge>}<p className={styles.muted}>{task ? `Atualizada em ${timestampDate(task.updatedAt)}` : "Preencha os dados administrativos."}</p></div><form className={styles.stack} onSubmit={e => { e.preventDefault(); if (run({ type: "task", input, id: task?.id, revision: task?.revision }, task ? "Tarefa atualizada no Kanban e na lista." : "Tarefa criada na base compartilhada.")) {
        onDirty(false);
        onSaved();
    } }}><Field label="Título da tarefa"><input required minLength={3} maxLength={120} disabled={!editable || attachmentDirty} value={input.title} onChange={e => update("title", e.target.value)}/></Field><div><div className={styles.heading}><span className={styles.muted}>Descrição · texto com parágrafos, sem HTML executável</span><Button type="button" variant="ghost" onClick={() => setPreview(!preview)}>{preview ? "Editar descrição" : "Pré-visualizar descrição"}</Button></div>{preview ? <div className={styles.text}>{input.description || "Sem descrição."}</div> : <Field label="Descrição da tarefa"><textarea rows={5} maxLength={5000} disabled={!editable || attachmentDirty} value={input.description} onChange={e => update("description", e.target.value)}/></Field>}</div><div className={styles.fields}><Field label="Responsável pela tarefa"><select aria-label="Responsável pela tarefa" disabled={!editable || !manage || attachmentDirty} value={input.assigneeId ?? ""} onChange={e => update("assigneeId", e.target.value || null)}><option value="">Setor responsável</option>{collaborators().map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field><Field label="Setor da tarefa"><select disabled={!editable || !manage || attachmentDirty} value={input.sector} onChange={e => update("sector", e.target.value as TaskInput["sector"])}>{sectors.map(s => <option key={s} value={s}>{sectorName(s)}</option>)}</select></Field><Field label="Prioridade da tarefa"><select aria-label="Prioridade da tarefa" disabled={!editable || attachmentDirty} value={input.priority} onChange={e => update("priority", e.target.value as TaskInput["priority"])}>{Object.entries(priorities).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field><Field label="Situação da tarefa"><StatusSelect tone={stageTones[input.stage]} aria-label="Situação da tarefa" disabled={!editable || attachmentDirty} value={input.stage} onChange={e => update("stage", e.target.value as TaskInput["stage"])}>{project.columns.map(c => <option key={c.id} value={c.id}>{c.name} · {stages[c.id]}</option>)}</StatusSelect></Field><DeadlineIndicator date={input.dueDate} closed={Boolean(task?.archived) || input.stage === "done"}/><Field label="Prazo da tarefa"><input type="date" required min={project.startDate} max={project.dueDate} disabled={!editable || attachmentDirty} value={input.dueDate} onChange={e => update("dueDate", e.target.value)}/></Field></div><PeoplePicker label="Participantes da tarefa" value={input.participants} onChange={v => update("participants", v)} disabled={!editable || !manage || attachmentDirty}/><ChecklistEditor label="Checklist" items={input.checklist} onChange={v => update("checklist", v as CheckItem[])} disabled={!editable || attachmentDirty}/><ChecklistEditor label="Subtarefas" items={input.subtasks} onChange={v => update("subtasks", v as Subtask[])} disabled={!editable || attachmentDirty} subtasks/>{Boolean(comment) && <p className={styles.note}>Envie ou apague o comentário antes de salvar a edição da tarefa.</p>}{attachmentDirty && <p className={styles.note}>Envie ou descarte o anexo pendente antes de editar a tarefa.</p>}{(dirty || attachmentDirty) && <p role="status" className={styles.note}>Alterações ainda não salvas.</p>}<ErrorNotice error={error}/>{editable && <div className={styles.actions}><Button type="submit" disabled={Boolean(storageError) || Boolean(task && !dirty) || Boolean(comment) || attachmentDirty}>Salvar tarefa</Button>{dirty && task && <Button type="button" variant="outline" onClick={() => { if (window.confirm("Descartar as alterações ainda não salvas?")) {
        setInput(initial);
        onDirty(Boolean(comment));
    } }}>Descartar edição</Button>}</div>}</form>
 {task && <><section><h3>Comentários internos</h3><ul className={styles.list}>{work.comments.filter(c => c.taskId === task.id).map(c => <li className={styles.item} key={c.id}><strong>{collaboratorName(c.authorId)}</strong><p className={styles.muted}>{timestampDate(c.at)}</p><div className={styles.text}>{c.content}</div></li>)}</ul>{!work.comments.some(c => c.taskId === task.id) && <p className={styles.muted}>Nenhum comentário.</p>}{!task.archived && !["completed", "archived"].includes(project.status) && <form onSubmit={e => { e.preventDefault(); if (run({ type: "comment", taskId: task.id, content: comment }, "Comentário registrado nesta demonstração.")) {
        setComment("");
        onDirty(dirty);
    } }}><Field label="Novo comentário"><textarea required minLength={2} maxLength={2000} value={comment} disabled={attachmentDirty} onChange={e => { setComment(e.target.value); onDirty(dirty || Boolean(e.target.value) || attachmentDirty); }}/></Field><div className={styles.actions}><Button type="submit" disabled={Boolean(storageError)}>Adicionar comentário</Button></div></form>}</section><Attachments projectId={project.id} taskId={task.id} items={task.attachments} editable={editable} blocked={dirty || Boolean(comment)} onDirtyChange={value => { setAttachmentDirty(value); onDirty(dirty || Boolean(comment) || value); }}/><section><h3>Histórico da tarefa</h3><ol className="activity-list">{events.map(e => <li key={e.id}><strong>{e.message}</strong><span>{collaboratorName(e.authorId)} · {timestampDate(e.at)}</span></li>)}</ol>{!events.length && <p className={styles.muted}>Sem alterações desde a base inicial.</p>}</section>{manage && editable && <section><h3>Arquivar tarefa</h3><p className={styles.muted}>Arquivar retira a tarefa das visões de execução e preserva comentários e histórico. Para novo trabalho, crie outra tarefa.</p>{archive ? <div className={styles.actions}><Button type="button" disabled={Boolean(storageError) || dirty || Boolean(comment) || attachmentDirty} onClick={() => { if (run({ type: "archive-task", id: task.id, revision: task.revision }, "Tarefa arquivada; histórico preservado.")) {
        onDirty(false);
        onSaved();
    } }}>Confirmar arquivamento</Button><Button type="button" variant="outline" onClick={() => setArchive(false)}>Manter tarefa</Button></div> : <Button type="button" variant="ghost" disabled={dirty || Boolean(comment) || attachmentDirty} onClick={() => setArchive(true)}>Arquivar tarefa</Button>}</section>}</>}
 </div>;
}
