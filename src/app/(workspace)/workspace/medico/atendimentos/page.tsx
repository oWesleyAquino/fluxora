import type { Metadata } from "next";
import { ClinicalWorkspace } from "@/components/clinical/clinical-workspace";
export const metadata: Metadata = { title: "Atendimentos" };
export default function Page() { return <ClinicalWorkspace />; }
