import { Suspense } from "react";
import { notFound } from "next/navigation";
import { FinanceApp, type FinanceArea } from "./finance-app";
import type { FinanceAudience } from "./shared";

export const financeStaticParams = () => [[], ["cobrancas"], ["cobrancas", "novo"], ["recebimentos"], ["conciliacao"], ["repasses"], ["pacotes"], ["relatorios"]].map((segments) => ({ segments }));
export function FinanceRoute({ params, audience }: { params: Promise<{ segments?: string[] }>; audience: FinanceAudience }) { return <Suspense fallback={<p role="status">Carregando financeiro…</p>}><Content params={params} audience={audience} /></Suspense>; }
async function Content({ params, audience }: { params: Promise<{ segments?: string[] }>; audience: FinanceAudience }) {
  const { segments = [] } = await params;
  let area: FinanceArea = "dashboard", chargeId: string | undefined;
  if (segments.length === 1 && ["cobrancas", "recebimentos", "conciliacao", "repasses", "pacotes", "relatorios"].includes(segments[0])) area = segments[0] as FinanceArea;
  else if (segments.length === 2 && segments[0] === "cobrancas") { area = segments[1] === "novo" ? "novo" : "details"; chargeId = area === "details" ? segments[1] : undefined; }
  else if (segments.length) notFound();
  return <FinanceApp audience={audience} area={area} chargeId={chargeId} />;
}
