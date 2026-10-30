"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";
import Link from "next/link";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { canReadEncounter } from "@/lib/clinic/clinical";
import { shortDate, timestampDate } from "@/lib/clinic/selectors";
import { encounterPath } from "./clinical-workspace";
import styles from "./clinical.module.css";

export function ClinicalHistory({ patientId, excludeId }: { patientId: string; excludeId?: string }) {
const { professionalById } = useClinicCatalog();

  const { data } = useClinicData();
  const { role, clinicalProfessionalId, exploring } = useDemoSession();
  const records = data.encounters.filter((entry) => entry.patientId === patientId && entry.id !== excludeId && canReadEncounter({ role, professionalId: clinicalProfessionalId, exploring }, entry))
    .sort((a, b) => { const first = data.appointments.find((entry) => entry.id === a.appointmentId)!; const second = data.appointments.find((entry) => entry.id === b.appointmentId)!; return `${second.date}T${second.time}`.localeCompare(`${first.date}T${first.time}`); });
  return <div><h2>Registros clínicos autorizados</h2><p className={styles.muted}>Somente registros vinculados ao profissional desta experiência. A propriedade da clínica não amplia esse acesso.</p>
    <ul className={styles.list}>{records.map((entry) => <li className={styles.item} key={entry.id}><div><strong>{shortDate(data.appointments.find((item) => item.id === entry.appointmentId)!.date)} · {entry.status === "draft" ? "Rascunho" : "Finalizado"}</strong><p>{professionalById(entry.professionalId).name}</p><p className={styles.muted}>Atualizado em {timestampDate(entry.updatedAt)} · {entry.revisions.length} revisões</p></div><Link href={encounterPath(entry.appointmentId)}>Abrir registro</Link></li>)}</ul>
    {records.length === 0 && <p>Nenhum registro disponível neste vínculo profissional.</p>}
  </div>;
}
