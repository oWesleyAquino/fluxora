import { PatientRoute, patientStaticParams } from "@/components/patients/patient-route";
export const metadata = { title: "Identificação e cobrança" };
export const generateStaticParams = patientStaticParams;
export default function Page({ params }: { params: Promise<{ patientId: string }> }) { return <PatientRoute params={params} role="finance" />; }
