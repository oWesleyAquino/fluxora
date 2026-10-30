"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { AppointmentStatusBadge } from "@/components/ui/status";
import { canOperatePortal } from "@/lib/portal/operations";
import type { Appointment } from "@/lib/clinic/types";

import styles from "./portal.module.css";

export function PortalReady({ children }: { children: ReactNode }) { const { ready } = useClinicData(); return ready ? children : <p role="status">Carregando seu portal…</p>; }
export function PortalReadOnlyNotice() { const { role } = useDemoSession(); return canOperatePortal(role) ? null : <p className={styles.note}>Para solicitar horários ou atualizar preferências, <Link href="/demo">escolha a experiência do paciente</Link>.</p>; }
export function AppointmentStatus({ appointment }: { appointment: Appointment }) { return <AppointmentStatusBadge status={appointment.status}/>; }
export function downloadSyntheticDocument(title: string, content: string) { const text = `DOCUMENTO FICTÍCIO — SEM VALIDADE CLÍNICA OU PROFISSIONAL.\nNão utilizar para cuidado, prescrição, comprovação ou interpretação clínica.\n\nCLÍNICA AURORA — personagens e informações sintéticos\n\n${title}\n\n${content}\n\nSem assinatura ou validade profissional.`; const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" })); const link = document.createElement("a"); link.href = url; link.download = `${title.replace(/[^\p{L}\p{N} -]/gu, "").slice(0, 60) || "documento"}-ficticio.txt`; document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url); }
