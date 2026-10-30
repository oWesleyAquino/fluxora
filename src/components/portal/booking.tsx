"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";

import { dateLabel, money } from "@/lib/clinic/selectors";
import type { Appointment } from "@/lib/clinic/types";
import { portalBase } from "@/lib/portal/notifications";
import { portalSlots, bookingInput } from "@/lib/portal/operations";
import { PortalReady, PortalReadOnlyNotice } from "./shared";
import styles from "./portal.module.css";
export function PortalBookingFlow({ appointment, onSaved }: {
    appointment?: Appointment;
    onSaved?: () => void;
}) { return <PortalReady><Booking appointment={appointment} onSaved={onSaved}/></PortalReady>; }
function Booking({ appointment, onSaved }: {
    appointment?: Appointment;
    onSaved?: () => void;
}) {
const { professionalById, clinic, services, professionals, admin } = useClinicCatalog();

    const { data, portal, storageError } = useClinicData();
    const notify = useToast();
    const [step, setStep] = useState(appointment ? 2 : 0);
    const [specialty, setSpecialty] = useState(appointment ? professionalById(appointment.professionalId).specialty : "");
    const [serviceId, setService] = useState(appointment?.serviceId ?? "");
    const [professionalId, setProfessional] = useState(appointment?.professionalId ?? "");
    const [date, setDate] = useState(appointment?.date ?? clinic.referenceDate);
    const [time, setTime] = useState("");
    const [unitId,setUnit]=useState(appointment?.unitId??"");
    const [error, setError] = useState("");
    const [resultId, setResultId] = useState("");
    const service = services.find(s => s.id === serviceId);
    const slots = portalSlots(data, serviceId, professionalId, date, appointment?.id, unitId||undefined);
    const selectedUnit=admin.units.find(u=>u.id===(unitId||service?.unitIds[0]));
    const resolved=bookingInput(data,{serviceId,professionalId,date,time,unitId:unitId||undefined},appointment?.id);
    const names = ["Serviço", "Profissional", "Data e horário", "Revisão", "Resultado"];
    const heading = useRef<HTMLHeadingElement>(null);
    const firstRender = useRef(true);
    useEffect(() => { if (firstRender.current) {
        firstRender.current = false;
        return;
    } heading.current?.focus(); }, [step]);
    function next() { setError(""); if (step === 0 && !service) {
        setError("Escolha uma especialidade e um tipo de atendimento.");
        return;
    } if (step === 2 && !slots.includes(time)) {
        setError("Escolha um horário disponível.");
        return;
    } setStep(step + 1); }
    function submit() { const input = { serviceId, professionalId, date, time, unitId:unitId||undefined }; const r = portal(appointment ? { type: "reschedule", id: appointment.id, input } : { type: "book", input }); if (!r.ok) {
        setError(r.error ?? "Não foi possível registrar. Seus dados foram preservados.");
        return;
    } setResultId(r.appointmentId ?? ""); setStep(4); notify("Solicitação recebida na agenda da recepção. Aguarde confirmação."); }
    return <div className={styles.stack}><div className="page-heading"><div><h1>{appointment ? "Solicitar reagendamento" : "Agendar consulta"}</h1><p>Escolha seu horário. A recepção confirmará sua solicitação.</p></div></div><Card className={styles.panel}><ol className={styles.steps}>{names.map((name, i) => <li key={name} aria-current={i === step ? "step" : undefined}>{i + 1}. {name}</li>)}</ol><h2 ref={heading} tabIndex={-1}>{names[step]}</h2><PortalReadOnlyNotice />
 {step === 0 && <div className={styles.fields}><label className={styles.field}>Especialidade<select aria-label="Especialidade" value={specialty} onChange={e => { setSpecialty(e.target.value); setService(""); setProfessional(""); setTime(""); }}><option value="">Selecione</option>{[...new Set(professionals.filter(p=>p.active).map(p=>p.specialty))].map(s=><option key={s}>{s}</option>)}</select></label><label className={styles.field}>Tipo de atendimento<select aria-label="Tipo de atendimento" value={serviceId} onChange={e => { setService(e.target.value); setProfessional(""); setTime(""); }}><option value="">Selecione</option>{services.filter(s => s.active && s.online && s.professionalIds.some(id=>professionals.some(p=>p.id===id&&p.active&&p.specialty===specialty))).map(s => <option key={s.id} value={s.id}>{s.name} · {s.duration} minutos</option>)}</select></label></div>}
 {step === 1 && service && <><label className={styles.field}>Profissional<select aria-label="Profissional do agendamento" value={professionalId} onChange={e => { setProfessional(e.target.value); setTime(""); }}><option value="">Qualquer profissional disponível</option>{professionals.filter(p => p.active && service.professionalIds.includes(p.id)).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><p>A escolha considera os profissionais ativos vinculados ao serviço. Na revisão, confira quem foi selecionado para o horário.</p></>}
 {step === 2 && <><label className={styles.field}>Unidade<select aria-label="Unidade da consulta" value={unitId||service?.unitIds[0]||""} onChange={e=>{setUnit(e.target.value);setTime("");}}>{admin.units.filter(u=>u.active&&service?.unitIds.includes(u.id)).map(u=><option value={u.id} key={u.id}>{u.name}</option>)}</select></label><label className={styles.field}>Data da consulta<input type="date" min={clinic.referenceDate} max="2027-12-31" value={date} onChange={e => { setDate(e.target.value); setTime(""); }}/></label><Calendar date={date} onSelect={d => { setDate(d); setTime(""); }}/><p>{selectedUnit?.name??"Unidade indisponível"} · {service?.duration} minutos · {service?.modality==="remote"?"atendimento remoto, sem sala física":"atendimento presencial"}</p><h3>Horários disponíveis</h3><div className={styles.slots}>{slots.map(t => <Button key={t} variant={t === time ? "primary" : "outline"} aria-pressed={t === time} onClick={() => setTime(t)}>{t}</Button>)}</div>{!slots.length && <p role="status">Nenhum horário disponível nesta data. Escolha outro dia útil.</p>}</>}
 {step === 3 && service && <><dl className={styles.meta}><div><dt>Serviço</dt><dd>{service.name}</dd></div><div><dt>Profissional</dt><dd>{resolved?professionalById(resolved.professionalId).name:"Horário indisponível; volte e escolha outro"}</dd></div><div><dt>Data e horário</dt><dd>{dateLabel(date)} às {time}</dd></div><div><dt>Unidade</dt><dd>{selectedUnit?.name??"Unidade indisponível"} · {selectedUnit?.address}</dd></div><div><dt>Duração e valor de referência</dt><dd>{service.duration} minutos · {money(service.amountCents)}</dd></div></dl><p className={styles.note}>Requer aprovação administrativa. Nenhuma cobrança é criada automaticamente. Os valores e condições finais devem ser conferidos com a recepção. Ao solicitar reagendamento, o horário anterior será substituído por uma solicitação no novo horário.</p></>}
 {step === 4 && <><h3>Solicitação recebida</h3><p>Seu horário ainda não está confirmado. Acompanhe a situação em Consultas e nas notificações.</p><Link className={styles.link} href={`${portalBase}/consultas/${resultId}`}>Acompanhar consulta</Link>{onSaved && <Button variant="outline" onClick={onSaved}>Voltar aos detalhes</Button>}</>}
 {error && <p role="alert" className={styles.error}>{error}</p>}{step < 4 && <div className={styles.actions}>{step > (appointment ? 2 : 0) && <Button variant="outline" onClick={() => setStep(step - 1)}>Voltar</Button>}{step < 3 ? <Button onClick={next}>Continuar</Button> : <Button disabled={Boolean(storageError)} onClick={submit}>{appointment ? "Confirmar solicitação de reagendamento" : "Enviar solicitação"}</Button>}</div>}</Card></div>;
}
function Calendar({ date, onSelect }: {
    date: string;
    onSelect: (date: string) => void;
}) {
const { clinic, admin } = useClinicCatalog();

    const [month, setMonth] = useState((date || clinic.referenceDate).slice(0, 7));
    const start = new Date(`${month}-01T12:00:00Z`);
    const days = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate();
    function move(delta: number) { const d = new Date(start); d.setUTCMonth(d.getUTCMonth() + delta); const m = d.toISOString().slice(0, 7); if (m >= clinic.referenceDate.slice(0, 7) && m <= "2027-12")
        setMonth(m); }
    return <div className={styles.calendar} aria-label="Calendário de consultas"><div className={styles.calendarHead}><Button variant="outline" aria-label="Mês anterior" disabled={month <= clinic.referenceDate.slice(0, 7)} onClick={() => move(-1)}>‹</Button><strong>{new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(start)}</strong><Button variant="outline" aria-label="Próximo mês" disabled={month >= "2027-12"} onClick={() => move(1)}>›</Button></div><div className={styles.days}>{["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(d => <span key={d}>{d}</span>)}{Array.from({ length: start.getUTCDay() }, (_, i) => <span key={`empty-${i}`}/>)}{Array.from({ length: days }, (_, i) => { const d = `${month}-${String(i + 1).padStart(2, "0")}`; const day = new Date(`${d}T12:00:00Z`).getUTCDay(); return <Button key={d} variant={d === date ? "primary" : "ghost"} aria-label={dateLabel(d)} aria-pressed={d === date} disabled={d < clinic.referenceDate || !admin.organization.hours.some(p=>p.days.includes(day))} onClick={() => onSelect(d)}>{i + 1}</Button>; })}</div></div>;
}
