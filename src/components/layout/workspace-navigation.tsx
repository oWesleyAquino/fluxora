"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";

import { SignOutButton } from "@/components/auth/sign-out-button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays, UsersRound, Stethoscope, ClipboardList, ListTodo,
  Building2, CircleDollarSign, FileText, Users, Settings, LayoutDashboard, RotateCcw,
} from "lucide-react";
import { Brand } from "@/components/ui/brand";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { isAdmin } from "@/lib/admin/permissions";
import type {Capability} from "@/lib/admin/types";
import { demoAccounts } from "@/lib/demo-auth";
import { plannedModules, type ModuleId, type WorkspaceRole } from "@/lib/modules";
import { useDemoSession } from "@/components/providers/demo-session-provider";


const icons = {
 gestao: Building2,
  agenda: CalendarDays, pacientes: UsersRound, atendimentos: Stethoscope,
  prontuarios: ClipboardList, projetos: ListTodo, financeiro: CircleDollarSign,
  documentos: FileText, equipe: Users, configuracoes: Settings, portal: UsersRound,
} satisfies Record<ModuleId, typeof CalendarDays>;

export function WorkspaceNavigation({ role, collapsed = false, onNavigate, onReset }: {
  role: WorkspaceRole;
  collapsed?: boolean;
  onNavigate: () => void;
  onReset: () => void;
}) {
const { professionalById, permitted, actor, preferences, organization } = useClinicCatalog();

  const profile = demoAccounts[role];
  const { clinicalProfessionalId } = useDemoSession();
  const professional = role === "doctor" ? professionalById(clinicalProfessionalId) : null;
  const pathname = usePathname();
  return (
    <>
      <div className="workspace-brand"><Brand /></div>
      <p className="sidebar-section-label">{organization.displayName.toLocaleUpperCase("pt-BR")}</p>
      <nav className="sidebar-nav" aria-label={`Navegação de ${profile.title}`}>
        <Tooltip content="Visão geral" enabled={collapsed} placement="right">
          {(id) => (
            <Link aria-current={pathname === profile.destination ? "page" : undefined} aria-label="Visão geral" aria-describedby={id}
              className={`sidebar-link${pathname === profile.destination ? " is-active" : ""}`} href={profile.destination} onClick={onNavigate}>
              <LayoutDashboard size={18} aria-hidden="true" />
              <span className="sidebar-label">Visão geral</span>
            </Link>
          )}
        </Tooltip>
        {plannedModules.filter((module) => { const cap:Partial<Record<ModuleId,Capability>>={agenda:"agenda.view",pacientes:"patients.view",atendimentos:"clinical.view",prontuarios:"clinical.view",projetos:"projects.view",financeiro:"finance.view"}; return module.roles.includes(role) && (!["gestao","equipe"].includes(module.id)||isAdmin(actor)) && (!cap[module.id]||permitted(cap[module.id]!)); }).map(({ id, label, segment, status }) => {
          const Icon = icons[id];
          const href = `${profile.destination}/${segment}`;
          if (status === "available") return (
            <Tooltip key={id} content={label} enabled={collapsed} placement="right">
              {(descriptionId) => <Link href={href} aria-label={label} aria-describedby={descriptionId}
                aria-current={pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined} onClick={onNavigate}
                className={`sidebar-link${pathname === href || pathname.startsWith(`${href}/`) ? " is-active" : ""}`}>
                <Icon size={18} aria-hidden="true" /><span className="sidebar-label">{label}</span>
              </Link>}
            </Tooltip>
          );
          return (
            <Tooltip key={id} content={`${label} · Em breve`} enabled={collapsed} placement="right">
              {(descriptionId) => (
                <div className="sidebar-disabled" role="group" aria-disabled="true"
                  aria-label={`${label}: indisponível nesta etapa`} aria-describedby={descriptionId}
                  tabIndex={collapsed ? 0 : undefined}>
                  <Icon size={18} aria-hidden="true" />
                  <span className="sidebar-label">{label}</span>
                  <span className="sidebar-soon">Em breve</span>
                </div>
              )}
            </Tooltip>
          );
        })}
      </nav>
      <SignOutButton expanded={!collapsed} />
      <div className="sidebar-profile">
        <span aria-hidden="true" className="avatar">{professional ? professional.name.split(" ").slice(1).map((part) => part[0]).join("") : profile.initials}</span>
        <span className="profile-copy"><strong>{preferences.displayName || professional?.name || profile.name}</strong><span>{professional?.specialty ?? profile.title} · Demonstração</span></span>
      </div>
      <Tooltip content="Reiniciar demonstração" enabled={collapsed} placement="right">
        {(id) => (
          <Button aria-label="Reiniciar demonstração" aria-describedby={id} className="sidebar-reset"
            onClick={onReset} size="sm" variant="ghost">
            <RotateCcw size={15} aria-hidden="true" /><span>Reiniciar demonstração</span>
          </Button>
        )}
      </Tooltip>
    </>
  );
}
