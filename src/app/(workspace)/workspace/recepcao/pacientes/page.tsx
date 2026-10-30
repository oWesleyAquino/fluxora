import type { Metadata } from "next";
import { PatientDirectory } from "@/components/scheduling/patient-directory";
export const metadata: Metadata = { title: "Pacientes" };
export default function Page() { return <PatientDirectory role="reception" />; }
