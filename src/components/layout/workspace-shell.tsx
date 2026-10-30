"use client";

import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import {profileId,actorPerson} from "@/lib/admin/permissions";
import type { Capability } from "@/lib/admin/types";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft, Menu, Search } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { DemoNotice } from "@/components/layout/demo-notice";
import { WorkspaceNavigation } from "@/components/layout/workspace-navigation";
import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { getRouteRole } from "@/lib/modules";

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const { preferences, admin, actor, permitted } = useClinicCatalog();
  const {data}=useClinicData();
  const taskCount=data.work.tasks.filter(t=>!t.archived&&t.stage!=="done"&&t.assigneeId===actorPerson(actor)).length;
  const pathname = usePathname();
  const router = useRouter();
  const { resetDemo, storageError, ended } = useDemoSession();
  const [collapsedChoice, setCollapsed] = useState<boolean|null>(null);
  const collapsed = collapsedChoice ?? preferences.navigation === "compact";
  const [mobileOpen, setMobileOpen] = useState(false);
  const routeRole = getRouteRole(pathname);
  const required:Capability|undefined = pathname.includes("/agenda")?"agenda.view":pathname.includes("/pacientes")?"patients.view":pathname.includes("/atendimentos")||pathname.includes("/prontuarios")?"clinical.view":pathname.includes("/projetos")?"projects.view":pathname.includes("/financeiro/financeiro")||pathname.includes("/medico/financeiro")||pathname.includes("/recepcao/financeiro")?"finance.view":undefined;

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 761px)");
    const closeMobileOnDesktop = () => { if (desktop.matches) setMobileOpen(false); };
    desktop.addEventListener("change", closeMobileOnDesktop);

  return () => desktop.removeEventListener("change", closeMobileOnDesktop);
  }, []);

  function handleReset() {
    if (resetDemo()) {
      setCollapsed(false);
      setMobileOpen(false);
      router.push("/demo");
    }
  }

  return (
    <div className="workspace">
      <a className="skip-link" href="#workspace-content">Pular para o conteúdo</a>
      <aside aria-label="Navegação principal"
        className={`workspace-sidebar${collapsed ? " is-collapsed" : ""}`}>
        <WorkspaceNavigation role={routeRole} collapsed={collapsed}
          onNavigate={() => setMobileOpen(false)} onReset={handleReset} />
      </aside>
      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)}
        title="Navegação" description="Explore os módulos desta experiência demonstrativa." side="left">
        <div className="mobile-sidebar">
          <WorkspaceNavigation role={routeRole} onNavigate={() => setMobileOpen(false)} onReset={handleReset} />
        </div>
      </Drawer>
      <div className={`workspace-main${collapsed ? " is-collapsed" : ""}`}>
        <header className="workspace-header" aria-label={admin.organization.displayName}>
          <div className="header-left">
            <Button aria-expanded={mobileOpen} aria-haspopup="dialog"
              aria-label="Abrir navegação" className="menu-toggle"
              onClick={() => setMobileOpen(true)} size="icon" variant="ghost">
              <Menu size={18} aria-hidden="true" />
            </Button>
            <Button aria-expanded={!collapsed}
              aria-label={collapsed ? "Expandir navegação" : "Recolher navegação"}
              className="desktop-collapse" onClick={() => setCollapsed((value) => !(value ?? preferences.navigation === "compact"))}
              size="icon" variant="ghost">
              <ChevronLeft size={17} aria-hidden="true" className={collapsed ? "rotate-chevron" : ""} />
            </Button>
            <label className="header-search">
              <Search size={15} aria-hidden="true" />
              <input aria-label="Busca geral indisponível nesta etapa" disabled
                placeholder="Busca geral · em breve" type="search" />
            </label>
          </div>
          <div className="header-actions">
            {preferences.notifications&&permitted("projects.view")&&<Link className="header-task-reminder" aria-label={`${taskCount} tarefas administrativas pendentes`} href={`/workspace/${routeRole==="doctor"?"medico":routeRole==="reception"?"recepcao":"financeiro"}/projetos/minhas-tarefas`}>{taskCount} tarefas</Link>}
            <Link className="header-personal-settings" aria-label="Minhas configurações" href={`/workspace/${routeRole==="doctor"?"medico":routeRole==="reception"?"recepcao":"financeiro"}/configuracoes`}>Preferências</Link>
            <Button asChild size="sm" variant="outline">
              <Link href="/demo"><span className="profile-switch-label">Trocar perfil</span><span className="profile-switch-mobile">Perfis</span></Link>
            </Button>
            <ThemeToggle />
          </div>
        </header>
        <main className="workspace-content" id="workspace-content" tabIndex={-1}>
          <DemoNotice />
          {storageError && <p className="storage-error" role="alert">{storageError}</p>}
          {ended ? <div className="empty-state"><div><h1>Sessão demonstrativa encerrada</h1><p>Entre novamente ou escolha uma experiência para continuar.</p><Link href="/login">Voltar ao login</Link></div></div> : ((required === "agenda.view" || required === "patients.view") && (!permitted(required) || actor.role !== "visitor" && actor.role !== routeRole) || !required && pathname === `/workspace/${routeRole === "doctor" ? "medico" : routeRole === "reception" ? "recepcao" : "financeiro"}` && actor.role !== "visitor" && actor.role !== routeRole) ? <div className="empty-state"><div><h1>Área indisponível neste perfil</h1><p>Escolha uma experiência autorizada para consultar esta área.</p><Link href="/demo">Escolher experiência</Link></div></div> : required && (admin.overrides[profileId(actor)]?.[required]===false || admin.staff.find(s=>s.id===actorPerson(actor))?.active===false) ? <div className="empty-state"><div><h1>Recurso desabilitado neste perfil</h1><p>A permissão demonstrativa foi desabilitada pela gestão. Escolha outra área ou solicite a revisão da configuração.</p><Link href="/demo">Escolher experiência</Link></div></div> : children}
        </main>
      </div>
    </div>
  );
}
