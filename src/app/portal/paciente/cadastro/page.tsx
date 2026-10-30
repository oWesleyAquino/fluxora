import { PortalPreferences } from "@/components/portal/preferences";
import { PatientProfile } from "@/components/patients/patient-profile";
import { clinic } from "@/lib/clinic/fixtures";
export const metadata = { title: "Meu cadastro" };
export default function Page() { return <div className="space-y-6"><PatientProfile role="patient" patientId={clinic.portalPatientId} /><PortalPreferences /></div>; }
