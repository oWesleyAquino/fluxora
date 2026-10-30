import { PortalConsultation } from "@/components/portal/consultations";
export default async function Page({params}: {params: Promise<{id:string}>}) { return <PortalConsultation id={(await params).id} />; }
