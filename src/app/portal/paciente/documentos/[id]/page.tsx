import { PortalDocuments } from "@/components/portal/documents";
export default async function Page({params}:{params:Promise<{id:string}>}){return <PortalDocuments id={(await params).id}/>;}
