import { ProjectRoute, projectStaticParams } from "@/components/projects/project-route";
export const metadata = { title: "Projetos e tarefas" };
export const generateStaticParams = projectStaticParams;
export default function Page({ params }: { params: Promise<{segments?:string[]}> }) { return <ProjectRoute params={params} audience="reception"/>; }
