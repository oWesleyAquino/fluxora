"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import Link from "next/link";
import { Card } from "@/components/ui/card";

import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TaskStatusBadge, DeadlineIndicator, PriorityBadge } from "@/components/ui/status";
import type { WorkspaceRole } from "@/lib/modules";
import { taskIsMine, canViewProject, isProjectAdmin } from "@/lib/projects/permissions";
import { projectBase, useProjects } from "./shared";
import { overdue } from "./task-view";
import styles from "./projects.module.css";
export function ProjectsSummary({ audience }: {
    audience: WorkspaceRole;
}) {
const { clinic, sectorName } = useClinicCatalog();
 const { work, actor, ready } = useProjects(); if (!ready || actor.role !== audience)
    return null; const projects = work.projects.filter(p => canViewProject(actor, p)); const tasks = work.tasks.filter(t => !t.archived && t.stage !== "done" && taskIsMine(actor, t) && projects.some(p => p.id === t.projectId)).sort((a, b) => a.dueDate.localeCompare(b.dueDate)); const base = projectBase(audience); return <Card className={`${styles.panel} ${styles.summary}`}><div className={styles.heading}><div><h2>Suas atividades administrativas</h2><p className={styles.muted}>{tasks.filter(t => t.dueDate === clinic.referenceDate).length} para hoje · {tasks.filter(overdue).length} atrasada(s) · {isProjectAdmin(actor) ? `${projects.filter(p => p.status === "active").length} projetos ativos` : `${projects.length} projetos compartilhados`}</p></div><Button asChild variant="outline" size="sm"><Link href={`${base}/minhas-tarefas`}>Abrir Minhas tarefas</Link></Button></div><ul className={styles.actionList}>{tasks.slice(0, 3).map(t => <li key={t.id}><Link className={styles.taskAction} href={`${base}/${t.projectId}?tarefa=${t.id}`}><span className={styles.actionTitle}><strong>{t.title}</strong><span>{work.projects.find(p => p.id === t.projectId)?.name} · {sectorName(t.sector)}</span></span><span className={styles.actionMeta}><TaskStatusBadge stage={t.stage}/><PriorityBadge priority={t.priority}/><DeadlineIndicator date={t.dueDate}/></span><ChevronRight size={18} aria-hidden="true"/></Link></li>)}</ul>{!tasks.length && <p className={styles.muted}>Nenhuma tarefa pendente atribuída a você.</p>}<Button asChild variant="ghost" size="sm"><Link href={base}>Acompanhar projetos administrativos <ChevronRight size={15} aria-hidden="true"/></Link></Button></Card>; }
