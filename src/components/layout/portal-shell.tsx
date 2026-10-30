"use client";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, CalendarDays, FileText, UserRound, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { DemoNotice } from "@/components/layout/demo-notice";
import { Brand } from "@/components/ui/brand";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Tooltip } from "@/components/ui/tooltip";
import { demoAccounts } from "@/lib/demo-auth";
import { useClinicData } from "@/components/providers/clinic-data-provider";

import styles from "@/components/portal/portal.module.css";
export function PortalShell({ children }: {
    children: ReactNode;
}) {
const { clinic, preferences, admin, actor } = useClinicCatalog();

    const pathname = usePathname();
    const router = useRouter();
    const { storageError, resetDemo, ended } = useDemoSession();
    const { data, storageError: clinicError } = useClinicData();
    const patient = data.patients.find((entry) => entry.id === clinic.portalPatientId) ?? demoAccounts.patient;
    return (<div className={`portal-layout ${styles.layout}`}>
      <header className={`portal-header ${styles.header}`}>
        <a className="skip-link" href="#portal-main">Pular para o conteúdo</a><Brand />
        <nav aria-label="Navegação do portal" className={`portal-nav ${styles.nav}`}>
          <Link aria-current={pathname === "/portal/paciente" ? "page" : undefined} href="/portal/paciente">
            Resumo
          </Link>
          <Link href="/portal/paciente/consultas" aria-current={pathname.includes("/consultas") ? "page" : undefined}>Consultas</Link>
          <Link href="/portal/paciente/notificacoes">Notificações</Link>
          <Link href="/portal/paciente/cadastro" aria-current={pathname === "/portal/paciente/cadastro" ? "page" : undefined}>Meu cadastro</Link>
          <Link href="/portal/paciente/documentos" aria-current={pathname === "/portal/paciente/documentos" ? "page" : undefined}>Documentos</Link>
          <Link href="/portal/paciente/financeiro" aria-current={pathname.startsWith("/portal/paciente/financeiro") ? "page" : undefined}>Financeiro</Link>
          <Button asChild size="sm" variant="ghost">
            <Link href="/demo">Trocar experiência</Link>
          </Button>
        </nav>
        <div className="portal-user-actions">
          <span className="portal-user-name">{preferences.displayName || patient.name}</span>
          <Tooltip content="Reiniciar demonstração">
            {(id) => (<Button aria-label="Reiniciar demonstração" aria-describedby={id} size="icon" variant="ghost" onClick={() => { if (resetDemo())
            router.push("/demo"); }}>
                <RotateCcw size={17} aria-hidden="true"/>
              </Button>)}
          </Tooltip>
          <SignOutButton />
          <ThemeToggle />
        </div>
      </header><nav className={styles.secondaryNav} aria-label="Mais opções do portal"><Link href="/portal/paciente/financeiro">Pagamentos</Link><Link href="/portal/paciente/notificacoes">Notificações</Link><Link href="/demo">Trocar experiência</Link></nav>
      <main id="portal-main" tabIndex={-1} className={`portal-content ${styles.content}`}>
        <DemoNotice />
        {(storageError || clinicError) && (<p className="storage-error" role="alert">
            {storageError || clinicError}
          </p>)}
        {!ended && ["patient", "visitor"].includes(actor.role) && admin.overrides[actor.role]?.["portal.view"]!==false ? children : <div><h1>Portal indisponível</h1><p role="alert">Portal indisponível nesta sessão ou perfil. Escolha a experiência Paciente em /demo para continuar.</p></div>}
      </main>
      <nav className={styles.bottomNav} aria-label="Navegação inferior">{[["", "Início", Home], ["/consultas", "Consultas", CalendarDays], ["/documentos", "Documentos", FileText], ["/cadastro", "Perfil", UserRound]].map(([segment, label, Icon]) => { const href = `/portal/paciente${segment}`; const Symbol = Icon as typeof Home; return <Link key={href} href={href} aria-current={(segment ? pathname.startsWith(href) : pathname === href) ? "page" : undefined}><Symbol size={20} aria-hidden="true"/>{label as string}</Link>; })}</nav>
    </div>);
}

