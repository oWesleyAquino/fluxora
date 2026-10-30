import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { WorkspaceRole } from "@/lib/modules";
import { createProjectSeed } from "@/lib/projects/seed";
import { ProjectsApp, type ProjectArea } from "./projects-app";
export function projectStaticParams() { return [[], ["lista"], ["tarefas"], ["minhas-tarefas"], ["rotinas"], ["novo"], ...createProjectSeed().projects.flatMap(p => [[p.id], [p.id, "editar"]])].map(segments => ({ segments })); }
export function ProjectRoute({ params, audience }: {
    params: Promise<{
        segments?: string[];
    }>;
    audience: WorkspaceRole;
}) { return <Suspense fallback={<p role="status">Carregando projetos…</p>}><Content params={params} audience={audience}/></Suspense>; }
async function Content({ params, audience }: {
    params: Promise<{
        segments?: string[];
    }>;
    audience: WorkspaceRole;
}) {
    const { segments = [] } = await params;
    let area: ProjectArea = "overview", projectId: string | undefined;
    if (segments.length === 1) {
        const map: Record<string, ProjectArea> = { lista: "list", tarefas: "tasks", "minhas-tarefas": "mine", rotinas: "routines", novo: "new" };
        if (map[segments[0]])
            area = map[segments[0]];
        else if (/^project-[\w-]+$/.test(segments[0])) {
            area = "details";
            projectId = segments[0];
        }
        else
            notFound();
    }
    else if (segments.length === 2 && /^project-[\w-]+$/.test(segments[0]) && segments[1] === "editar") {
        area = "edit";
        projectId = segments[0];
    }
    else if (segments.length)
        notFound();
    return <ProjectsApp audience={audience} area={area} projectId={projectId}/>;
}
