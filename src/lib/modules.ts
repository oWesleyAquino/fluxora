import type { DemoRole } from "@/lib/demo-auth";

export type WorkspaceRole = Exclude<DemoRole, "visitor" | "patient">;
export type ModuleId = "agenda" | "pacientes" | "atendimentos" | "prontuarios" |
  "projetos" | "financeiro" | "documentos" | "equipe" | "configuracoes" | "portal" | "gestao";

type PlannedModule = {
  id: ModuleId;
  label: string;
  status: "planned" | "preview" | "available";
  roles: readonly Exclude<DemoRole, "visitor">[];
  segment: string;
};

// UX visibility only. This registry never grants access or implements production RBAC.
export const plannedModules: readonly PlannedModule[] = [
  { id: "agenda", label: "Agenda", segment: "agenda", status: "available", roles: ["doctor", "reception"] },
  { id: "pacientes", label: "Pacientes", segment: "pacientes", status: "available", roles: ["doctor", "reception", "finance"] },
  { id: "atendimentos", label: "Atendimentos", segment: "atendimentos", status: "available", roles: ["doctor"] },
  { id: "prontuarios", label: "Prontuários", segment: "prontuarios", status: "available", roles: ["doctor"] },
  { id: "projetos", label: "Projetos e tarefas", segment: "projetos", status: "available", roles: ["doctor", "reception", "finance"] },
  { id: "financeiro", label: "Financeiro", segment: "financeiro", status: "available", roles: ["doctor", "finance", "reception"] },
  { id: "documentos", label: "Documentos", segment: "documentos", status: "planned", roles: ["doctor", "reception", "finance", "patient"] },
  { id: "gestao", label: "Gestão da Clínica", segment: "gestao", status: "available", roles: ["doctor"] },
  { id: "equipe", label: "Equipe", segment: "equipe", status: "available", roles: ["doctor"] },
  { id: "configuracoes", label: "Configurações", segment: "configuracoes", status: "available", roles: ["doctor", "reception", "finance", "patient"] },
  { id: "portal", label: "Portal do paciente", segment: "portal", status: "available", roles: ["patient"] },
];

export function getRouteRole(pathname: string): WorkspaceRole {
  if (pathname.startsWith("/workspace/recepcao")) return "reception";
  if (pathname.startsWith("/workspace/financeiro")) return "finance";
  return "doctor";
}

