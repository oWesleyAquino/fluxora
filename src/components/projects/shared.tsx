"use client";
import { useState, type ReactNode } from "react";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { useToast } from "@/components/ui/toast";
import type { ProjectCommand } from "@/lib/projects/types";
import type { WorkspaceRole } from "@/lib/modules";
import styles from "./projects.module.css";
export function useProjects() { const clinic = useClinicData(); const session = useDemoSession(); const notify = useToast(); const [error, setError] = useState(""); const actor = { role: session.role, professionalId: session.clinicalProfessionalId, admin: clinic.data.admin }; function run(command: ProjectCommand, message: string) { 
    const previous = "id" in command ? clinic.data.work.tasks.find(t => t.id === command.id) : undefined;
    const input = command.type === "task" ? command.input : command.type === "move" && previous ? { ...previous, stage: command.stage } : null;
    if (input?.stage === "done" && previous?.stage !== "done") {
      const checklist = input.checklist.filter(i => !i.done).length;
      const subtasks = input.subtasks.filter(i => !i.done).length;
      if (checklist + subtasks > 0 && !window.confirm(`Concluir com ${checklist} item(ns) de checklist e ${subtasks} subtarefa(s) pendente(s)? Os itens permanecerão abertos e a conclusão será registrada no histórico.`)) return false;
    }
    const result = clinic.projects(command); if (!result.ok) {
    setError(result.error ?? "Não foi possível salvar. Revise os dados e tente novamente.");
    return false;
} setError(""); notify(message); return true; } return { ...clinic, work: clinic.data.work, actor, session, run, error }; }
export const projectBase = (role: WorkspaceRole) => `/workspace/${({ doctor: "medico", reception: "recepcao", finance: "financeiro" })[role]}/projetos`;
export function ErrorNotice({ error }: {
    error: string | null;
}) { return error ? <p className={styles.error} role="alert">{error}</p> : null; }
export function Field({ label, children }: {
    label: string;
    children: ReactNode;
}) { return <label className={styles.field}><span>{label}</span>{children}</label>; }
export function Completion({ items, label }: {
    items: {
        done: boolean;
    }[];
    label: string;
}) { const done = items.filter(i => i.done).length; return <span className={styles.progress}><span>{label}: {done}/{items.length}</span><progress aria-label={label} max={items.length || 1} value={done}/></span>; }
export function downloadAdminText(title: string, content: string) { const text = `ARQUIVO ADMINISTRATIVO FICTÍCIO — CLÍNICA AURORA\nSEM VALIDADE CLÍNICA, FISCAL OU PROFISSIONAL.\nConteúdo exclusivamente sintético; não utilizar em operações reais.\n\n${title}\n\n${content}`; const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" })); const link = document.createElement("a"); link.href = url; link.download = `${title.replace(/[^\p{L}\p{N} -]/gu, "").slice(0, 60) || "anexo"}-ficticio.txt`; document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url); }
