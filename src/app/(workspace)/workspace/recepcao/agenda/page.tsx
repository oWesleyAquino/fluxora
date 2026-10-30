import type { Metadata } from "next";
import { Agenda } from "@/components/scheduling/agenda";
export const metadata: Metadata = { title: "Agenda da recepção" };
export default function Page() { return <Agenda role="reception" />; }
