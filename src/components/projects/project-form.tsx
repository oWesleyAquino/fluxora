"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { StatusSelect, projectTones } from "@/components/ui/status";
import { Button } from "@/components/ui/button";
import { useUnsavedChanges } from "@/components/finance/shared";

import { actorId, canManageProject, isProjectAdmin } from "@/lib/projects/permissions";
import { projectStatuses, priorities, stages, type Project, type ProjectInput, type CheckItem } from "@/lib/projects/types";
import { projectSchema } from "@/lib/projects/validation";
import { ChecklistEditor, PeoplePicker } from "./editors";
import { ErrorNotice, Field, useProjects } from "./shared";
import styles from "./projects.module.css";
export function ProjectForm({ project, base }: {
    project?: Project;
    base: string;
}) {
const { clinic, sectors, collaborators , sectorName, admin } = useClinicCatalog();

    const { actor, run, error, storageError, data } = useProjects();
    const router = useRouter();
    const initial: ProjectInput = project ? projectSchema.parse(project) : { name: "", description: "", category: "Processos", unit: admin.units[0]?.name??"Sem unidade", unitId:admin.units[0]?.id, sector: "Administração", managerId: actorId(actor) ?? "pro-camila", participants: [], sharedSectors: [], startDate: clinic.referenceDate, dueDate: "2026-11-30", status: "planned", priority: "normal", columns: Object.entries(stages).map(([id, name]) => ({ id: id as keyof typeof stages, name })), milestones: [] };
    const [input, setInput] = useState(initial);
    const [saved, setSaved] = useState(false);
    const dirty = JSON.stringify(initial) !== JSON.stringify(input);
    useUnsavedChanges(dirty && !saved);
    const permitted = project ? canManageProject(actor, project) : isProjectAdmin(actor);
    function update<K extends keyof ProjectInput>(key: K, value: ProjectInput[K]) { setInput({ ...input, [key]: value }); }
    if (!permitted)
        return <Card className={styles.panel}><h1>Gestão de projeto indisponível</h1><p>Somente a administração ou o gestor autorizado pode editar este projeto.</p><Link className={styles.link} href={base}>Voltar aos projetos</Link></Card>;
    return <div className={styles.stack}><div className="page-heading"><div><h1>{project ? "Editar projeto" : "Criar projeto"}</h1><p>Organize atividades administrativas, sem registros clínicos ou planos de cuidado.</p></div><Link className={styles.link} href={project ? `${base}/${project.id}` : base}>Voltar</Link></div><Card className={styles.panel}><form className={styles.stack} onSubmit={e => { e.preventDefault(); if (input.status === "archived" && project?.status !== "archived" && !window.confirm("Arquivar o projeto? As tarefas ficarão disponíveis somente para consulta e rotinas não poderão gerar novas ocorrências."))
        return; const id = project?.id ?? `project-${data.nextId}`; if (run({ type: "project", input, id: project?.id, revision: project?.revision }, "Projeto salvo na base compartilhada.")) {
        setSaved(true);
        router.push(`${base}/${id}`);
    } }}><Field label="Nome do projeto"><input required minLength={3} maxLength={120} value={input.name} onChange={e => update("name", e.target.value)}/></Field><Field label="Descrição do projeto"><textarea maxLength={5000} rows={5} value={input.description} onChange={e => update("description", e.target.value)}/></Field><div className={styles.fields}><Field label="Categoria"><input required minLength={3} maxLength={120} value={input.category} onChange={e => update("category", e.target.value)}/></Field><Field label="Contexto da unidade"><input required minLength={3} maxLength={120} value={input.unit} onChange={e => update("unit", e.target.value)}/></Field><Field label="Unidade vinculada"><select aria-label="Unidade vinculada ao projeto" value={input.unitId??""} onChange={e=>update("unitId",e.target.value||undefined)}><option value="">Sem unidade vinculada</option>{admin.units.filter(u=>u.active||u.id===input.unitId).map(u=><option value={u.id} key={u.id}>{u.name}</option>)}</select></Field><Field label="Setor responsável"><select aria-label="Setor responsável" value={input.sector} onChange={e => update("sector", e.target.value as ProjectInput["sector"])}>{sectors.map(s => <option key={s} value={s}>{sectorName(s)}</option>)}</select></Field><Field label="Gestor do projeto"><select aria-label="Gestor do projeto" disabled={!isProjectAdmin(actor)} value={input.managerId} onChange={e => update("managerId", e.target.value)}>{collaborators().map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field><Field label="Data de início"><input type="date" required min="2026-01-01" max="2028-12-31" value={input.startDate} onChange={e => update("startDate", e.target.value)}/></Field><Field label="Prazo do projeto"><input type="date" required min={input.startDate} max="2028-12-31" value={input.dueDate} onChange={e => update("dueDate", e.target.value)}/></Field><Field label="Situação do projeto"><StatusSelect tone={projectTones[input.status]} aria-label="Situação do projeto" value={input.status} onChange={e => update("status", e.target.value as ProjectInput["status"])}>{Object.entries(projectStatuses).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</StatusSelect></Field><Field label="Prioridade do projeto"><select aria-label="Prioridade do projeto" value={input.priority} onChange={e => update("priority", e.target.value as ProjectInput["priority"])}>{Object.entries(priorities).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></Field></div><div className={styles.grid}><PeoplePicker label="Participantes do projeto" value={input.participants} onChange={v => update("participants", v)}/><fieldset className={styles.people}><legend>Compartilhar com setores</legend>{sectors.map(s => <label key={s} className={styles.checkbox}><input type="checkbox" checked={input.sharedSectors.includes(s)} onChange={e => update("sharedSectors", e.target.checked ? [...input.sharedSectors, s] : input.sharedSectors.filter(v => v !== s))}/>{s}</label>)}</fieldset></div><section><h2>Etapas do Kanban</h2><p className={styles.muted}>Personalize os nomes e a ordem. As cinco situações administrativas são preservadas para manter consistência entre quadros e indicadores.</p><ol className={styles.list}>{input.columns.map((column, i) => <li key={column.id} className={styles.item}><Field label={`Nome da etapa ${stages[column.id]}`}><input required minLength={2} maxLength={40} value={column.name} onChange={e => update("columns", input.columns.map(c => c.id === column.id ? { ...c, name: e.target.value } : c))}/></Field><div className={styles.actions}><Button type="button" variant="ghost" disabled={i === 0} aria-label={`Subir etapa ${column.name}`} onClick={() => { const next = [...input.columns]; [next[i - 1], next[i]] = [next[i], next[i - 1]]; update("columns", next); }}>↑ Subir</Button><Button type="button" variant="ghost" disabled={i === input.columns.length - 1} aria-label={`Descer etapa ${column.name}`} onClick={() => { const next = [...input.columns]; [next[i + 1], next[i]] = [next[i], next[i + 1]]; update("columns", next); }}>↓ Descer</Button></div></li>)}</ol></section><ChecklistEditor label="Marcos do projeto" items={input.milestones} onChange={v => update("milestones", v as CheckItem[])}/>{dirty && !saved && <p className={styles.note} role="status">Alterações ainda não salvas.</p>}<ErrorNotice error={error}/><Button type="submit" disabled={Boolean(storageError) || Boolean(project && !dirty)}>Salvar projeto</Button></form></Card></div>;
}
