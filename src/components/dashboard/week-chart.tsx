"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";

import { Tooltip } from "@/components/ui/tooltip";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useDemoSession } from "@/components/providers/demo-session-provider";

import { occupiesSlot, shortDate, weekDates } from "@/lib/clinic/selectors";

export function WeekChart() {
const { clinic, professionalById } = useClinicCatalog();

  const { data } = useClinicData();
  const { clinicalProfessionalId } = useDemoSession();
  const days = weekDates(clinic.referenceDate).map((date, index) => ({
    date, label: ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"][index],
    name: ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"][index],
    value: data.appointments.filter((entry) => entry.date === date && entry.professionalId === clinicalProfessionalId && occupiesSlot(entry)).length,
  }));
  const max = Math.max(1, ...days.map((entry) => entry.value));
  return (
    <figure className="week-chart" aria-label="Consultas da semana">
      {days.map(({ date, label, name, value }) => (
        <Tooltip key={date} content={`${label}: ${value} consultas · ${shortDate(date)}`}>
          {(id) => (
            <div className="week-day" tabIndex={0} role="group" aria-label={`${name}: ${value} consultas`} aria-describedby={id}>
              <span aria-hidden="true" className="week-bar-track"><span className="week-bar" style={{ height: `${value / max * 100}%` }} /></span>
              <span aria-hidden="true" className="week-day-label">{label}</span>
            </div>
          )}
        </Tooltip>
      ))}
      <figcaption className="sr-only">Quantidade de consultas da agenda de {professionalById(clinicalProfessionalId).name}. Use Tab ou toque em cada dia para consultar o valor.</figcaption>
    </figure>
  );
}
