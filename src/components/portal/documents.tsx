"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import { useState } from "react";
import Link from "next/link";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

import { timestampDate, shortDate } from "@/lib/clinic/selectors";
import { documentCategories } from "@/lib/clinic/clinical";
import { portalBase } from "@/lib/portal/notifications";
import { PortalReady, downloadSyntheticDocument } from "./shared";
import styles from "./portal.module.css";
export function PortalDocuments({ id }: {
    id?: string;
}) { return <PortalReady><Documents key={id ?? "list"} id={id}/></PortalReady>; }
function Documents({ id }: {
    id?: string;
}) {
const { clinic, professionalById, serviceById } = useClinicCatalog();

    const { data, portal, storageError } = useClinicData();
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState("");
    const [title, setTitle] = useState("");
    const [appointmentId, setAppointment] = useState("");
    const [file, setFile] = useState<{
        name: string;
        content: string;
    } | null>(null);
    const [synthetic, setSynthetic] = useState(false);
    const [error, setError] = useState("");
    const notify = useToast();
    const own = data.appointments.filter(e => e.patientId === clinic.portalPatientId);
    const documents = [...data.clinicalDocuments.filter(d => d.patientId === clinic.portalPatientId && d.readyAt && d.releasedAt).map(d => ({ ...d, appointmentId: data.encounters.find(e => e.id === d.encounterId)?.appointmentId ?? "", professional: professionalById(d.professionalId).name, categoryLabel: documentCategories[d.category] })), ...data.portal.uploads.filter(d => d.patientId === clinic.portalPatientId).map(d => ({ ...d, category: "upload", professional: "Enviado pelo paciente · sem revisão clínica", categoryLabel: "Documentos enviados pelo paciente" }))];
    const doc = documents.find(d => d.id === id);
    if (id)
        return <div className={styles.stack}><Link className={styles.link} href={`${portalBase}/documentos`}>Voltar aos documentos</Link><Card className={styles.panel}>{doc ? <><h1>{doc.title}</h1><p className={styles.watermark}>DOCUMENTO FICTÍCIO — SEM VALIDADE CLÍNICA OU PROFISSIONAL. Não utilizar para cuidado, prescrição ou comprovação.</p><p>Ana Martins · {doc.patientId} · {doc.professional}</p><p>{doc.categoryLabel} · {timestampDate(doc.createdAt)}</p><p>Consulta vinculada: {doc.appointmentId}</p><div className={styles.text}>{doc.content}</div><div className={styles.actions}><Button onClick={() => downloadSyntheticDocument(doc.title, `Paciente sintético: Ana Martins (${doc.patientId})\nConsulta: ${doc.appointmentId}\nResponsável: ${doc.professional}\nData: ${timestampDate(doc.createdAt)}\n\n${doc.content}`)}>Baixar documento demonstrativo</Button></div></> : <><h1>Documento indisponível</h1><p>Este documento não foi disponibilizado para você ou teve sua disponibilidade retirada. Consulte a clínica.</p></>}</Card></div>;
    const filtered = documents.filter(d => (!category || d.category === category) && `${d.title} ${d.professional}`.toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR")));
    return <div className={styles.stack}><div className="page-heading"><div><h1>Meus documentos</h1><p>Somente documentos próprios explicitamente disponibilizados. Anotações clínicas internas não são exibidas.</p></div></div><Card className={styles.panel}><div className={styles.fields}><label className={styles.field}>Buscar documento<input value={query} onChange={e => setQuery(e.target.value)}/></label><label className={styles.field}>Categoria<select value={category} onChange={e => setCategory(e.target.value)}><option value="">Todas</option>{Object.entries(documentCategories).map(([k, v]) => <option value={k} key={k}>{v}</option>)}<option value="upload">Documentos enviados pelo paciente</option></select></label></div><ul className={styles.list}>{filtered.map(d => <li key={d.id} className={styles.item}><h2>{d.title}</h2><p>{d.categoryLabel} · {timestampDate(d.createdAt)}</p><p>{d.professional}</p><p>{d.category === "upload" ? "Recebido na sessão demonstrativa" : "Disponível para consulta"}</p><Link className={styles.link} href={`${portalBase}/documentos/${d.id}`}>Visualizar documento</Link></li>)}</ul>{!filtered.length && <p>Nenhum documento disponibilizado neste filtro. Documentos em preparação permanecem internos até a liberação do profissional.</p>}</Card><Card className={styles.panel}><h2>Enviar documento sintético</h2><p>Somente texto .txt, até 20 KB e 10.000 caracteres. O arquivo fica nesta aba, sem interpretação, validação clínica ou envio externo.</p><form onSubmit={e => { e.preventDefault(); if (!file) {
        setError("Selecione um arquivo de texto sintético.");
        return;
    } const r = portal({ type: "upload", appointmentId, title, filename: file.name, content: file.content, synthetic }); if (!r.ok) {
        setError(r.error ?? "Não foi possível receber o arquivo.");
        return;
    } setError(""); setTitle(""); setFile(null); setSynthetic(false); e.currentTarget.reset(); notify("Documento sintético recebido nesta aba."); }}><div className={styles.fields}><label className={styles.field}>Título do documento<input required minLength={3} maxLength={120} value={title} onChange={e => setTitle(e.target.value)}/></label><label className={styles.field}>Consulta relacionada<select required value={appointmentId} onChange={e => setAppointment(e.target.value)}><option value="">Selecione uma consulta própria</option>{own.map(a => <option key={a.id} value={a.id}>{shortDate(a.date)} · {serviceById(a.serviceId).name}</option>)}</select></label><label className={styles.field}>Arquivo sintético<input type="file" accept=".txt,text/plain" onChange={async (e) => { setFile(null); const f = e.target.files?.[0]; if (!f)
        return; if (f.size > 20000 || !f.name.toLowerCase().endsWith(".txt")) {
        setError("Use arquivo .txt com até 20 KB.");
        return;
    } try {
        const content = await f.text();
        if (content.length < 10 || content.length > 10000 || content.includes("\u0000")) {
            setError("Use texto com 10 a 10.000 caracteres, sem conteúdo binário.");
            return;
        }
        setError("");
        setFile({ name: f.name, content });
    }
    catch {
        setError("Não foi possível ler o arquivo.");
    } }}/></label></div><label className={styles.checkbox}><input type="checkbox" required checked={synthetic} onChange={e => setSynthetic(e.target.checked)}/>Confirmo que o arquivo contém somente dados fictícios e não será utilizado para cuidado real.</label>{error && <p role="alert" className={styles.error}>{error}</p>}<Button type="submit" disabled={Boolean(storageError)}>Enviar documento demonstrativo</Button></form></Card></div>;
}
