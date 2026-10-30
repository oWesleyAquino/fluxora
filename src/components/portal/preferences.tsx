"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import { useState } from "react";
import Link from "next/link";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { timestampDate } from "@/lib/clinic/selectors";
import { notificationHref } from "@/lib/portal/notifications";

import { useUnsavedChanges } from "@/components/finance/shared";
import { PortalReady } from "./shared";
import styles from "./portal.module.css";
export function PortalNotifications() { return <PortalReady><Notifications /></PortalReady>; }
function Notifications() { const { data, portal, storageError } = useClinicData(); const [unread, setUnread] = useState(false); const [error, setError] = useState(""); const notify = useToast(); const notices = data.portal.notifications.filter(n => n.patientId === "pat-ana" && (!unread || !n.readAt)); function read(id: string) { const r = portal({ type: "read", id }); if (!r.ok)
    setError(r.error ?? "Não foi possível salvar.");
else {
    setError("");
    notify("Notificações marcadas como lidas.");
} } return <div className={styles.stack}><h1>Notificações</h1><Card className={styles.panel}><p>Atualizações administrativas desta aba. Não há envio real de mensagens.</p><label className={styles.checkbox}><input type="checkbox" checked={unread} onChange={e => setUnread(e.target.checked)}/>Somente não lidas</label><Button variant="outline" disabled={Boolean(storageError) || !data.portal.notifications.some(n => !n.readAt)} onClick={() => read("all")}>Marcar todas como lidas</Button>{error && <p role="alert">{error}</p>}<ul className={styles.list}>{notices.map(n => <li className={`${styles.item} ${!n.readAt ? styles.unread : ""}`} key={n.id}><strong>{n.title}</strong><p>{n.message}</p><p className={styles.muted}>{timestampDate(n.at)} · {n.readAt ? "Lida" : "Não lida"}</p><div className={styles.actions}><Link className={styles.link} href={notificationHref(n)}>Ver atualização</Link>{!n.readAt && <Button variant="outline" disabled={Boolean(storageError)} onClick={() => read(n.id)}>Marcar como lida</Button>}</div></li>)}</ul>{!notices.length && <p>Nenhuma notificação neste filtro.</p>}</Card></div>; }
export function PortalPreferences() { const { data } = useClinicData(); return <Preferences key={JSON.stringify(data.portal.preferences)}/>; }
function Preferences() {const {portalPolicy}=useClinicCatalog(); const { data, portal, storageError } = useClinicData(); const [input, setInput] = useState(data.portal.preferences); const [error, setError] = useState(""); const notify = useToast(); const dirty = JSON.stringify(input) !== JSON.stringify(data.portal.preferences); useUnsavedChanges(dirty); return <Card className={styles.panel}><h2>Preferências e privacidade</h2><Link className={styles.link} href="/portal/paciente/configuracoes">Configurações pessoais e tema</Link><p>{portalPolicy.unit} · {portalPolicy.address}</p><p>Preferências locais, sem envio de mensagens. A identidade do cadastro é preservada; alterações de nome ou nascimento exigem contato com a clínica.</p><form onSubmit={e => { e.preventDefault(); const r = portal({ type: "preferences", input }); if (!r.ok)
    setError(r.error ?? "Não foi possível salvar.");
else
    notify("Preferências salvas nesta aba."); }}><label className={styles.field}>Canal de comunicação preferido<select value={input.channel} onChange={e => setInput({ ...input, channel: e.target.value as typeof input.channel })}><option value="email">E-mail</option><option value="phone">Telefone</option><option value="none">Sem contato proativo</option></select></label>{([['appointmentUpdates', 'Receber atualizações de consultas'], ['financialUpdates', 'Receber atualizações financeiras'], ['hideAmounts', 'Ocultar valores nos resumos do portal']] as const).map(([key, label]) => <label className={styles.checkbox} key={key}><input type="checkbox" checked={input[key]} onChange={e => setInput({ ...input, [key]: e.target.checked })}/>{label}</label>)}{dirty && <p role="status">Alterações ainda não salvas.</p>}{error && <p role="alert">{error}</p>}<Button type="submit" disabled={Boolean(storageError) || !dirty}>Salvar preferências</Button></form><p className={styles.muted}>Os dados sintéticos são públicos no navegador. Este controle de exibição não constitui proteção de dados. Reiniciar a demonstração restaura as preferências e registros da aba.</p></Card>; }
