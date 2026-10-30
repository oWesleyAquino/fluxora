"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";

import { useState } from "react";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { useToast } from "@/components/ui/toast";
import { authorizedProfessional, documentCategories } from "@/lib/clinic/clinical";

import { patientById, timestampDate } from "@/lib/clinic/selectors";
import type { ClinicalDocument } from "@/lib/clinic/types";
import styles from "./clinical.module.css";
import { downloadSyntheticDocument } from "@/components/portal/shared";

export function ClinicalDocuments({ encounterId, patientId, portal = false }: { encounterId?: string; patientId?: string; portal?: boolean }) {
const { clinic, professionalById, permitted: permissionAllowed } = useClinicCatalog();

  const { data, clinical, storageError } = useClinicData();
  const { role, clinicalProfessionalId, exploring } = useDemoSession();
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const notify = useToast();
  const permitted = authorizedProfessional({ role, professionalId: clinicalProfessionalId, exploring });
  const documents = data.clinicalDocuments.filter((entry) => portal ? entry.patientId === clinic.portalPatientId && Boolean(entry.releasedAt && entry.readyAt) : permitted && entry.professionalId === clinicalProfessionalId && (!encounterId || entry.encounterId === encounterId) && (!patientId || entry.patientId === patientId));
  const preview = documents.find((entry) => entry.id === previewId);
  const record = data.encounters.find((entry) => entry.id === encounterId && entry.professionalId === clinicalProfessionalId && entry.status === "finalized");
  const events = { created: "Preparado", reviewed: "Revisado", released: "Disponibilizado ao paciente", revoked: "Disponibilização retirada" };
  function action(type: "review-document" | "release" | "revoke", documentId: string) {
    const result = clinical({ type, documentId });
    if (!result.ok) { setError(result.error ?? "Não foi possível atualizar o documento."); return; }
    setError(""); notify(type === "release" ? "Documento disponibilizado no portal do paciente vinculado." : type === "revoke" ? "Disponibilização retirada do portal." : "Documento revisado. Ainda não foi disponibilizado ao paciente.");
  }
  return <Card className={styles.panel}>
    <h2>{portal ? "Documentos disponibilizados" : "Documentos do atendimento"}</h2>
    <p className={styles.muted}>{portal ? "Somente documentos que o profissional disponibilizou para você. Notas internas e registros de sessão não são exibidos." : "Preparar, revisar e disponibilizar são etapas distintas. Os documentos não possuem assinatura ou validade clínica."}</p>
    {permitted && record && !portal && <Button variant="outline" disabled={Boolean(storageError)||!permissionAllowed("clinical.edit")} onClick={() => setCreating(true)}>Preparar documento</Button>}
    {error && <p role="alert" className="storage-error">{error}</p>}
    <ul className={styles.list}>{documents.map((entry) => <li className={styles.item} key={entry.id}><div><strong>{entry.title}</strong><p>{documentCategories[entry.category]} · {timestampDate(entry.createdAt)}</p><p className={styles.muted}>{professionalById(entry.professionalId).name}</p><Badge tone={entry.releasedAt ? "success" : "primary"}>{entry.releasedAt ? "Disponível ao paciente" : entry.readyAt ? "Revisado · interno" : "Em preparação"}</Badge></div><Button variant="outline" onClick={() => { setError(""); setPreviewId(entry.id); }}>Visualizar documento</Button></li>)}</ul>
    {!portal && permitted && <section><h3>Documentos enviados pelo paciente</h3><p className={styles.muted}>Textos sintéticos vinculados aos seus atendimentos. Não revisados clinicamente.</p><ul className={styles.list}>{data.portal.uploads.filter(upload => data.appointments.some(appointment => appointment.id === upload.appointmentId && appointment.professionalId === clinicalProfessionalId && (!patientId || appointment.patientId === patientId) && (!encounterId || data.encounters.some(encounter => encounter.id === encounterId && encounter.appointmentId === appointment.id)))).map(upload => <li key={upload.id} className={styles.item}><strong>{upload.title}</strong><p>{timestampDate(upload.createdAt)} · {upload.appointmentId}</p><details><summary>Visualizar texto sintético</summary><p className={styles.watermark}>DOCUMENTO FICTÍCIO — SEM VALIDADE CLÍNICA.</p><div className={styles.text}>{upload.content}</div><Button variant="outline" disabled={!permissionAllowed("clinical.export")} onClick={() => downloadSyntheticDocument(upload.title, upload.content)}>Baixar texto demonstrativo</Button></details></li>)}</ul></section>}
    {documents.length === 0 && <p>Nenhum documento {portal ? "disponibilizado para você" : "neste vínculo profissional"}.</p>}
    <Drawer open={Boolean(preview)} onClose={() => setPreviewId(null)} title={preview?.title ?? "Documento"} description="Clínica Aurora · pré-visualização sem assinatura profissional">
      {preview && <><p className={styles.watermark}>DOCUMENTO FICTÍCIO — SEM VALIDADE CLÍNICA. NÃO UTILIZAR PARA CUIDADO, PRESCRIÇÃO OU COMPROVAÇÃO PROFISSIONAL.</p>
        <p>{patientById(preview.patientId, data.patients).name} · {preview.patientId.toUpperCase()}</p><p>{professionalById(preview.professionalId).name} · personagem sintético</p><p>{documentCategories[preview.category]} · {timestampDate(preview.createdAt)}</p>
        {preview.filename && <p>Arquivo de texto: {preview.filename}</p>}
        <div className={styles.text}>{preview.content}</div>
        <p className={styles.note}>Sem assinatura digital ou profissional. Finalização do atendimento não equivale a assinatura ou liberação deste documento.</p>
        {!portal && <><h3>Histórico do documento</h3><ol>{preview.events.map((event, index) => <li key={index}>{events[event.action]} · {timestampDate(event.at)}</li>)}</ol>
          {error && <p role="alert" className="storage-error">{error}</p>}
          <div className={styles.actions}>{!preview.readyAt ? <Button disabled={Boolean(storageError)||!permissionAllowed("clinical.edit")} onClick={() => action("review-document", preview.id)}>Concluir revisão do documento</Button> : <Button disabled={Boolean(storageError)||!permissionAllowed("clinical.edit")} onClick={() => action(preview.releasedAt ? "revoke" : "release", preview.id)}>{preview.releasedAt ? "Retirar do portal" : "Disponibilizar ao paciente"}</Button>}</div>
        </>}
      </>}
    </Drawer>
    {record && !portal && <DocumentComposer key={creating ? "open" : "closed"} open={creating} encounterId={record.id} professionalId={record.professionalId} onClose={() => setCreating(false)} />}
  </Card>;
}

