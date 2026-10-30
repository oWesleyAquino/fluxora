"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useUnsavedChanges } from "@/components/finance/shared";

import type { AdminAttachment, CheckItem, Subtask } from "@/lib/projects/types";
import { timestampDate } from "@/lib/clinic/selectors";
import { Completion, ErrorNotice, Field, downloadAdminText, useProjects } from "./shared";
import styles from "./projects.module.css";
export function PeoplePicker({ label, value, onChange, disabled = false }: {
    label: string;
    value: string[];
    onChange: (value: string[]) => void;
    disabled?: boolean;
}) {
const { collaborators } = useClinicCatalog();
 return <fieldset className={styles.people} disabled={disabled}><legend>{label}</legend>{collaborators().map(p => <label className={styles.checkbox} key={p.id}><input type="checkbox" checked={value.includes(p.id)} onChange={e => onChange(e.target.checked ? [...value, p.id] : value.filter(id => id !== p.id))}/>{p.name}</label>)}</fieldset>; }
export function ChecklistEditor({ label, items, onChange, disabled = false, subtasks = false }: {
    label: string;
    items: (CheckItem | Subtask)[];
    onChange: (items: (CheckItem | Subtask)[]) => void;
    disabled?: boolean;
    subtasks?: boolean;
}) {
const { collaborators } = useClinicCatalog();

    const [title, setTitle] = useState("");
    function move(index: number, delta: number) { const next = [...items]; [next[index], next[index + delta]] = [next[index + delta], next[index]]; onChange(next); }
    return <section><h3>{label}</h3><Completion label={`Progresso de ${label.toLocaleLowerCase("pt-BR")}`} items={items}/><ol className={styles.list}>{items.map((item, i) => <li className={styles.checkRow} key={item.id}><input type="checkbox" aria-label={`Concluir ${item.title}`} checked={item.done} disabled={disabled} onChange={e => onChange(items.map(t => t.id === item.id ? { ...t, done: e.target.checked } : t))}/><div className={styles.stack}><Field label={`Título de ${label.toLowerCase()} ${i + 1}`}><input value={item.title} disabled={disabled} maxLength={120} onChange={e => onChange(items.map(t => t.id === item.id ? { ...t, title: e.target.value } : t))}/></Field>{subtasks && "assigneeId" in item && <Field label={`Responsável pela subtarefa ${i + 1}`}><select disabled={disabled} value={item.assigneeId ?? ""} onChange={e => onChange(items.map(t => t.id === item.id ? { ...t, assigneeId: e.target.value || null } : t))}><option value="">Setor da tarefa</option>{collaborators().map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>}</div><div className={styles.actions}><Button type="button" variant="ghost" disabled={disabled || i === 0} aria-label={`Subir ${item.title}`} onClick={() => move(i, -1)}>↑</Button><Button type="button" variant="ghost" disabled={disabled || i === items.length - 1} aria-label={`Descer ${item.title}`} onClick={() => move(i, 1)}>↓</Button><Button type="button" variant="ghost" disabled={disabled} onClick={() => { if (window.confirm(`Remover “${item.title}” de ${label.toLowerCase()}? A alteração só será aplicada ao salvar.`))
        onChange(items.filter(t => t.id !== item.id)); }}>Remover item</Button></div></li>)}</ol>{!items.length && <p className={styles.muted}>Nenhum item cadastrado.</p>}{!disabled && <div className={styles.actions}><Field label={`Novo item de ${label.toLowerCase()}`}><input value={title} minLength={3} maxLength={120} onChange={e => setTitle(e.target.value)}/></Field><Button type="button" variant="outline" disabled={title.trim().length < 3 || items.length >= 50} onClick={() => { onChange([...items, { id: `item-${Date.now()}-${items.length}`, title: title.trim(), done: false, ...(subtasks ? { assigneeId: null } : {}) }]); setTitle(""); }}>Adicionar {subtasks ? "subtarefa" : "item"}</Button></div>}</section>;
}
export function Attachments({ projectId, taskId, items, editable, blocked = false, onDirtyChange }: {
    projectId: string;
    taskId?: string;
    items: AdminAttachment[];
    editable: boolean;
    blocked?: boolean;
    onDirtyChange?: (dirty: boolean) => void;
}) {
const { collaboratorName } = useClinicCatalog();

    const { run, error, storageError } = useProjects();
    const [title, setTitle] = useState("");
    const [file, setFile] = useState<{
        filename: string;
        content: string;
    } | null>(null);
    const [synthetic, setSynthetic] = useState(false);
    const [fileError, setFileError] = useState("");
    const dirty = Boolean(title || file);
    useUnsavedChanges(dirty);
    return <section className={styles.stack}><h3>Anexos administrativos</h3><ul className={styles.list}>{items.map(item => <li className={styles.item} key={item.id}><strong>{item.title}</strong><p className={styles.muted}>{item.filename} · {collaboratorName(item.authorId)} · {timestampDate(item.at)}</p><details><summary>Visualizar texto administrativo</summary><p className={styles.note}>Arquivo fictício, sem validade clínica, fiscal ou profissional.</p><div className={styles.text}>{item.content}</div></details><div className={styles.actions}><Button type="button" variant="outline" onClick={() => downloadAdminText(item.title, item.content)}>Baixar anexo fictício</Button>{editable && <Button type="button" variant="ghost" disabled={blocked || Boolean(storageError)} onClick={() => { if (window.confirm(`Remover o anexo “${item.title}”? O evento será preservado no histórico.`))
        run({ type: "remove-attachment", projectId, taskId, attachmentId: item.id }, "Anexo removido; histórico preservado."); }}>Remover anexo</Button>}</div></li>)}</ul>{!items.length && <p className={styles.muted}>Nenhum anexo administrativo.</p>}{editable && <form className={styles.stack} onSubmit={e => { e.preventDefault(); if (!file) {
        setFileError("Selecione um arquivo de texto sintético.");
        return;
    } if (run({ type: "attachment", projectId, taskId, ...file, title, synthetic }, "Anexo administrativo salvo nesta aba.")) {
        setTitle("");
        setFile(null);
        setSynthetic(false);
        setFileError("");
        onDirtyChange?.(false);
        e.currentTarget.reset();
    } }}><p className={styles.muted}>Somente .txt sintético, até 20 KB/10.000 caracteres. Não inclua dados pessoais, conteúdo clínico ou documentos reais.</p>{blocked && <p className={styles.note}>Salve ou descarte a edição da tarefa antes de alterar anexos.</p>}<Field label="Título do anexo"><input value={title} required minLength={3} maxLength={120} disabled={blocked} onChange={e => { setTitle(e.target.value); onDirtyChange?.(Boolean(e.target.value || file)); }}/></Field><Field label="Arquivo administrativo sintético"><input type="file" accept=".txt,text/plain" disabled={blocked} onChange={async (e) => { setFile(null); onDirtyChange?.(Boolean(title)); const f = e.target.files?.[0]; if (!f)
        return; if (f.size > 20000 || !f.name.toLowerCase().endsWith(".txt")) {
        setFileError("Use arquivo .txt com até 20 KB.");
        return;
    } try {
        const content = await f.text();
        if (content.length < 10 || content.length > 10000 || content.includes("\u0000")) {
            setFileError("Use texto de 10 a 10.000 caracteres, sem conteúdo binário.");
            return;
        }
        setFile({ filename: f.name, content });
        onDirtyChange?.(true);
        setFileError("");
    }
    catch {
        setFileError("Não foi possível ler o arquivo.");
    } }}/></Field><label className={styles.checkbox}><input type="checkbox" required checked={synthetic} disabled={blocked} onChange={e => setSynthetic(e.target.checked)}/>Confirmo o uso exclusivo de conteúdo sintético e administrativo.</label><ErrorNotice error={fileError || error}/><div className={styles.actions}>{dirty && <Button type="button" variant="ghost" onClick={e => { if (window.confirm("Descartar o anexo ainda não enviado?")) {
        setTitle("");
        setFile(null);
        setSynthetic(false);
        onDirtyChange?.(false);
        e.currentTarget.form?.reset();
    } }}>Descartar anexo não enviado</Button>}<Button type="submit" disabled={blocked || Boolean(storageError)}>Anexar texto sintético</Button></div></form>}</section>;
}
