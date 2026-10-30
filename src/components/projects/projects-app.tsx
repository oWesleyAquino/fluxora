"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useState } from "react";

import { actorId, isProjectAdmin, canViewProject } from "@/lib/projects/permissions";
import type { WorkspaceRole } from "@/lib/modules";
import { ProjectForm } from "./project-form";
import { ProjectDetail, ProjectList, ProjectsOverview } from "./project-pages";
import { TaskView } from "./task-view";
import { Routines } from "./routines";
import { projectBase, useProjects, ErrorNotice } from "./shared";
import styles from "./projects.module.css";
export type ProjectArea = "overview" | "list" | "mine" | "tasks" | "routines" | "new" | "details" | "edit";
export function ProjectsApp({ audience, area = "overview", projectId }: {
    audience: WorkspaceRole;
    area?: ProjectArea;
    projectId?: string;
}) {
const { professionals } = useClinicCatalog();

    const { ready, session, actor, work, storageError } = useProjects();
    const params = useSearchParams();
    const [mobileHelp, setMobileHelp] = useState(false);
    const base = projectBase(audience);
    if (!ready)
        return <p role="status">Carregando projetos…</p>;
    if (!actorId(actor) || session.role !== audience)
        return <Card className={styles.panel}><h1>Acesso a projetos indisponível</h1><p>Projetos e tarefas são internos. Escolha um perfil de colaborador para explorar as atividades administrativas autorizadas.</p><Link className={styles.link} href="/demo">Escolher experiência</Link></Card>;
    const project = work.projects.find(p => p.id === projectId && canViewProject(actor, p));
    const items = [{ area: "overview", label: "Visão geral", path: "" }, { area: "mine", label: "Minhas tarefas", path: "/minhas-tarefas" }, { area: "list", label: "Projetos", path: "/lista" }, { area: "tasks", label: "Todas as tarefas autorizadas", path: "/tarefas" }, { area: "routines", label: "Rotinas", path: "/rotinas" }];
    return <div className={styles.root} key={`${session.resetVersion}:${session.clinicalProfessionalId}`}><div className="page-heading"><div>{["details", "edit", "new"].includes(area) ? <p className="eyebrow">Projetos administrativos</p> : <h1>{area === "mine" ? "Minhas tarefas" : area === "routines" ? "Rotinas operacionais" : "Projetos e tarefas"}</h1>}<p>Responsabilidades, prazos e colaboração administrativa da Clínica Aurora.</p></div>{isProjectAdmin(actor) && area !== "new" && <Button asChild><Link href={`${base}/novo`}>Criar projeto</Link></Button>}</div>{audience === "doctor" && session.exploring && <Card className={styles.panel}><label className={styles.field}>Profissional em demonstração administrativa<select aria-label="Profissional em demonstração administrativa" value={session.clinicalProfessionalId} onChange={e => session.selectClinicalProfessional(e.target.value)}>{professionals.map(p => <option key={p.id} value={p.id}>{p.name} · {p.specialty}</option>)}</select></label><p className={styles.muted}>O vínculo de exploração existente é preservado; esta seleção não concede acesso clínico por participação em projetos.</p></Card>}<nav className={styles.nav} aria-label="Áreas de projetos">{items.map(item => <Link href={`${base}${item.path}`} key={item.area} aria-current={area === item.area ? "page" : undefined}>{item.label}</Link>)}</nav><div className={styles.mobileColumn}><p className={styles.muted}>No celular, comece pelas atividades atribuídas a você.</p>{area !== "mine" && <Link className={styles.link} href={`${base}/minhas-tarefas`}>Abrir Minhas tarefas</Link>}</div><ErrorNotice error={storageError}/><div key={`${area}:${projectId}:${params.toString()}`}>
 {area === "overview" && <ProjectsOverview base={base}/>} {area === "list" && <ProjectList base={base}/>} {area === "mine" && <TaskView base={base} mine/>} {area === "tasks" && <TaskView base={base}/>} {area === "routines" && <Routines />} {area === "new" && <ProjectForm base={base}/>} {area === "details" && (project ? <ProjectDetail project={project} base={base}/> : <Unavailable base={base}/>)} {area === "edit" && (project ? <ProjectForm project={project} base={base}/> : <Unavailable base={base}/>)}
 </div><details open={mobileHelp} onToggle={e => setMobileHelp(e.currentTarget.open)}><summary className={styles.muted}>Sobre esta demonstração administrativa</summary><p className={styles.note}>Dados sintéticos e públicos na aba. Perfis simulam permissões na interface e nas operações locais; não são autenticação ou RBAC de produção. Tarefas não são atendimentos nem planos de cuidado.</p></details></div>;
}
function Unavailable({ base }: {
    base: string;
}) { return <Card className={styles.panel}><h1>Projeto indisponível</h1><p>O projeto não existe ou não foi compartilhado com este perfil.</p><Link className={styles.link} href={`${base}/lista`}>Consultar projetos compartilhados</Link></Card>; }
