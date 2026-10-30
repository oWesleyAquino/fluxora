import type { Metadata } from "next";
import { Agenda } from "@/components/scheduling/agenda";
export const metadata: Metadata = { title: "Minha agenda" };
export default function Page() { return <Agenda role="doctor" />; }
