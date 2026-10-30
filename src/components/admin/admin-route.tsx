import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AdminApp, type AdminArea } from "./admin-app";
import type { WorkspaceRole } from "@/lib/modules";
const areaMap: Record<string, AdminArea> = { organizacao: "organization", unidades: "units", salas: "rooms", setores: "sectors", especialidades: "specialties", servicos: "services", horarios: "hours", disponibilidade: "availability", usuarios: "users", permissoes: "permissions", atividades: "activities" };
export const adminStaticParams = () => [[], ...Object.keys(areaMap).map(s => [s])].map(segments => ({ segments }));
export function AdminRoute({ params, audience }: {
    params: Promise<{
        segments?: string[];
    }>;
    audience: WorkspaceRole;
}) { return <Suspense fallback={<p role="status">Carregando configurações…</p>}><Content params={params} audience={audience}/></Suspense>; }
async function Content({ params, audience }: {
    params: Promise<{
        segments?: string[];
    }>;
    audience: WorkspaceRole;
}) { const { segments = [] } = await params; if (segments.length > 1 || segments.length === 1 && !areaMap[segments[0]])
    notFound(); return <AdminApp area={segments.length ? areaMap[segments[0]] : "personal"} audience={audience}/>; }
