"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import { useState } from "react";
import Link from "next/link";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { useToast } from "@/components/ui/toast";

import { dateLabel, sortAppointments, timestampDate, timeRange } from "@/lib/clinic/selectors";
import { portalBase } from "@/lib/portal/notifications";
import { portalChangeRestriction } from "@/lib/portal/operations";
import { AppointmentStatus, PortalReady, PortalReadOnlyNotice } from "./shared";
import { PortalBookingFlow } from "./booking";
import styles from "./portal.module.css";
export function PortalConsultations() { return <PortalReady><Consultations /></PortalReady>; }
function Consultations() {
const { clinic, professionalById, serviceById, professionals, roomById, unitFor } = useClinicCatalog();

    const { data } = useClinicData();
    const [query, setQuery] = useState("");
    const [status, setStatus] = useState("");
    const [specialty, setSpecialty] = useState("");
    const [from, setFrom] = useState("");
    const [until, setUntil] = useState("");
    const entries = sortAppointments(data.appointments.filter(e => e.patientId === clinic.portalPatientId && (!status || e.status === status || status === "past" && ["completed", "no-show"].includes(e.status) || status === "future" && ["scheduled", "confirmed", "arrived"].includes(e.status) && `${e.date}T${e.time}` >= `${clinic.referenceDate}T${clinic.referenceTime}`) && (!specialty || professionalById(e.professionalId).specialty === specialty) && (!from || e.date >= from) && (!until || e.date <= until) && `${serviceById(e.serviceId).name} ${professionalById(e.professionalId).name}`.toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR"))));
    return <div className={styles.stack}><div className="page-heading"><div><h1>Minhas consultas</h1><p>Acompanhe solicitações e seu histórico de visitas.</p></div><Button asChild><Link href={`${portalBase}/agendar`}>Agendar consulta</Link></Button></div><Card className={styles.panel}><div className={styles.fields}><label className={styles.field}>Buscar consulta<input value={query} onChange={e => setQuery(e.target.value)}/></label><label className={styles.field}>Situação<select value={status} onChange={e => setStatus(e.target.value)}>{[["", "Todas"], ["future", "Próximas consultas"], ["past", "Consultas anteriores"], ["requested", "Aguardando confirmação"], ["cancelled", "Canceladas"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label><label className={styles.field}>Especialidade<select value={specialty} onChange={e => setSpecialty(e.target.value)}><option value="">Todas</option>{professionals.map(p => <option key={p.id}>{p.specialty}</option>)}</select></label><label className={styles.field}>De<input type="date" value={from} onChange={e => setFrom(e.target.value)}/></label><label className={styles.field}>Até<input type="date" value={until} onChange={e => setUntil(e.target.value)}/></label></div><p role="status">{entries.length} consulta(s) encontrada(s).</p><ul className={styles.list}>{entries.map(e => <li className={styles.item} key={e.id}><AppointmentStatus appointment={e}/><h2>{dateLabel(e.date)} · {timeRange(e)}</h2><p>{serviceById(e.serviceId).name} · {professionalById(e.professionalId).name}</p><p>{unitFor(e)?.name??"Unidade indisponível"} · {roomById(e.roomId).name}</p><Link className={styles.link} href={`${portalBase}/consultas/${e.id}`}>Ver consulta</Link></li>)}</ul>{!entries.length && <p>Nenhuma consulta neste filtro. Você pode ajustar a busca ou agendar uma nova visita.</p>}</Card></div>;
}
export function PortalConsultation({ id }: {
    id: string;
}) { return <PortalReady><Consultation key={id} id={id}/></PortalReady>; }
function Consultation({ id }: {
    id: string;
}) {
const { clinic, serviceById, professionalById, roomById, portalPolicy, unitFor } = useClinicCatalog();

    const { data, portal, storageError } = useClinicData();
    const [cancel, setCancel] = useState(false);
    const [reschedule, setReschedule] = useState(false);
    const [error, setError] = useState("");
    const notify = useToast();
    const entry = data.appointments.find(e => e.id === id && e.patientId === clinic.portalPatientId);
    if (!entry)
        return <Card className={styles.panel}><h1>Consulta indisponível</h1><p>Não encontramos essa consulta para o paciente desta demonstração.</p><Link href={`${portalBase}/consultas`}>Voltar às consultas</Link></Card>;
    const restriction = portalChangeRestriction(data, entry);
    if (reschedule)
        return <><Button variant="ghost" onClick={() => setReschedule(false)}>Voltar à consulta</Button><PortalBookingFlow appointment={entry} onSaved={() => setReschedule(false)}/></>;
    return <div className={styles.stack}><Link className={styles.link} href={`${portalBase}/consultas`}>Voltar às consultas</Link><Card className={styles.panel}><h1>Detalhes da consulta</h1><AppointmentStatus appointment={entry}/><p className={styles.date}>{dateLabel(entry.date, true)} · {timeRange(entry)}</p><h2>{serviceById(entry.serviceId).name}</h2><p>{professionalById(entry.professionalId).name} · {professionalById(entry.professionalId).specialty}</p><p>{unitFor(entry)?.name??"Unidade indisponível"} · {roomById(entry.roomId).name}</p><p>{unitFor(entry)?.address??portalPolicy.address} · duração: {entry.duration} minutos</p>{entry.status === "requested" && <p className={styles.note}>Solicitação recebida. Aguarde a confirmação da recepção antes de considerar a consulta confirmada.</p>}<h3>Orientações de chegada</h3><p>Procure a recepção para confirmar a sala. Não há preparo clínico específico disponibilizado para esta consulta.</p><PortalReadOnlyNotice />{restriction ? <p className={styles.note}>{restriction} Contato cenográfico: {portalPolicy.contact}.</p> : <><p>Política demonstrativa: alterações de consultas confirmadas ou agendadas com pelo menos 24 horas de antecedência. Reagendamentos dependem de confirmação.</p><div className={styles.actions}><Button variant="outline" onClick={() => setReschedule(true)}>Solicitar reagendamento</Button><Button variant="ghost" onClick={() => setCancel(true)}>Cancelar consulta</Button></div></>}<Link className={styles.link} href={`${portalBase}/documentos`}>Consultar documentos disponibilizados</Link><h3>Histórico administrativo</h3><ol>{data.activities.filter(e => e.appointmentId === id).map(e => <li key={e.id}>{e.message} · {timestampDate(e.at)}</li>)}</ol></Card><Drawer open={cancel} onClose={() => setCancel(false)} title="Cancelar esta consulta?" description="O cancelamento será registrado na agenda compartilhada e preservado no histórico."><p>{dateLabel(entry.date)} às {entry.time} · {professionalById(entry.professionalId).name}</p><p>Cobranças vinculadas não são canceladas automaticamente; eventuais condições devem ser analisadas pela recepção.</p>{error && <p role="alert">{error}</p>}<div className={styles.actions}><Button disabled={Boolean(storageError)} onClick={() => { const r = portal({ type: "cancel", id }); if (!r.ok) {
        setError(r.error ?? "Não foi possível cancelar.");
        return;
    } setCancel(false); notify("Consulta cancelada na agenda compartilhada."); }}>Confirmar cancelamento</Button><Button variant="outline" onClick={() => setCancel(false)}>Manter consulta</Button></div></Drawer></div>;
}
