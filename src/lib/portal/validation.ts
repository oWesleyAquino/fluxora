import { z } from "zod";
import type { ClinicData } from "../clinic/types";
export const preferenceSchema = z.object({ channel: z.enum(["email", "phone", "none"]), appointmentUpdates: z.boolean(), financialUpdates: z.boolean(), hideAmounts: z.boolean() });
const timestamp = z.iso.datetime({ offset: true });
const schema = z.object({ preferences: preferenceSchema, notifications: z.array(z.object({ id: z.string().max(150), patientId: z.literal("pat-ana"), kind: z.enum(["appointment", "document", "charge", "payment", "administrative"]), title: z.string().max(100), message: z.string().max(500), target: z.enum(["appointment", "document", "charge", "payments", "profile", "notice"]), targetId: z.string().max(100), at: timestamp, readAt: timestamp.nullable() })).max(2000), uploads: z.array(z.object({ id: z.string().regex(/^upload-\d+$/), patientId: z.literal("pat-ana"), appointmentId: z.string(), title: z.string().min(3).max(120), filename: z.string().max(120).refine((value) => value.toLowerCase().endsWith(".txt")), content: z.string().min(10).max(10000), createdAt: timestamp })).max(500) });
export function validPortalData(data: ClinicData) {
  if (!schema.safeParse(data.portal).success) return false;
  const { notifications, uploads } = data.portal;
  return new Set(notifications.map((entry) => entry.id)).size === notifications.length && new Set(uploads.map((entry) => entry.id)).size === uploads.length &&
    uploads.every((entry) => Number(entry.id.slice(7)) < data.nextId && data.appointments.some((item) => item.id === entry.appointmentId && item.patientId === entry.patientId)) &&
    notifications.every((entry) => entry.target === "appointment" ? data.appointments.some((item) => item.id === entry.targetId && item.patientId === entry.patientId) : entry.target === "document" ? data.clinicalDocuments.some((item) => item.id === entry.targetId && item.patientId === entry.patientId) : entry.target === "charge" ? data.finance.charges.some((item) => item.id === entry.targetId && item.patientId === entry.patientId) : entry.target === "profile" ? entry.targetId === "pat-ana" : true);
}
