import { z } from "zod";
import { clinic } from "./fixtures";
import type { ClinicData, Patient, PatientInput, MutationResult } from "./types";

export function ageAt(birthDate: string) {
  const [year, month, day] = birthDate.split("-").map(Number);
  const [referenceYear, referenceMonth, referenceDay] = clinic.referenceDate.split("-").map(Number);
  return referenceYear - year - (referenceMonth < month || (referenceMonth === month && referenceDay < day) ? 1 : 0);
}
const validBirthDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1900-01-01" || value > clinic.referenceDate) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
export const phoneSchema = z.string().trim().refine((value) => /^[\d ()+-]+$/.test(value) && /^00\d{8,9}$/.test(value.replace(/\D/g, "")), "Use um telefone sintético com DDD 00 e 10 ou 11 dígitos.");
export const emailSchema = z.string().trim().refine((value) => !value || (z.email().safeParse(value).success && value.toLowerCase().endsWith(".example")), "Use um e-mail válido no domínio não operacional .example.");
const optionalPhone = z.string().trim().refine((value) => !value || phoneSchema.safeParse(value).success, "Use um telefone sintético com DDD 00 e 10 ou 11 dígitos.");
const fullName = z.string().trim().min(5, "Informe o nome completo.").max(100, "Use até 100 caracteres.").refine((value) => /^[\p{L}][\p{L}'’ -]+\s+[\p{L}'’ -]+$/u.test(value), "Informe nome e sobrenome, sem números.");
export const contactSchema = z.object({ phone: phoneSchema, email: emailSchema, address: z.string().trim().max(200, "Use até 200 caracteres.") });
export const patientSchema = z.object({
  name: fullName, birthDate: z.string().refine(validBirthDate, "Informe uma data válida, sem ser futura ao cenário."),
  phone: phoneSchema, email: emailSchema, address: z.string().trim().max(200, "Use até 200 caracteres."),
  emergencyName: z.string().trim().max(100), emergencyPhone: optionalPhone,
  guardianName: z.string().trim().max(100), guardianPhone: optionalPhone,
  administrativeNotes: z.string().trim().max(500, "Use até 500 caracteres."), status: z.enum(["active", "inactive"]),
}).superRefine((value, context) => {
  if (validBirthDate(value.birthDate) && ageAt(value.birthDate) < 18) {
    if (!fullName.safeParse(value.guardianName).success) context.addIssue({ code: "custom", path: ["guardianName"], message: "Informe o nome completo do responsável legal para menores de 18 anos." });
    if (!phoneSchema.safeParse(value.guardianPhone).success) context.addIssue({ code: "custom", path: ["guardianPhone"], message: "Informe o telefone do responsável legal." });
  }
  if (Boolean(value.emergencyName) !== Boolean(value.emergencyPhone)) context.addIssue({ code: "custom", path: [value.emergencyName ? "emergencyPhone" : "emergencyName"], message: "Preencha nome e telefone do contato de emergência." });
  if (Boolean(value.guardianName) !== Boolean(value.guardianPhone)) context.addIssue({ code: "custom", path: [value.guardianName ? "guardianPhone" : "guardianName"], message: "Preencha nome e telefone do responsável legal." });
});
export const emptyPatient: PatientInput = { name: "", birthDate: "", phone: "", email: "", address: "", emergencyName: "", emergencyPhone: "", guardianName: "", guardianPhone: "", administrativeNotes: "", status: "active" };
export type PatientRole = "doctor" | "reception" | "finance" | "patient";
export const canManagePatients = (role: PatientRole) => role === "doctor" || role === "reception";
export const patientBase = (role: PatientRole) => role === "patient" ? "/portal/paciente/cadastro" : `/workspace/${{ doctor: "medico", reception: "recepcao", finance: "financeiro" }[role]}/pacientes`;
export const patientPath = (role: PatientRole, id: string) => role === "patient" ? patientBase(role) : `${patientBase(role)}/${id}`;
export function canViewPatient(data: ClinicData, role: PatientRole, id: string) {
  return Boolean(data.patients.find((entry) => entry.id === id)) && (role !== "patient" || id === clinic.portalPatientId) &&
    (role !== "finance" || data.appointments.some((entry) => entry.patientId === id) || data.finance.charges.some((entry) => entry.patientId === id));
}
export const normalizeName = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");
export function savePatient(data: ClinicData, input: PatientInput, actor: PatientRole, id?: string): MutationResult {
  if (!canManagePatients(actor)) return { ok: false, error: "Esta experiência não permite editar cadastros." };
  if (data.patientChanges.length >= 5000) return { ok: false, error: "Limite do histórico cadastral atingido. Reinicie a demonstração." };
  const parsed = patientSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  if (data.patients.length >= 2000 && !id) return { ok: false, error: "Limite de pacientes da demonstração atingido." };
  const previous = id ? data.patients.find((entry) => entry.id === id) : undefined;
  if (id && !previous) return { ok: false, error: "Paciente não encontrado." };
  const value = parsed.data;
  const duplicate = data.patients.find((entry) => entry.id !== id && (
    (normalizeName(entry.name) === normalizeName(value.name) && entry.birthDate === value.birthDate) ||
    (Boolean(value.email) && entry.email.toLowerCase() === value.email.toLowerCase()) ||
    (normalizeName(entry.name) === normalizeName(value.name) && entry.phone.replace(/\D/g, "") === value.phone.replace(/\D/g, ""))));
  if (duplicate) return { ok: false, error: `Possível duplicidade com ${duplicate.name} (${duplicate.id.toUpperCase()}). Consulte a ficha existente antes de continuar.` };
  const fields = (Object.keys(value) as (keyof PatientInput)[]).filter((key) => !previous || previous[key] !== value[key]);
  if (fields.length === 0) return { ok: true, data };
  const at = new Date().toISOString();
  const patient: Patient = { ...value, id: id ?? `pat-${data.nextId}`, createdAt: previous?.createdAt ?? at, updatedAt: at };
  return { ok: true, data: { ...data, nextId: data.nextId + 1,
    patients: previous ? data.patients.map((entry) => entry.id === id ? patient : entry) : [...data.patients, patient],
    patientChanges: [{ id: `patient-change-${data.nextId}`, patientId: patient.id, actor: actor as "doctor" | "reception", at, fields }, ...data.patientChanges],
  } };
}
