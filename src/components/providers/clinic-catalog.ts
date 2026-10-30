"use client";
import { useClinicData } from "@/components/providers/clinic-data-provider";
import { useDemoSession } from "@/components/providers/demo-session-provider";
import { clinic as initialClinic } from "@/lib/clinic/fixtures";
import { getProfessionals,getServices,getCollaborators } from "@/lib/admin/catalog";
import { professionalById as professional,serviceById as service,roomById as room,availableSlots as slots } from "@/lib/clinic/selectors";
import { portalPolicy as initialPolicy } from "@/lib/portal/operations";
import { appointmentUnit } from "@/lib/admin/scheduling";
import type { AppointmentInput } from "@/lib/clinic/types";
import { authorizedUnitIds, allowed,actorPerson,defaultPreferences } from "@/lib/admin/permissions";
import type { Capability } from "@/lib/admin/types";
export function useClinicCatalog(){const {data}=useClinicData();const {role,clinicalProfessionalId}=useDemoSession();const admin=data.admin;const professionals=getProfessionals(admin),services=getServices(admin),rooms=admin.rooms;const actor={role,professionalId:clinicalProfessionalId,admin};const people=getCollaborators(admin);return {authorizedUnits:authorizedUnitIds(admin,actor),admin,professionals,services,rooms,clinic:{...initialClinic,name:admin.organization.displayName},actor,permitted:(cap:Capability)=>allowed(admin,actor,cap),preferences:admin.preferences[actorPerson(actor)]??defaultPreferences(role),professionalById:(id:string)=>professional(id,professionals),serviceById:(id:string)=>service(id,services),roomById:(id:string)=>room(id,rooms),availableSlots:(entries:Parameters<typeof slots>[0],id:string,date:string,duration=45,options?:Parameters<typeof slots>[5])=>slots(entries,id,date,duration,admin,options),collaborators:()=>people,collaboratorName:(id:string|null)=>id?people.find(p=>p.id===id)?.name??"Colaborador indisponível":"Responsabilidade do setor",sectors:admin.sectors.map(s=>s.id),sectorName:(id:string)=>admin.sectors.find(s=>s.id===id)?.name??"Sem setor",organization:admin.organization,unitFor:(input:Pick<AppointmentInput,"unitId"|"roomId"|"serviceId">)=>admin.units.find(u=>u.id===appointmentUnit(admin,input)),portalPolicy:{...initialPolicy,unit:admin.organization.displayName+" · "+(admin.units[0]?.name??"Unidade indisponível"),address:admin.organization.address,contact:admin.organization.email,phone:admin.organization.phone}};}
