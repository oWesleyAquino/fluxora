"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import { Card } from "@/components/ui/card";
import { isAdmin } from "@/lib/admin/permissions";
import { demoAccounts } from "@/lib/demo-auth";
import { CatalogList } from "./catalog-list";
import { ManagementDashboard, OrganizationSettings, PersonalSettings, AdminActivities } from "./settings";
import { PermissionSettings } from "./permissions";
import { AdminError } from "./shared";
import type { WorkspaceRole } from "@/lib/modules";
import styles from "./admin.module.css";
export type AdminArea = "dashboard" | "organization" | "units" | "rooms" | "staff" | "professionals" | "sectors" | "specialties" | "services" | "hours" | "availability" | "users" | "permissions" | "personal" | "activities";
const links = [{ area: "dashboard", label: "Gestão da Clínica", href: "/workspace/medico/gestao" }, { area: "organization", label: "Organização", href: "/workspace/medico/configuracoes/organizacao" }, { area: "units", label: "Unidades", href: "/workspace/medico/configuracoes/unidades" }, { area: "rooms", label: "Salas e recursos", href: "/workspace/medico/configuracoes/salas" }, { area: "staff", label: "Equipe", href: "/workspace/medico/equipe" }, { area: "professionals", label: "Profissionais", href: "/workspace/medico/equipe/profissionais" }, { area: "sectors", label: "Setores", href: "/workspace/medico/configuracoes/setores" }, { area: "specialties", label: "Especialidades", href: "/workspace/medico/configuracoes/especialidades" }, { area: "services", label: "Serviços", href: "/workspace/medico/configuracoes/servicos" }, { area: "hours", label: "Funcionamento", href: "/workspace/medico/configuracoes/horarios" }, { area: "availability", label: "Escalas e bloqueios", href: "/workspace/medico/configuracoes/disponibilidade" }, { area: "users", label: "Usuários", href: "/workspace/medico/configuracoes/usuarios" }, { area: "permissions", label: "Perfis e permissões", href: "/workspace/medico/configuracoes/permissoes" }, { area: "activities", label: "Atividades", href: "/workspace/medico/configuracoes/atividades" }, { area: "personal", label: "Preferências pessoais", href: "/workspace/medico/configuracoes" }];
export function AdminApp({ area, audience }: {
    area: AdminArea;
    audience: WorkspaceRole | "patient";
}) {
    const { ready, storageError } = useClinicData();
    const pathname = usePathname();
    const navRef = useRef<HTMLElement>(null);
    const activeHref = links.filter(l => l.area === "personal" ? pathname === l.href : pathname === l.href || pathname.startsWith(`${l.href}/`)).sort((a,b) => b.href.length - a.href.length)[0]?.href;
    useEffect(() => {
      const nav = navRef.current;
      const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
      if (nav && active && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = Math.max(0, active.offsetLeft - nav.offsetLeft - 16);
    }, [pathname, activeHref, ready]);
    const { actor } = useClinicCatalog();
    if (!ready)
        return <p role="status">Carregando configurações…</p>;
    const manage = isAdmin(actor);
    if (area !== "personal" && !manage || area === "personal" && (actor.role === "visitor" || actor.role !== audience))
        return <Card className={styles.panel}><h1>Gestão indisponível neste perfil</h1><p>Cadastros organizacionais e permissões exigem a médica proprietária no cenário. Preferências individuais estão disponíveis na experiência do próprio perfil.</p><Link className={styles.link} href="/demo">Escolher experiência</Link></Card>;
    const title = area === "personal" ? "Minhas configurações" : links.find(l => l.area === area)?.label ?? "Gestão da Clínica";
    return <div className={styles.root}><div className="page-heading"><div><h1>{title}</h1><p>{area === "personal" ? "Preferências da sua experiência demonstrativa." : "Organização, equipe e recursos operacionais da Clínica Aurora."}</p></div></div>{manage && <nav ref={navRef} className={styles.nav} aria-label="Áreas administrativas">{links.map(l => <Link key={l.area} href={l.href} aria-current={activeHref === l.href ? "page" : undefined}>{l.label}</Link>)}</nav>}<AdminError error={storageError}/><div key={`${area}:${actor.professionalId}`}>
 {area === "dashboard" && <ManagementDashboard />}{area === "organization" && <OrganizationSettings />}{area === "units" && <CatalogList entity="units" title="Unidades"/>}{area === "rooms" && <CatalogList entity="rooms" title="Salas e recursos"/>}{area === "staff" && <CatalogList entity="staff" title="Equipe e colaboradores"/>}{area === "professionals" && <CatalogList entity="staff" title="Profissionais assistenciais" professional/>}{area === "sectors" && <CatalogList entity="sectors" title="Setores"/>}{area === "specialties" && <CatalogList entity="specialties" title="Especialidades"/>}{area === "services" && <CatalogList entity="services" title="Serviços"/>}
 {area === "hours" && <Card className={styles.panel}><h2>Funcionamento por organização e unidade</h2><p>O agendamento cruza funcionamento geral, unidade, profissional e eventual restrição do serviço. Pausas são intervalos separados.</p><div className={styles.actions}><Link className={styles.link} href="/workspace/medico/configuracoes/organizacao">Editar funcionamento geral</Link><Link className={styles.link} href="/workspace/medico/configuracoes/unidades">Editar horários das unidades</Link><Link className={styles.link} href="/workspace/medico/equipe/profissionais">Editar escalas profissionais</Link></div></Card>}
 {area === "availability" && <div className={styles.stack}><Card className={styles.panel}><h2>Escalas e disponibilidade</h2><p className={styles.muted}>Folgas, ausências, feriados e indisponibilidades são bloqueios datados. Intervalos recorrentes são editados na unidade ou no profissional. Nenhum agendamento existente é removido.</p><Link className={styles.link} href="/workspace/medico/equipe/profissionais">Configurar horários de profissionais</Link></Card><CatalogList entity="blocks" title="Bloqueios administrativos"/></div>}
 {area === "users" && <div className={styles.stack}><Card className={styles.panel}><h2>Contas públicas preservadas</h2><p className={styles.muted}>Conta de acesso e pessoa são conceitos separados. Os vínculos fixos não usam e-mail ou nome como identificador assistencial.</p><ul className={styles.list}>{Object.values(demoAccounts).map(a => <li key={a.role} className={styles.item}><strong>{a.title}</strong><p>{a.email}</p><p className={styles.muted}>{a.role === "visitor" ? "Seletor de experiências; nenhuma pessoa assistencial vinculada." : "Conta pública com vínculo por ID estável, sem autenticação de produção."}</p></li>)}</ul></Card><CatalogList entity="users" title="Vínculos de usuários"/></div>}
 {area === "permissions" && <PermissionSettings />}{area === "personal" && <PersonalSettings />}{area === "activities" && <AdminActivities />}</div></div>;
}
