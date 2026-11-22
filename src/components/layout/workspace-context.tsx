"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { usePathname } from "next/navigation";
import { getRouteRole } from "@/lib/modules";

const labels: Record<string, string> = {
  agenda: "Agenda", pacientes: "Pacientes", atendimentos: "Atendimentos",
  prontuarios: "Prontuários", projetos: "Projetos e tarefas", financeiro: "Financeiro",
  configuracoes: "Configurações", gestao: "Gestão", equipe: "Equipe",
  novo: "Novo cadastro", editar: "Editar cadastro", cobrancas: "Cobranças",
  "minhas-tarefas": "Minhas tarefas", lista: "Lista", kanban: "Kanban",
  organizacao: "Organização", permissoes: "Perfis e permissões",
};

/** Contexto derivado da rota; não implementa busca nem altera permissões. */
export function WorkspaceContext() {
  const pathname = usePathname();
  const role = getRouteRole(pathname);
  const base = `/workspace/${role === "doctor" ? "medico" : role === "reception" ? "recepcao" : "financeiro"}`;
  const parts = pathname.slice(base.length).split("/").filter(Boolean);
  const moduleLabel = labels[parts[0]] ?? "Visão geral";
  return (
    <nav aria-label="Localização na aplicação" className="workspace-context">
      <Link href={base}>Workspace</Link>
      <ChevronRight size={13} aria-hidden="true" />
      {parts.length > 1 ? <>
        <Link href={`${base}/${parts[0]}`}>{moduleLabel}</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">{labels[parts.at(-1)!] ?? "Detalhes"}</span>
      </> : <span aria-current="page">{moduleLabel}</span>}
    </nav>
  );
}
