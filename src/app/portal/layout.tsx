import { Suspense, type ReactNode } from "react";
import { PortalShell } from "@/components/layout/portal-shell";

export default function PortalLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<p role="status">Carregando portal…</p>}><PortalShell>{children}</PortalShell></Suspense>;
}

