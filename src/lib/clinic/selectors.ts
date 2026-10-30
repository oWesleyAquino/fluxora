import type { AdminData } from "../admin/types";
import { schedulingRestriction } from "../admin/scheduling";
import { clinic, patients, professionals, rooms, services } from "./fixtures";
import type { Appointment, AppointmentStatus, Patient } from "./types";

export const statusLabels: Record<AppointmentStatus, string> = {
  requested: "Solicitada",
  scheduled: "Agendada", confirmed: "Confirmada", arrived: "Aguardando",
  completed: "Realizada", cancelled: "Cancelada", "no-show": "Não compareceu",
};
export const patientById = (id: string, directory: readonly Patient[] = patients) => directory.find((entry) => entry.id === id)!;
export const professionalById = (id: string, directory: readonly {id:string;name:string;specialty:string;initials:string}[] = professionals) => directory.find((entry) => entry.id === id)!;
export const serviceById = (id: string, directory: readonly {id:string;name:string;professionalId:string;duration:number;amountCents:number}[] = services) => directory.find((entry) => entry.id === id)!;
export const roomById = (id: string, directory: readonly {id:string;name:string;description:string;professionalIds:string[];unitId?:string}[] = rooms) => id ? directory.find((entry) => entry.id === id)! : {id:"",name:"Atendimento remoto",description:"Sem sala física",professionalIds:[] as string[],unitId:""};
export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export const toTime = (minutes: number) => `${Math.floor(minutes / 60).toString().padStart(2, "0")}:${(minutes % 60).toString().padStart(2, "0")}`;
export const endTime = (entry: Appointment) => toTime(toMinutes(entry.time) + entry.duration);
export const timeRange = (entry: Appointment) => `${entry.time}–${endTime(entry)}`;
export const money = (cents: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
export const dateLabel = (date: string, weekday = false) => new Intl.DateTimeFormat("pt-BR", {
  timeZone: clinic.timezone, day: "2-digit", month: "long", year: "numeric", ...(weekday ? { weekday: "long" as const } : {}),
}).format(new Date(`${date}T12:00:00Z`));
export const shortDate = (date: string) => date.split("-").reverse().join("/");
export const timestampDate = (value: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: clinic.timezone, day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(value));
export const occupiesSlot = (entry: Appointment) => entry.status !== "cancelled" && entry.status !== "no-show";
export const sortAppointments = (entries: readonly Appointment[]) => [...entries].sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`) || a.id.localeCompare(b.id));
export const addDays = (date: string, days: number) => {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
};
export function weekDates(date: string) {
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  const monday = addDays(date, -((weekday + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}
export function availableSlots(entries: readonly Appointment[], professionalId: string, date: string, duration = 45, admin?: AdminData, options?: {serviceId?:string;unitId?:string;roomId?:string}) {
 const day = new Date(`${date}T12:00:00Z`).getUTCDay();
 const service=admin?.services.find(s=>s.id===options?.serviceId)??admin?.services.find(s=>s.professionalIds.includes(professionalId)&&s.active);
 const unitId=options?.unitId??service?.unitIds[0]??"unit-aurora";
 const roomId=options?.roomId??(service?.modality==="remote"?"":(admin?.rooms??rooms).find(r=>(!('unitId'in r)||r.unitId===unitId)&&r.professionalIds.includes(professionalId)&&(!('active'in r)||r.active))?.id??"");
 const intervals=admin?admin.organization.hours.filter(p=>p.days.includes(day)).map(p=>[toMinutes(p.start),toMinutes(p.end)]):day===0||day===6?[]:[[480,720],[780,1080]];
 const result:string[]=[];
 for(const [start,end] of intervals)for(let minute=start;minute+duration<=end;){
  if(date===clinic.referenceDate&&minute<toMinutes(clinic.referenceTime)){minute+=15;continue;}
  const restricted=admin&&(!service||schedulingRestriction(admin,{patientId:"pat-ana",professionalId,serviceId:service.id,unitId,roomId,date,time:toTime(minute),duration,status:"scheduled"}));
  const conflict=entries.some(entry=>entry.date===date&&occupiesSlot(entry)&&(entry.professionalId===professionalId||Boolean(roomId)&&entry.roomId===roomId)&&toMinutes(entry.time)<minute+duration&&toMinutes(entry.time)+entry.duration>minute);
  if(!restricted&&!conflict){result.push(toTime(minute));minute+=duration;}else minute+=15;
 }
 return [...new Set(result)].sort();
}
