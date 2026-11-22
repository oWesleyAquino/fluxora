"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";

import { Info } from "lucide-react";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { Feedback } from "@/components/ui/feedback";

import { shortDate } from "@/lib/clinic/selectors";

export function DemoNotice() {
const { clinic } = useClinicCatalog();

  const { storageError } = useClinicData();
  return (
    <>
    <aside className="demo-notice" aria-label="Aviso sobre a demonstração">
      <Info size={15} aria-hidden="true" />
      <span>
        Ambiente de demonstração — informações simuladas.
        <small>{clinic.name} · Cenário de {shortDate(clinic.referenceDate)}, {clinic.referenceTime} · horário de Brasília</small>
      </span>
    </aside>
    {storageError && <Feedback className="storage-error" tone="error" title="Não foi possível preservar esta alteração">{storageError}</Feedback>}
    </>
  );
}
