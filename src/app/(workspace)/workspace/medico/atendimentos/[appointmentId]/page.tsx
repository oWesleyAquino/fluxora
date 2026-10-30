import { Suspense } from "react";
import type { Metadata } from "next";
import { initialClinicData } from "@/lib/clinic/fixtures";
import { EncounterScreen } from "@/components/clinical/encounter-editor";
export const metadata: Metadata = { title: "Registro de atendimento" };
export const generateStaticParams = () => initialClinicData.appointments.map((entry) => ({ appointmentId: entry.id }));
export default function Page({ params }: { params: Promise<{ appointmentId: string }> }) {
  return <Suspense fallback={<p role="status">Carregando atendimento…</p>}><Content params={params} /></Suspense>;
}
async function Content({ params }: { params: Promise<{ appointmentId: string }> }) { const { appointmentId } = await params; return <EncounterScreen appointmentId={appointmentId} />; }