function DocumentComposer({ open, onClose, encounterId, professionalId }: { open: boolean; onClose: () => void; encounterId: string; professionalId: string }) {
const { clinic, permitted: permissionAllowed } = useClinicCatalog();

  const { clinical, storageError } = useClinicData();
  const [category, setCategory] = useState<ClinicalDocument["category"]>("guidance");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [filename, setFilename] = useState("");
  const [synthetic, setSynthetic] = useState(false);
  const [error, setError] = useState("");
  const notify = useToast();
  function close() { if ((!title && !content) || window.confirm("Descartar o documento ainda não salvo?")) onClose(); }
  return <Drawer open={open} onClose={close} title="Preparar documento" description="Conteúdo exclusivamente sintético; sem validade clínica e sem envio externo.">
    <form onSubmit={(event) => { event.preventDefault(); if (!synthetic) { setError("Confirme o uso exclusivo de conteúdo sintético."); return; } const result = clinical({ type: "document", encounterId, category, title, content, filename }); if (!result.ok) { setError(result.error ?? "Não foi possível preparar."); return; } notify("Documento preparado. Revise antes de disponibilizar ao paciente."); onClose(); }}>
      <div className={styles.stack}>
        <label className={styles.field}>Categoria<select value={category} onChange={(event) => { setCategory(event.target.value as ClinicalDocument["category"]); setFilename(""); }}>{Object.entries(documentCategories).filter(([key]) => key !== "prescription" || professionalId === clinic.doctorId).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label className={styles.field}>Título<input value={title} onChange={(event) => setTitle(event.target.value)} required minLength={3} maxLength={120} /></label>
        {category === "attachment" && <label className={styles.field}>Anexar texto sintético (.txt, até 20 KB)<input type="file" accept=".txt,text/plain" onChange={async (event) => { const file = event.target.files?.[0]; if (!file) return; if (!file.name.toLowerCase().endsWith(".txt") || file.size > 20000 || file.name.length > 120) { setError("Use um arquivo .txt sintético de até 20 KB, com nome de até 120 caracteres."); event.target.value = ""; return; } try { const text = await file.text(); if (text.length > 10000 || text.includes("\u0000")) { setError("O texto deve ter até 10.000 caracteres e não pode conter dados binários."); return; } setContent(text); setFilename(file.name); setError(""); } catch { setError("Não foi possível ler o arquivo de texto."); } }} /></label>}
        <label className={styles.field}>Conteúdo sintético<textarea rows={8} value={content} onChange={(event) => setContent(event.target.value)} required minLength={10} maxLength={10000} /><small>Até 10.000 caracteres. Não inclua dados reais ou orientações destinadas a uso clínico.</small></label>
      </div>
      {category === "prescription" && <p className={styles.watermark}>Estrutura de prescrição exclusivamente demonstrativa. Não gera medicamentos, doses, condutas ou assinatura; não possui validade profissional.</p>}
      <label className={styles.checkbox}><input type="checkbox" checked={synthetic} onChange={(event) => setSynthetic(event.target.checked)} required />Confirmo que o conteúdo e eventual arquivo são sintéticos e não serão utilizados para cuidado real.</label>
      {error && <p role="alert" className="storage-error">{error}</p>}<div className={styles.actions}><Button type="submit" disabled={Boolean(storageError)||!permissionAllowed("clinical.edit")}>Salvar documento em preparação</Button></div>
    </form>
  </Drawer>;
}

