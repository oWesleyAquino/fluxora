"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import Link from "next/link";
import { CalendarDays, FileText, Wallet, UserRound } from "lucide-react";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

import { dateLabel, money, patientById, sortAppointments, shortDate, timeRange } from "@/lib/clinic/selectors";
import { chargeState } from "@/lib/finance/selectors";
import { notificationHref, portalBase } from "@/lib/portal/notifications";

import { AppointmentStatus, PortalReady } from "./shared";
import styles from "./portal.module.css";

export function PortalDashboard() { return <PortalReady><Dashboard /></PortalReady>; }
function Dashboard() {
const { clinic, serviceById, professionalById, roomById, portalPolicy, unitFor } = useClinicCatalog();

  const { data } = useClinicData(); const patient = patientById(clinic.portalPatientId, data.patients);
  const own = sortAppointments(data.appointments.filter((entry) => entry.patientId === patient.id));
  const future = own.filter((entry) => ["requested", "scheduled", "confirmed", "arrived"].includes(entry.status) && (`${entry.date}T${entry.time}` >= `${clinic.referenceDate}T${clinic.referenceTime}` || entry.status === "arrived" && entry.date === clinic.referenceDate));
  const next = future.find((entry) => entry.status !== "requested"); const pending = future.filter((entry) => entry.status === "requested");
  const docs = data.clinicalDocuments.filter((entry) => entry.patientId === patient.id && entry.readyAt && entry.releasedAt);
  const charges = data.finance.charges.filter((entry) => entry.patientId === patient.id && entry.emission === "issued" && chargeState(data, entry).remaining > 0); const balance = charges.reduce((sum, entry) => sum + chargeState(data, entry).remaining, 0);
  const unread = data.portal.notifications.filter((entry) => !entry.readAt); const amounts = data.portal.preferences.hideAmounts ? "Valores ocultos no resumo" : money(balance);
  return <div className={styles.stack}><div className="page-heading"><div><h1>Olá, {patient.name.split(" ")[0]}</h1><p>Seus horários, documentos e próximos passos na Clínica Aurora.</p></div></div>
    <Card className={`${styles.panel} ${styles.hero}`}><h2>{next ? "Sua próxima consulta" : "Vamos organizar sua próxima visita?"}</h2>{next ? <article data-appointment-id={next.id} className="portal-next-visit"><div><AppointmentStatus appointment={next} /><p className={styles.date}>{dateLabel(next.date, true)}</p><strong>{timeRange(next)}</strong><h3>{serviceById(next.serviceId).name}</h3><p>{professionalById(next.professionalId).name} · {professionalById(next.professionalId).specialty}</p><p>{unitFor(next)?.name??"Unidade indisponível"} · {roomById(next.roomId).name}</p><p className={styles.muted}>{unitFor(next)?.address??portalPolicy.address}</p><div className={styles.actions}><Button asChild><Link href={`${portalBase}/consultas/${next.id}`}>Ver detalhes da consulta</Link></Button><Button asChild variant="outline"><Link href={`${portalBase}/agendar`}>Agendar outra consulta</Link></Button></div></div></article> : <><p>Você não tem consulta agendada ou confirmada a partir da referência do cenário.</p><Button asChild><Link href={`${portalBase}/agendar`}>Agendar consulta</Link></Button></>}
    </Card>
    {future.filter(entry => entry.id !== next?.id && entry.status !== "requested").length > 0 && <Card className={styles.panel}><h2>Outras consultas futuras</h2><ul className={styles.list}>{future.filter(entry => entry.id !== next?.id && entry.status !== "requested").map(entry => <li key={entry.id} data-appointment-id={entry.id} className={styles.item}><AppointmentStatus appointment={entry}/><p>{shortDate(entry.date)} · {timeRange(entry)}</p><p>{serviceById(entry.serviceId).name} · {professionalById(entry.professionalId).name}</p><Link className={styles.link} href={`${portalBase}/consultas/${entry.id}`}>Ver detalhes da consulta</Link></li>)}</ul></Card>}
    {pending.length > 0 && <Card className={styles.panel}><h2>Solicitações aguardando confirmação</h2><p>{pending.length} solicitação(ões) em análise pela recepção. Seu horário ainda não foi confirmado.</p><Link className={styles.link} href={`${portalBase}/consultas`}>Acompanhar solicitações</Link></Card>}
    <nav className={styles.quick} aria-label="Acessos rápidos"><Link href={`${portalBase}/consultas`}><CalendarDays size={20} aria-hidden="true" />Minhas consultas</Link><Link href={`${portalBase}/documentos`}><FileText size={20} aria-hidden="true" />Documentos e exames</Link><Link href={`${portalBase}/financeiro`}><Wallet size={20} aria-hidden="true" />Pagamentos e pacotes</Link><Link href={`${portalBase}/cadastro`}><UserRound size={20} aria-hidden="true" />Meu perfil</Link></nav>
    <div className={styles.split}><Card className={styles.panel}><h2>Documentos disponíveis</h2><p>{docs.length} documento(s) disponibilizado(s) pelos profissionais.</p><p className={styles.muted}>{docs.filter((entry) => entry.category === "prescription").length} prescrição(ões) demonstrativa(s) disponibilizada(s).</p><Link className={styles.link} href={`${portalBase}/documentos`}>Consultar documentos e receitas</Link></Card><Card className={styles.panel}><h2>Seus pagamentos</h2><p className={styles.date}>{amounts}</p><p>{charges.length} cobrança(s) com saldo em aberto.</p><Link className={styles.link} href={`${portalBase}/financeiro`}>Consultar cobranças e vencimentos</Link></Card></div>
    <Card className={styles.panel}><div className={styles.heading}><h2>Atualizações para você</h2><Link className={styles.link} href={`${portalBase}/notificacoes`}>Ver notificações</Link></div>{unread.length ? <ul className={styles.list}>{unread.slice(0, 3).map((entry) => <li className={styles.item} key={entry.id}><strong>{entry.title}</strong><p>{entry.message}</p><Link className={styles.link} href={notificationHref(entry)}>Ver atualização</Link></li>)}</ul> : <p>Você está em dia. Nenhuma atualização não lida.</p>}</Card>
    <div className={styles.split}><Card className={styles.panel}><h2>Histórico recente</h2><ul className={styles.list}>{own.filter((entry) => ["completed", "cancelled", "no-show"].includes(entry.status)).reverse().slice(0, 3).map((entry) => <li className={styles.item} key={entry.id}><strong>{shortDate(entry.date)} · {serviceById(entry.serviceId).name}</strong><p><AppointmentStatus appointment={entry} /></p><Link className={styles.link} href={`${portalBase}/consultas/${entry.id}`}>Consultar visita</Link></li>)}</ul></Card><Card className={styles.panel}><h2>Seus contatos</h2><p>{patient.email || "E-mail não informado"}</p><p>{patient.phone}</p><Link className={styles.link} href={`${portalBase}/cadastro`}>Consultar cadastro e solicitar alterações</Link><p className={styles.muted}>Para falar com a unidade: {portalPolicy.contact} · contato cenográfico, sem envio externo.</p></Card></div>
  </div>;
}

