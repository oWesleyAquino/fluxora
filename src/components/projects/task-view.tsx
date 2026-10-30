"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import { clinic } from "@/lib/clinic/fixtures";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { MessageSquare, Paperclip, GripVertical } from "lucide-react";
import { useUnsavedChanges } from "@/components/finance/shared";
import { Button } from "@/components/ui/button";
import { StatusSelect, stageTones, PriorityBadge, DeadlineIndicator } from "@/components/ui/status";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

import { timestampDate } from "@/lib/clinic/selectors";
import { actorId, actorSector, canViewProject, canEditTask, taskIsMine } from "@/lib/projects/permissions";
import { stages, priorities, type Task, type Project, type Stage, type TaskInput } from "@/lib/projects/types";
import { Completion, ErrorNotice, Field, useProjects } from "./shared";
import { TaskDrawer } from "./task-drawer";
import styles from "./projects.module.css";
export const projectProgress = (tasks: Task[]) => ({ done: tasks.filter(t => t.stage === "done" && !t.archived).length, total: tasks.filter(t => !t.archived).length });
export const overdue = (task: Task) => !task.archived && task.stage !== "done" && task.dueDate < clinic.referenceDate;
export function TaskView({ project, base, mine = false }: {
    project?: Project;
    base: string;
    mine?: boolean;
}) {
const { clinic, collaboratorName, collaborators , admin } = useClinicCatalog();

    const { work, actor, run, error, storageError } = useProjects();
    const params = useSearchParams();
    const [selected, setSelected] = useState<string | null>(params.get("tarefa"));
    const [creating, setCreating] = useState(false);
    const [createProject, setCreateProject] = useState(project?.id ?? "");
    const [mode, setMode] = useState<"board" | "list">("list");
    const [query, setQuery] = useState("");
    const [person, setPerson] = useState(params.get("responsavel") ?? "");
    const [priority, setPriority] = useState("");const [unitFilter,setUnitFilter]=useState("");const [sectorFilter,setSectorFilter]=useState("");
    const [stage, setStage] = useState(params.get("situacao") ?? "");
    const [period, setPeriod] = useState(params.get("prazo") ?? "");
    const [sort, setSort] = useState("due");
    const [group, setGroup] = useState(mine ? "period" : "none");
    const [archived, setArchived] = useState(false);
    const [mobileStage, setMobileStage] = useState<Stage>("todo");
    const [drag, setDrag] = useState<string | null>(null);
    const [over, setOver] = useState<string | null>(null);
    const [quick, setQuick] = useState<Record<string, string>>({});
    useUnsavedChanges(Object.values(quick).some(value => Boolean(value.trim())));
    const projects = work.projects.filter(p => canViewProject(actor, p));
    const candidates = projects.filter(p => !["archived", "completed"].includes(p.status));
    const eligible = work.tasks.filter(t => projects.some(p => p.id === t.projectId) && (!project || t.projectId === project.id) && (!mine || taskIsMine(actor, t)) && t.archived === archived);
    const filtered = eligible.filter(t => (!unitFilter||(projects.find(p=>p.id===t.projectId)?.unitId??"unit-aurora")===unitFilter)&&(!sectorFilter||t.sector===sectorFilter)&& (!query || `${t.title} ${t.description}`.toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR"))) && (!person || t.assigneeId === person || person === "sector" && !t.assigneeId) && (!priority || t.priority === priority) && (!stage || t.stage === stage) && (!period || period === "late" && overdue(t) || period === "today" && t.dueDate === clinic.referenceDate && t.stage !== "done" || period === "soon" && t.dueDate > clinic.referenceDate && t.stage !== "done" || period === "pending" && t.stage !== "done")).sort((a, b) => sort === "title" ? a.title.localeCompare(b.title, "pt-BR") : sort === "updated" ? b.updatedAt.localeCompare(a.updatedAt) : sort === "order" ? a.order - b.order || a.id.localeCompare(b.id) : a.dueDate.localeCompare(b.dueDate) || a.order - b.order);
    const boardMode = Boolean(project && mode === "board");
    function move(task: Task, stage: Stage, beforeId?: string) {
        const restore = document.activeElement instanceof HTMLSelectElement;
        const saved = run({ type: "move", id: task.id, stage, beforeId, revision: task.revision }, "Tarefa movimentada. Kanban, lista e histórico atualizados.");
        if (saved && restore) {
            if (boardMode && window.matchMedia("(max-width: 700px)").matches) setMobileStage(stage);
            requestAnimationFrame(() => document.querySelector<HTMLSelectElement>(boardMode ? `[data-task-id="${CSS.escape(task.id)}"] select[aria-label^="Mover"]` : `[data-task-row="${CSS.escape(task.id)}"] select`)?.focus());
        }
        return saved;
    }
    function drop(id: string, stage: Stage, beforeId?: string) { const task = work.tasks.find(t => t.id === id); if (task && task.id !== beforeId)
        move(task, stage, beforeId); setDrag(null); setOver(null); }
    function stageControl(task: Task) { const p = projects.find(p => p.id === task.projectId)!; return <StatusSelect tone={task.archived ? "neutral" : stageTones[task.stage]} className={styles.stageSelect} aria-label={`Mover ${task.title}`} value={task.stage} disabled={!canEditTask(actor, p, task) || Boolean(storageError)} onChange={e => move(task, e.target.value as Stage)}>{p.columns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</StatusSelect>; }
    function taskCard(task: Task) { const p = projects.find(p => p.id === task.projectId)!; const editable = canEditTask(actor, p, task); const columnTasks = eligible.filter(t => t.projectId === p.id && t.stage === task.stage && t.id !== task.id).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id)); return <article key={task.id} className={styles.taskCard} data-task-id={task.id} data-dragging={drag === task.id} draggable={boardMode && editable} onDragStart={e => { if (!boardMode || !editable) {
        e.preventDefault();
        return;
    } e.dataTransfer.setData("text/fluxora-task", task.id); e.dataTransfer.effectAllowed = "move"; setDrag(task.id); }} onDragEnd={() => { setDrag(null); setOver(null); }} onDragOver={e => { if (boardMode && drag) {
        e.preventDefault();
        e.stopPropagation();
    } }} onDrop={e => { if (boardMode) {
        e.preventDefault();
        e.stopPropagation();
        drop(e.dataTransfer.getData("text/fluxora-task"), task.stage, task.id);
    } }}><div className={styles.heading}><PriorityBadge priority={task.priority}/>{boardMode && editable && <GripVertical size={16} aria-hidden="true"/>}</div><button type="button" className={styles.taskTitle} onClick={() => setSelected(task.id)}>{task.title}</button>{!project && <p className={styles.muted}>{p.name}</p>}<p className={styles.muted}>{collaboratorName(task.assigneeId)} · {task.sector}</p><div className={styles.cardMeta}><DeadlineIndicator date={task.dueDate} closed={task.archived || task.stage === "done"}/></div><Completion label="Checklist" items={task.checklist}/>{task.subtasks.length > 0 && <Completion label="Subtarefas" items={task.subtasks}/>}<div className={styles.cardMeta}><span><MessageSquare size={13} aria-hidden="true"/> {work.comments.filter(c => c.taskId === task.id).length} comentários</span><span><Paperclip size={13} aria-hidden="true"/> {task.attachments.length} anexos</span></div>{stageControl(task)}{boardMode && editable && <details><summary>Reorganizar na coluna</summary><Field label={`Posicionar ${task.title}`}><select aria-label={`Posicionar ${task.title}`} value="" onChange={e => { if (e.target.value)
        move(task, task.stage, e.target.value === "end" ? undefined : e.target.value); }}><option value="">Escolher posição</option>{columnTasks.map(t => <option key={t.id} value={t.id}>Antes de {t.title}</option>)}<option value="end">Final da coluna</option></select></Field></details>}</article>; }
    const grouping = (task: Task) => group === "stage" ? stages[task.stage] : group === "person" ? collaboratorName(task.assigneeId) : group === "project" ? projects.find(p => p.id === task.projectId)!.name : group === "unit" ? admin.units.find(u=>u.id===(projects.find(p=>p.id===task.projectId)?.unitId??"unit-aurora"))?.name??"Sem unidade" : group === "period" ? task.stage === "done" ? "Concluídas" : overdue(task) ? "Atrasadas" : task.dueDate === clinic.referenceDate ? "Atividades de hoje" : "Próximas atividades" : "Tarefas";
    const groups = [...new Set(filtered.map(grouping))];
    return <div className={styles.stack}><Card className={styles.panel}><div className={styles.heading}><div><h2>{mine ? "Seu trabalho administrativo" : project ? "Tarefas do projeto" : "Lista de tarefas"}</h2><p className={styles.muted}>{mine ? `${collaboratorName(actorId(actor))} · tarefas atribuídas, participação e responsabilidade do setor.` : "Atualizações são compartilhadas entre lista, Kanban e dashboards."}</p></div>{project && <div className={styles.actions}><Button variant={mode === "list" ? "primary" : "outline"} aria-pressed={mode === "list"} onClick={() => setMode("list")}>Lista</Button><Button variant={mode === "board" ? "primary" : "outline"} aria-pressed={mode === "board"} onClick={() => setMode("board")}>Kanban</Button></div>}</div><div className={styles.fields}><Field label="Buscar tarefa"><input value={query} onChange={e => setQuery(e.target.value)}/></Field><Field label="Filtrar responsável"><select aria-label="Filtrar responsável" value={person} onChange={e => setPerson(e.target.value)}><option value="">Todos</option><option value="sector">Responsabilidade do setor</option>{collaborators().map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field><Field label="Filtrar unidade das tarefas"><select aria-label="Filtrar unidade das tarefas" value={unitFilter} onChange={e=>setUnitFilter(e.target.value)}><option value="">Todas</option>{admin.units.map(u=><option value={u.id} key={u.id}>{u.name}</option>)}</select></Field><Field label="Filtrar setor das tarefas"><select aria-label="Filtrar setor das tarefas" value={sectorFilter} onChange={e=>setSectorFilter(e.target.value)}><option value="">Todos</option>{admin.sectors.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</select></Field><Field label="Filtrar prioridade"><select aria-label="Filtrar prioridade" value={priority} onChange={e => setPriority(e.target.value)}><option value="">Todas</option>{Object.entries(priorities).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field><Field label="Filtrar situação"><select aria-label="Filtrar situação" value={stage} onChange={e => setStage(e.target.value)}><option value="">Todas</option>{Object.entries(stages).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field><Field label="Filtrar prazo"><select aria-label="Filtrar prazo" value={period} onChange={e => setPeriod(e.target.value)}>{[["", "Todos"], ["late", "Atrasadas"], ["today", "Hoje"], ["soon", "Próximas"], ["pending", "Pendentes"]].map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>{!boardMode && <><Field label="Ordenar tarefas"><select aria-label="Ordenar tarefas" value={sort} onChange={e => setSort(e.target.value)}><option value="due">Prazo mais próximo</option><option value="title">Título</option><option value="updated">Última atualização</option><option value="order">Ordem do Kanban</option></select></Field><Field label="Agrupar tarefas"><select aria-label="Agrupar tarefas" value={group} onChange={e => setGroup(e.target.value)}>{[["none", "Sem agrupamento"], ["stage", "Situação"], ["person", "Responsável"], ["project", "Projeto"], ["unit","Unidade"], ["period", "Período"]].map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field></>}</div><label className={styles.checkbox}><input type="checkbox" checked={archived} onChange={e => setArchived(e.target.checked)}/>Consultar tarefas arquivadas</label><div className={styles.actions}>{!project && <Field label="Projeto para nova tarefa"><select aria-label="Projeto para nova tarefa" value={createProject} onChange={e => setCreateProject(e.target.value)}><option value="">Selecione um projeto</option>{candidates.map(p => <option value={p.id} key={p.id}>{p.name}</option>)}</select></Field>}<Button disabled={!candidates.some(p => p.id === (project?.id ?? createProject)) || Boolean(storageError)} onClick={() => setCreating(true)}>Criar tarefa</Button></div><p role="status" className={styles.muted}>{filtered.length} tarefa(s) nesta visualização.</p><ErrorNotice error={error}/></Card>
 {boardMode && project ? <><p className={styles.dragHint}>Arraste um card sobre outro para inseri-lo antes dele, ou sobre a coluna para movê-lo ao final. Pelo teclado e toque, use os seletores de situação e posição.</p><div className={styles.mobileColumn}><Field label="Coluna do Kanban"><select aria-label="Coluna do Kanban" value={mobileStage} onChange={e => setMobileStage(e.target.value as Stage)}>{project.columns.map(c => <option value={c.id} key={c.id}>{c.name} ({filtered.filter(t => t.stage === c.id).length})</option>)}</select></Field></div><div className={styles.boardViewport} role="region" aria-label="Quadro Kanban" tabIndex={0}><div className={styles.board}>{project.columns.map(column => <section key={column.id} className={styles.column} data-column={column.id} data-selected={mobileStage === column.id} data-over={over === column.id} aria-label={`Coluna ${column.name}`} onDragOver={e => { if (drag) {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setOver(column.id);
    } }} onDragLeave={() => setOver(null)} onDrop={e => { e.preventDefault(); drop(e.dataTransfer.getData("text/fluxora-task"), column.id); }}><h3>{column.name}<Badge>{filtered.filter(t => t.stage === column.id).length}</Badge></h3>{filtered.filter(t => t.stage === column.id).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id)).map(taskCard)}{!filtered.some(t => t.stage === column.id) && <p className={styles.muted}>Nenhuma tarefa nesta coluna e nos filtros atuais.</p>}{!["completed", "archived"].includes(project.status) && !archived && <form onSubmit={e => { e.preventDefault(); const input: TaskInput = { projectId: project.id, title: quick[column.id] ?? "", description: "", assigneeId: actorId(actor), participants: [], sector: actorSector(actor) ?? project.sector, priority: "normal", stage: column.id, dueDate: project.dueDate < clinic.referenceDate ? project.dueDate : project.startDate > clinic.referenceDate ? project.startDate : clinic.referenceDate, checklist: [], subtasks: [] }; if (run({ type: "task", input }, "Tarefa criada na coluna selecionada."))
        setQuick({ ...quick, [column.id]: "" }); }}><Field label={`Nova tarefa em ${column.name}`}><input required minLength={3} maxLength={120} value={quick[column.id] ?? ""} onChange={e => setQuick({ ...quick, [column.id]: e.target.value })}/></Field><div className={styles.actions}><Button type="submit" variant="outline" disabled={Boolean(storageError)}>Adicionar tarefa</Button></div></form>}</section>)}</div></div></> : <>{groups.map(name => <Card className={styles.panel} key={name}><h2>{name}</h2><div className={styles.tableViewport} role="region" aria-label={`Tabela ${name}`} tabIndex={0}><table className={styles.table}><colgroup>{["20%", "12%", "12%", "8%", "14%", "14%", "10%", "10%"].map((width, i) => <col key={i} style={{ width }}/>)}</colgroup><thead><tr>{["Tarefa", "Projeto", "Responsável", "Prioridade", "Situação", "Prazo", "Progresso", "Atualização"].map(h => <th scope="col" key={h}>{h}</th>)}</tr></thead><tbody>{filtered.filter(t => grouping(t) === name).map(t => <tr key={t.id} data-task-row={t.id}><td><button className={styles.taskTitle} onClick={() => setSelected(t.id)}>{t.title}</button></td><td>{projects.find(p => p.id === t.projectId)?.name}</td><td>{collaboratorName(t.assigneeId)}<p className={styles.muted}>{t.sector}</p></td><td><PriorityBadge priority={t.priority}/></td><td>{stageControl(t)}</td><td><DeadlineIndicator date={t.dueDate} closed={t.archived || t.stage === "done"}/></td><td><Completion label="Checklist" items={t.checklist}/>{t.subtasks.length > 0 && <Completion label="Subtarefas" items={t.subtasks}/>}</td><td className={styles.muted}>{timestampDate(t.updatedAt)}</td></tr>)}</tbody></table></div><div className={styles.mobileList}>{filtered.filter(t => grouping(t) === name).map(taskCard)}</div></Card>)}{!filtered.length && <Card className={styles.panel}><h2>Nenhuma tarefa encontrada</h2><p>Altere os filtros ou crie uma atividade em um projeto autorizado.</p></Card>}</>}
 {(selected || creating) && <TaskDrawer key={selected ?? `new-${project?.id ?? createProject}`} id={selected} projectId={creating ? (project?.id ?? createProject) : undefined} base={base} onClose={() => { setSelected(null); setCreating(false); }}/>}
 </div>;
}
