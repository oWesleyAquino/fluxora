"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import Link from "next/link";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { money, shortDate } from "@/lib/clinic/selectors";
import type { PatientRole } from "@/lib/clinic/patients";
import type { Appointment } from "@/lib/clinic/types";
import { canReadCharge, chargeState } from "@/lib/finance/selectors";
import { ChargeBadge, financeBase, useFinancePermissions, type FinanceAudience } from "./shared";
import styles from "./finance.module.css";

export function PatientFinanceSummary({ role, patientId }: { role: PatientRole; patientId: string }) {
const { serviceById } = useClinicCatalog();

  const { data } = useClinicData(); const { actor, manager, professionalOnly } = useFinancePermissions();
  const audience: FinanceAudience = role;
  const charges = data.finance.charges.filter((entry) => entry.patientId === patientId && canReadCharge(actor, entry) && (role !== "patient" || entry.patientId === "pat-ana"));
  if (professionalOnly) return <><h2>Informações financeiras</h2><p>Esta experiência profissional permite consultar seus próprios repasses.</p><Link href="/workspace/medico/financeiro/repasses">Consultar meus repasses</Link></>;
  return <><h2>Cobranças vinculadas</h2><p className={styles.muted}>Somente cobranças registradas na central financeira. Consultas podem existir sem cobrança individual.</p><ul className={styles.list}>{charges.map((entry) => <li className={styles.item} key={entry.id}><div><strong>{serviceById(entry.serviceId).name} · {money(entry.amountCents - entry.discountCents)}</strong><p>{entry.id.toUpperCase()} · {shortDate(chargeState(data, entry).nextDueDate)}</p><ChargeBadge charge={entry} /></div><Link className={styles.link} href={`${financeBase(audience)}/cobrancas/${entry.id}`}>Abrir cobrança</Link></li>)}</ul>{!charges.length && <p>Nenhuma cobrança registrada para este paciente nesta experiência.</p>}{manager && role !== "patient" && <Link href={`${financeBase(audience)}/cobrancas/novo?paciente=${patientId}`}>Criar cobrança para este paciente</Link>}{role === "patient" && <p><Link href="/portal/paciente/financeiro">Consultar pagamentos, recibos e pacotes</Link></p>}</>;
}
export function AppointmentBillingLink({ appointment, role, onNavigate }: { appointment: Appointment; role: PatientRole; onNavigate?: () => void }) {
  const { data } = useClinicData(); const { actor, manager, professionalOnly } = useFinancePermissions();
  const charge = data.finance.charges.find((entry) => entry.appointmentId === appointment.id && entry.emission !== "cancelled" && canReadCharge(actor, entry));
  if (professionalOnly || role === "finance") return null;
  if (charge) return <div className={styles.actions}><ChargeBadge charge={charge} /><Link onClick={onNavigate} href={`${financeBase(role)}/cobrancas/${charge.id}`}>Consultar cobrança</Link></div>;
  const use = data.finance.packageUses.find((entry) => entry.appointmentId === appointment.id && !entry.reversedAt);
  return <p className={styles.muted}>{use ? "Atendimento vinculado a sessão de pacote." : "Sem cobrança individual registrada."}{manager && role === "doctor" && !use && !["cancelled", "no-show"].includes(appointment.status) && <> <Link onClick={onNavigate} href={`${financeBase("doctor")}/cobrancas/novo?agendamento=${appointment.id}`}>Criar cobrança deste agendamento</Link></>}</p>;
}
