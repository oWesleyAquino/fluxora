"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import { ProjectsSummary } from "@/components/projects/summary";
import Link from "next/link";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useDemoSession } from "@/components/providers/demo-session-provider";

import { canReadCharge } from "@/lib/finance/selectors";
import { FinanceDashboard } from "./dashboard";
import { ChargeList } from "./charge-list";
import { ChargeDetails } from "./charge-details";
import { ChargeForm } from "./charge-form";
import { Transactions } from "./transactions";
import { Packages } from "./packages";
import { Payouts } from "./payouts";
import { financeBase, useFinancePermissions, type FinanceAudience } from "./shared";
import styles from "./finance.module.css";

export type FinanceArea = "dashboard" | "cobrancas" | "novo" | "details" | "recebimentos" | "conciliacao" | "repasses" | "pacotes" | "relatorios";
const areas = [{ area: "dashboard", label: "Visão geral", path: "" }, { area: "cobrancas", label: "Cobranças", path: "/cobrancas" }, { area: "recebimentos", label: "Recebimentos", path: "/recebimentos" }, { area: "conciliacao", label: "Conciliação", path: "/conciliacao" }, { area: "repasses", label: "Repasses", path: "/repasses" }, { area: "pacotes", label: "Pacotes", path: "/pacotes" }, { area: "relatorios", label: "Relatórios", path: "/relatorios" }];
export function FinanceApp({ audience, area = "dashboard", chargeId }: { audience: FinanceAudience; area?: FinanceArea; chargeId?: string }) {
const { clinic } = useClinicCatalog();

  const { data, ready } = useClinicData(); const { resetVersion } = useDemoSession(); const { actor, manager, reader, readable, professionalOnly } = useFinancePermissions();
  const portal = audience === "patient", reception = audience === "reception", limited = portal || reception;
  const actual = area === "dashboard" && limited ? "cobrancas" : area === "dashboard" && professionalOnly ? "repasses" : area;
  if (!ready) return <p role="status">Carregando financeiro…</p>;
  const allowed = readable && (portal ? ["cobrancas", "details", "recebimentos", "pacotes"].includes(actual) : reception ? (manager || actor.role === "reception") && ["cobrancas", "details"].includes(actual) : reader || professionalOnly && actual === "repasses");
  const charge = chargeId ? data.finance.charges.find((entry) => entry.id === chargeId && canReadCharge(actor, entry) && (!portal || entry.patientId === clinic.portalPatientId)) : undefined;
  if (!allowed || actual==="novo"&&!manager || actual === "details" && !charge) return <div className="empty-state"><div><h1>Acesso financeiro indisponível</h1><p>O recurso não está disponível nesta experiência ou neste vínculo de paciente.</p><Link href="/demo">Escolher experiência</Link></div></div>;
  const nav = areas.filter((entry) => portal ? ["cobrancas", "recebimentos", "pacotes"].includes(entry.area) : reception ? entry.area === "cobrancas" : professionalOnly ? entry.area === "repasses" : true);
  return <div className={styles.stack} key={`${audience}:${actual}:${chargeId}:${resetVersion}`}><div className="page-heading"><div><h1>{portal ? "Meu financeiro" : reception ? "Cobranças na recepção" : professionalOnly ? "Meus repasses" : actual === "dashboard" ? "Resumo financeiro" : "Gestão financeira"}</h1><p>{portal ? "Suas cobranças, recibos e pacotes na Clínica Aurora." : "Cobranças, recebimentos e rotinas administrativas da Clínica Aurora."}</p></div></div>
    {actual === "dashboard" && audience === "finance" && <ProjectsSummary audience="finance" />}
    <nav className={styles.nav} aria-label="Áreas financeiras">{nav.map((entry) => <Link key={entry.area} href={`${financeBase(audience)}${entry.path}`} aria-current={actual === entry.area || ["novo", "details"].includes(actual) && entry.area === "cobrancas" ? "page" : undefined}>{entry.label}</Link>)}</nav>
    {actual === "dashboard" && <FinanceDashboard audience={audience} />}{actual === "relatorios" && <FinanceDashboard audience={audience} report />}
    {actual === "cobrancas" && <ChargeList audience={audience} />}{actual === "novo" && !limited && <ChargeForm audience={audience} />}{actual === "details" && charge && <ChargeDetails audience={audience} charge={charge} />}
    {actual === "recebimentos" && <Transactions audience={audience} />}{actual === "conciliacao" && <Transactions audience={audience} reconciliation />}{actual === "pacotes" && <Packages audience={audience} />}{actual === "repasses" && <Payouts />}
  </div>;
}
