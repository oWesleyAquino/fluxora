"use client";
import { useClinicCatalog } from "@/components/providers/clinic-catalog";

import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useDemoSession } from "@/components/providers/demo-session-provider";

import { sortAppointments } from "@/lib/clinic/selectors";
import { AppointmentList } from "@/components/scheduling/appointment-list";

export function DoctorAppointments() {
const { clinic } = useClinicCatalog();

  const { data } = useClinicData();
  const { clinicalProfessionalId } = useDemoSession();
  const upcoming = sortAppointments(data.appointments.filter((entry) => entry.professionalId === clinicalProfessionalId &&
    entry.date === clinic.referenceDate && entry.time >= clinic.referenceTime &&
    !["completed", "cancelled", "no-show"].includes(entry.status)));
  return <AppointmentList appointments={upcoming} />;
}
