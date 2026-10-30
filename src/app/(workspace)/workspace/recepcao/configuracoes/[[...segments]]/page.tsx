import { AdminRoute,adminStaticParams } from "@/components/admin/admin-route";
export const metadata={title:"Configura??es"};
export const generateStaticParams=adminStaticParams;
export default function Page({params}:{params:Promise<{segments?:string[]}>}){return <AdminRoute params={params} audience="reception"/>;}
