import type { Metadata } from "next";
import { FinanceRoute, financeStaticParams } from "@/components/finance/finance-route";
export const metadata: Metadata = { title: "Situação das cobranças" };
export const generateStaticParams = financeStaticParams;
export default function Page({ params }: { params: Promise<{ segments?: string[] }> }) { return <FinanceRoute params={params} audience="reception" />; }
