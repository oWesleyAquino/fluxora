import { Suspense } from "react";
import { patients } from "@/lib/clinic/fixtures";
import type { PatientRole } from "@/lib/clinic/patients";
import { PatientFormScreen } from "./patient-form";
import { PatientProfile } from "./patient-profile";

export const patientStaticParams = () => patients.map((patient) => ({ patientId: patient.id }));
export function PatientRoute({ params, role, edit = false }: { params: Promise<{ patientId: string }>; role: PatientRole; edit?: boolean }) {
  return <Suspense fallback={<p role="status">Carregando ficha…</p>}><Content params={params} role={role} edit={edit} /></Suspense>;
}
async function Content({ params, role, edit }: { params: Promise<{ patientId: string }>; role: PatientRole; edit: boolean }) {
  const { patientId } = await params;
  return edit ? <PatientFormScreen patientId={patientId} role={role} /> : <PatientProfile patientId={patientId} role={role} />;
}
